// Escalera de rangos en 🎭 Recompensas (#1077): los títulos de `xp_level_titles` de cada servidor, con el nivel
// de la persona del perfil y su avatar sobre el rango en el que está. Si el dibujo falla sale el texto.
const dibujo = require("../perfilDibujo");
const { esperado, resolver } = require("./imagenPersonas");

function entero(valor, minimo = 0) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(minimo, Math.floor(n)) : minimo;
}

function normalizarRangos(rangos) {
    return (Array.isArray(rangos) ? rangos : [])
        .map((r) => ({ nivel: entero(r?.nivel), titulo: String(r?.titulo ?? r?.title ?? "") }))
        .filter((r) => r.titulo || r.nivel > 0);
}

/** Datos que dibuja `perfilDibujo/recompensas.js`; los nombres de rango van sin emojis en el dibujo. */
function datosRecompensas({ nombre = "Sin nombre", nivel = 0, rangos = [], propio = true, avatarUrl = null, avatar = false } = {}) {
    return {
        tipo: "recompensas",
        nombre: String(nombre || "Sin nombre"),
        nivel: entero(nivel),
        propio: Boolean(propio),
        rangos: normalizarRangos(rangos),
        avatarUrl: avatarUrl || null,
        avatar: Boolean(avatar),
    };
}

function rangoActual(rangos, nivel) {
    let actual = null;
    for (const r of rangos) if (r.nivel <= nivel) actual = r;
    return actual;
}

function descripcionRecompensas(datos) {
    const actual = rangoActual(datos.rangos, datos.nivel);
    const quien = datos.propio ? "Tu" : "Su";
    const base = `${quien} camino de rangos: ${actual ? `${actual.titulo} (nivel ${datos.nivel})` : `sin rango todavía (nivel ${datos.nivel})`}.`;
    if (!datos.rangos.length) return `${base} El servidor no tiene rangos configurados.`;
    return `${base} Rangos: ${datos.rangos.map((r) => `${r.titulo || "Sin nombre"} (nivel ${r.nivel})`).join(", ")}.`;
}

/**
 * Meta de imagen para `pantallaV2.pantalla` con la escalera de rangos de `targetId` en `nivel`.
 * `rangos` son las filas de `xp.getTitles(guildId)`; la imagen no se compartirá con el perfil propio.
 */
function metaRecompensas({ guild = null, targetId, nombre = null, nivel = 0, rangos = [], propio = true, sinImagen }) {
    const persona = esperado(guild, targetId, nombre ?? targetId);
    const base = datosRecompensas({ nombre: persona.nombre, nivel, rangos, propio, avatarUrl: persona.avatarUrl, avatar: persona.avatar });
    return {
        tipo: "imagen",
        etiqueta: "recompensas",
        prefijo: "perfil-recompensas",
        datos: base,
        descripcion: (d) => descripcionRecompensas(d),
        async preparar(interaction) {
            const p = await resolver(interaction, targetId, { nombreRespaldo: base.nombre });
            const datos = datosRecompensas({
                nombre: p.nombre,
                nivel,
                rangos,
                propio,
                avatarUrl: p.avatarUrl,
                avatar: Boolean(p.avatar),
            });
            return { datos, dibujo: { ...datos, avatar: p.avatar }, cachear: !p.falloAvatar };
        },
        png: (d) => dibujo.renderizarRecompensas(d),
        sinImagen,
    };
}

module.exports = { datosRecompensas, descripcionRecompensas, metaRecompensas };
