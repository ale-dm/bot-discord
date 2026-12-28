// 🍿 Resumen de Plex (#1077), como docs/planificacion/diseno/perfil/imagenes-nuevas.html: horas, películas y
// series en cifras grandes, el reparto de idiomas en una barra apilada y su leyenda. Sin carátulas ni emojis.
const { fmtNumero } = require("../../core/formato");
const { rect, texto } = require("../../systems/casino/dibujo");
const { APAGADO, DORADO, TEXTO, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 335;
const PASO_FILA = 48;
const COLORES_IDIOMA = {
    es: "#e3bd68",
    lat: "#f0a868",
    en: "#6fb7ff",
    ja: "#d48cff",
    otro: "#b7a9cc",
};
const PALETA = [DORADO, "#6fb7ff", "#d48cff", "#7dffa8", "#f0a868"];

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function idiomasDe(datos) {
    return (Array.isArray(datos.idiomas) ? datos.idiomas : [])
        .map((x, i) => ({
            nombre: String(x?.nombre ?? "Otros"),
            pct: entero(x?.pct),
            audio: x?.audio ? String(x.audio) : null,
            color: COLORES_IDIOMA[x?.audio] || PALETA[i % PALETA.length],
        }))
        .slice(0, 6);
}

function altoPlex(datos = {}) {
    const filas = Math.max(1, Math.ceil(idiomasDe(datos).length / 3));
    return ALTO + (filas - 1) * PASO_FILA;
}

function cifra(x, valor, etiqueta) {
    const ajustado = ajustarTexto(fmtNumero(valor), { maxAncho: 128, max: 50, min: 18, porDefecto: "0" });
    return (
        texto({ x, y: 128, texto: ajustado.texto, tamano: ajustado.tamano, color: TEXTO }) +
        texto({ x, y: 160, texto: etiqueta, tamano: 22, color: APAGADO, peso: 400 })
    );
}

function reparto(idiomas) {
    if (!idiomas.length) return texto({ x: 350, y: 266, texto: "Sin datos de idioma", tamano: 22, color: APAGADO, peso: 400 });
    const total = idiomas.reduce((s, x) => s + Math.max(0, x.pct), 0);
    const visibles = idiomas.filter((x) => x.pct > 0);
    const hueco = 4;
    const anchoUtil = 628 - hueco * Math.max(0, visibles.length - 1);
    let x = 36;
    const piezas = visibles.map((idioma) => {
        const ancho = total > 0 ? (anchoUtil * Math.max(0, idioma.pct)) / total : anchoUtil / visibles.length;
        const barra = rect({ x, y: 232, ancho, alto: 30, radio: 6, fill: idioma.color });
        x += ancho + hueco;
        return barra;
    });
    return piezas.join("");
}

function leyenda(idiomas) {
    if (!idiomas.length) return "";
    const columnas = 3;
    return idiomas
        .map((idioma, i) => {
            const col = i % columnas;
            const fila = Math.floor(i / columnas);
            const x = 36 + col * 215;
            const y = 286 + fila * PASO_FILA;
            const etiqueta = ajustarTexto(`${idioma.nombre} ${idioma.pct}%`, { maxAncho: 180, max: 22, min: 13, porDefecto: "" });
            return (
                rect({ x, y, ancho: 20, alto: 20, radio: 5, fill: idioma.color }) +
                texto({ x: x + 28, y: y + 19, texto: etiqueta.texto, tamano: etiqueta.tamano, color: TEXTO, peso: 400, ancla: "start" })
            );
        })
        .join("");
}

/** SVG del resumen de Plex; `opciones.soloFondo` deja solo el lienzo. */
function dibujarPlex(datos = {}, opciones = {}) {
    const idiomas = idiomasDe(datos);
    const alto = ALTO + (Math.max(1, Math.ceil(idiomas.length / 3)) - 1) * PASO_FILA;
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto });
    if (opciones.soloFondo) return lienzo.svg();
    const titulo = datos.propio === false ? "SU PLEX" : "TU PLEX";
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 260, max: 24, min: 15, porDefecto: "Sin nombre" });
    lienzo.agregar(
        texto({ x: 36, y: 52, texto: titulo, tamano: 30, color: DORADO, ancla: "start" }),
        texto({ x: 664, y: 52, texto: nombre.texto, tamano: nombre.tamano, color: TEXTO, peso: 400, ancla: "end" }),
        cifra(96, entero(datos.horas), "horas"),
        cifra(236, entero(datos.peliculas), "películas"),
        cifra(376, entero(datos.series), "series"),
        texto({ x: 36, y: 218, texto: "IDIOMAS", tamano: 21, color: APAGADO, ancla: "start" }),
        reparto(idiomas),
        leyenda(idiomas),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, COLORES_IDIOMA, idiomasDe, altoPlex, dibujarPlex };
