// Resumen dibujado de 🍿 Plex (#1077): horas, películas, series e idiomas, sin carátulas. Solo se construye si el
// perfil puede enseñar su Plex (vinculado y no oculto a quien mira); si el dibujo falla sale el texto.
const { fmtNumero } = require("../../core/formato");
const dibujo = require("../perfilDibujo");
const { esperado, nombreResuelto } = require("./imagenPersonas");

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function normalizarIdiomas(idiomas) {
    return (Array.isArray(idiomas) ? idiomas : []).slice(0, 6).map((x) => ({
        audio: x?.audio ? String(x.audio) : null,
        nombre: String(x?.nombre ?? "Otros"),
        pct: entero(x?.pct),
    }));
}

/** Datos que dibuja `perfilDibujo/plex.js`: cifras del resumen e idiomas ordenados como en el texto. */
function datosPlex({ nombre = "Sin nombre", horas = 0, peliculas = 0, series = 0, idiomas = [], propio = true } = {}) {
    return {
        tipo: "plex",
        nombre: String(nombre || "Sin nombre"),
        horas: entero(horas),
        peliculas: entero(peliculas),
        series: entero(series),
        idiomas: normalizarIdiomas(idiomas),
        propio: Boolean(propio),
    };
}

function descripcionPlex(datos) {
    const titulo = datos.propio ? "Tu Plex" : `Su Plex (${datos.nombre})`;
    const cifras = `${fmtNumero(datos.horas)} horas, ${fmtNumero(datos.peliculas)} películas y ${fmtNumero(datos.series)} series.`;
    if (!datos.idiomas.length) return `${titulo}: ${cifras} Sin datos de idioma.`;
    return `${titulo}: ${cifras} Idiomas: ${datos.idiomas.map((x) => `${x.nombre} ${x.pct} %`).join(", ")}.`;
}

/** Meta de imagen para `pantallaV2.pantalla` con el resumen de Plex de `targetId`. */
function metaPlex({ guild = null, targetId, nombre = null, datos = {}, propio = true, sinImagen }) {
    const persona = esperado(guild, targetId, nombre ?? targetId);
    const base = datosPlex({ ...datos, nombre: persona.nombre, propio });
    return {
        tipo: "imagen",
        etiqueta: "plex",
        prefijo: "perfil-plex",
        datos: base,
        descripcion: (d) => descripcionPlex(d),
        async preparar(interaction) {
            const visible = await nombreResuelto(interaction, targetId, base.nombre);
            const listos = datosPlex({ ...datos, nombre: visible, propio });
            return { datos: listos, dibujo: listos, cachear: true };
        },
        png: (d) => dibujo.renderizarPlex(d),
        sinImagen,
    };
}

module.exports = { datosPlex, descripcionPlex, metaPlex };
