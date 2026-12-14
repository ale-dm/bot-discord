// 🎁 Ventajas dentro del bot por nivel (#789). Cada una tiene escalones [nivel, valor]: se toma el del nivel más alto que la
// persona ya tiene. Nunca quitan: si el valor de siempre es mayor, se queda el de siempre.
const db = require("../core/db");

const VENTAJAS = {
    duende_respuestas: {
        nombre: "Respuestas del Duende al día",
        escalones: [
            [10, 25],
            [20, 40],
            [30, 60],
        ],
    },
    sin_aprobacion: { nombre: "Añadir sonidos sin aprobación", escalones: [[20, 1]] },
    favoritos: {
        nombre: "Favoritos de sonidos",
        escalones: [
            [15, 60],
            [35, 80],
        ],
    },
    frase: { nombre: "Caracteres en «Decir»", escalones: [[25, 400]] },
    propuestas: { nombre: "Propuestas de sonidos pendientes", escalones: [[10, 10]] },
    conectar: { nombre: "Duración de /conectar", escalones: [[12, 240]], formato: (minutos) => `${minutos / 60} horas` },
    guardia: { nombre: "Guardia del Duende", escalones: [[20, 1]] },
    color: { nombre: "Color de nombre propio (🎨 en /perfil)", escalones: [[50, 1]] },
};

/** El nivel de XP de la persona en el servidor (0 si no tiene ficha). Solo lee. */
const nivelDe = (guildId, userId) =>
    db.prepare("SELECT nivel FROM xp_users WHERE guildId = ? AND userId = ?").get(String(guildId), String(userId))?.nivel ?? 0;

const escalonDe = (clave, nivel) => VENTAJAS[clave].escalones.filter(([n]) => n <= nivel).at(-1)?.[1] ?? 0;

/** El valor de la ventaja para esa persona, como poco `base`. */
const valor = (guildId, userId, clave, base = 0) => Math.max(base, escalonDe(clave, nivelDe(guildId, userId)));
const tiene = (guildId, userId, clave) => valor(guildId, userId, clave) > 0;

const textoEscalon = ({ nombre, formato }, valorEscalon) =>
    valorEscalon === 1 ? nombre : `${nombre}: ${formato ? formato(valorEscalon) : valorEscalon}`;

/** Para /perfil: las que ya tiene y lo siguiente que gana. */
function resumen(guildId, userId) {
    const nivel = nivelDe(guildId, userId);
    const activas = [];
    const pendientes = [];
    for (const [clave, ventaja] of Object.entries(VENTAJAS)) {
        const { escalones } = ventaja;
        const actual = escalonDe(clave, nivel);
        if (actual) activas.push(textoEscalon(ventaja, actual));
        const siguiente = escalones.find(([n]) => n > nivel);
        if (siguiente) pendientes.push({ nivel: siguiente[0], texto: textoEscalon(ventaja, siguiente[1]) });
    }
    const proximo = Math.min(...pendientes.map((p) => p.nivel));
    return { activas, siguiente: pendientes.filter((p) => p.nivel === proximo) };
}

module.exports = { VENTAJAS, nivelDe, valor, tiene, resumen };
