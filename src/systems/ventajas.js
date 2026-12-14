// 🎁 Ventajas dentro del bot por nivel (#789). Cada una tiene escalones [nivel, valor]: se toma el del nivel más alto que la
// persona ya tiene. Nunca quitan: si el valor de siempre es mayor, se queda el de siempre. Los escalones se pueden cambiar
// por servidor desde /paneladmin → Niveles → 🎁 Ventajas (#789) y se guardan como JSON en `ventajas.escalones`.
const db = require("../core/db");
const guildSettings = require("./guildSettings");

const CLAVE_AJUSTE = "ventajas.escalones";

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
    banco: {
        nombre: "Interés del banco",
        escalones: [
            [12, 10],
            [20, 20],
            [30, 30],
        ],
        formato: (v) => `+${v} %`,
    },
    tienda_descuento: {
        nombre: "Descuento en la tienda",
        escalones: [
            [12, 5],
            [25, 10],
        ],
        formato: (v) => `${v} %`,
    },
    casino_max: {
        nombre: "Apuesta máxima del casino",
        escalones: [
            [16, 25],
            [30, 50],
        ],
        formato: (v) => `+${v} %`,
    },
    trabajar: {
        nombre: "Espera en /trabajar",
        escalones: [
            [8, 20],
            [20, 40],
        ],
        formato: (v) => `${v} % menos`,
    },
    seguro: { nombre: "Seguro antirrobo más barato", escalones: [[16, 25]], formato: (v) => `${v} %` },
    seerr: {
        nombre: "Pedidos extra de Plex/Seerr al día",
        escalones: [
            [8, 1],
            [16, 2],
            [25, 3],
        ],
        formato: (v) => `+${v}`,
    },
    sorteos: {
        nombre: "Participación extra en sorteos y lotería",
        escalones: [
            [20, 1],
            [30, 2],
        ],
        formato: (v) => `+${v}`,
    },
    cine: { nombre: "Convocar sesión de cine", escalones: [[20, 1]] },
    duende_memoria: { nombre: "Recuerdos guardados de ti", escalones: [[12, 25]] },
};

const copia = (escalones) => escalones.map(([nivel, valor]) => [nivel, valor]);

/** Escalones válidos: niveles y valores enteros positivos, sin repetir nivel y en orden ascendente. */
const escalonesValidos = (escalones) =>
    Array.isArray(escalones) &&
    escalones.length > 0 &&
    escalones.every(
        (e, i) =>
            Array.isArray(e) &&
            e.length === 2 &&
            Number.isInteger(e[0]) &&
            e[0] >= 1 &&
            Number.isInteger(e[1]) &&
            e[1] >= 1 &&
            (i === 0 || e[0] > escalones[i - 1][0]),
    );

function mapaGuardado(guildId) {
    try {
        const raw = guildSettings.getSettings(guildId).ventajas?.escalones;
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

/** Escalones de una ventaja en ese servidor; los de por defecto si no hay override válido. */
function escalonesDe(guildId, clave) {
    const guardados = mapaGuardado(guildId)[clave];
    return escalonesValidos(guardados) ? copia(guardados) : copia(VENTAJAS[clave].escalones);
}

/** Nivel mínimo en el que se desbloquea una ventaja en ese servidor. */
const nivelMinimo = (guildId, clave) => escalonesDe(guildId, clave)[0][0];

/** El nivel de XP de la persona en el servidor (0 si no tiene ficha). Solo lee. */
const nivelDe = (guildId, userId) =>
    db.prepare("SELECT nivel FROM xp_users WHERE guildId = ? AND userId = ?").get(String(guildId), String(userId))?.nivel ?? 0;

const escalonDe = (guildId, clave, nivel) =>
    escalonesDe(guildId, clave)
        .filter(([n]) => n <= nivel)
        .at(-1)?.[1] ?? 0;

/** El valor de la ventaja para esa persona, como poco `base`. */
const valor = (guildId, userId, clave, base = 0) => Math.max(base, escalonDe(guildId, clave, nivelDe(guildId, userId)));
const tiene = (guildId, userId, clave) => valor(guildId, userId, clave) > 0;

const textoValor = ({ formato }, valorEscalon) => (formato ? formato(valorEscalon) : String(valorEscalon));
const textoEscalon = (ventaja, valorEscalon) =>
    valorEscalon === 1 && !ventaja.formato ? ventaja.nombre : `${ventaja.nombre}: ${textoValor(ventaja, valorEscalon)}`;

/** Para /perfil: las que ya tiene y lo siguiente que gana. */
function resumen(guildId, userId) {
    const nivel = nivelDe(guildId, userId);
    const activas = [];
    const pendientes = [];
    for (const [clave, ventaja] of Object.entries(VENTAJAS)) {
        const escalones = escalonesDe(guildId, clave);
        const actual = escalones.filter(([n]) => n <= nivel).at(-1)?.[1] ?? 0;
        if (actual) activas.push(textoEscalon(ventaja, actual));
        const siguiente = escalones.find(([n]) => n > nivel);
        if (siguiente) pendientes.push({ nivel: siguiente[0], texto: textoEscalon(ventaja, siguiente[1]) });
    }
    const proximo = Math.min(...pendientes.map((p) => p.nivel));
    return { activas, siguiente: pendientes.filter((p) => p.nivel === proximo) };
}

/** Texto de los escalones para el panel: "12:240 (4 horas) · 20:400 (6.67 horas)". */
const describirEscalones = (clave, escalones) => {
    const ventaja = VENTAJAS[clave];
    return escalones
        .map(([nivel, valorEscalon]) => {
            const extra = ventaja.formato ? ` (${textoValor(ventaja, valorEscalon)})` : "";
            return `${nivel}:${valorEscalon}${extra}`;
        })
        .join(" · ");
};

/** Interpreta "12:5, 20:10" o una línea por escalón; null si algo no es válido. */
function parsearEscalones(texto) {
    const partes = String(texto || "")
        .split(/[,;\n]+/)
        .map((p) => p.trim())
        .filter(Boolean);
    if (!partes.length) return null;
    const escalones = [];
    for (const parte of partes) {
        const m = /^(\d+)\s*:\s*(\d+)$/.exec(parte);
        if (!m) return null;
        escalones.push([Number(m[1]), Number(m[2])]);
    }
    return escalonesValidos(escalones) ? escalones : null;
}

/** Guarda los escalones de una ventaja en ese servidor. */
function guardarEscalones(guildId, clave, escalones) {
    if (!VENTAJAS[clave] || !escalonesValidos(escalones)) return false;
    const mapa = { ...mapaGuardado(guildId), [clave]: copia(escalones) };
    return guildSettings.setSetting(guildId, CLAVE_AJUSTE, JSON.stringify(mapa));
}

/** Quita el override y vuelve a los escalones por defecto. */
function restablecerEscalones(guildId, clave) {
    if (!VENTAJAS[clave]) return false;
    const mapa = { ...mapaGuardado(guildId) };
    delete mapa[clave];
    return guildSettings.setSetting(guildId, CLAVE_AJUSTE, Object.keys(mapa).length ? JSON.stringify(mapa) : "");
}

module.exports = {
    VENTAJAS,
    nivelDe,
    escalonesDe,
    nivelMinimo,
    valor,
    tiene,
    resumen,
    describirEscalones,
    parsearEscalones,
    guardarEscalones,
    restablecerEscalones,
};
