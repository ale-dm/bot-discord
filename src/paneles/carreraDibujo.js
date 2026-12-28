// Escena dibujada de las carreras (#1018): la pista con los seis caballos y sus cuotas, las posiciones de la
// animación y, al resolverse, el carril del ganador resaltado en dorado (muestra docs/planificacion/diseno/casino/carreras.svg).
const { COLORES, crearLienzo, rect, renderizarPng, texto } = require("../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 400;
const FONDO = { centro: "#3f8a3a", borde: "#163416" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const COLORES_JOCKEY = ["#e0313b", "#2e7ecb", "#d9a62e", "#2fb45a", "#8e44ad", "#e67e22"];
const CARRILES = { inicioX: 24, ancho: 652, alto: 52, y0: 34, paso: 56 };
const PISTA = { inicio: 265, fin: 545, meta: 20, linea: 580 };
const COLORES_PISTA = ["#9a6832", "#8a5a2b"];

const defsFondo = () =>
    `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;

function caballo(x, y, color) {
    return (
        `<g transform="translate(${x.toFixed(2)} ${y}) scale(.85)" fill="#3a2314">` +
        `<ellipse rx="24" ry="11"/><path d="M16-6 30-24 40-20 28-2Z"/>` +
        `<path d="M-20 6-28 22M-6 9-4 23M10 9 8 23M20 6 30 20M-24-2Q-38-4-40 8" stroke="#3a2314" stroke-width="5" fill="none"/>` +
        `<circle cx="2" cy="-22" r="7" fill="${color}"/><path d="M-6-16H8L10-6H-8Z" fill="${color}"/></g>`
    );
}

function posicionX(posicion, total) {
    const meta = Number(total) || PISTA.meta;
    const pos = Math.max(0, Math.min(meta, Number(posicion) || 0));
    return PISTA.inicio + (pos / meta) * (PISTA.fin - PISTA.inicio);
}

function estrellaGanador(x, y) {
    return `<path d="M${x} ${y - 10} ${x + 3} ${y - 3} ${x + 10} ${y - 2} ${x + 5} ${y + 3} ${x + 6} ${y + 10} ${x} ${y + 6} ${x - 6} ${y + 10} ${x - 5} ${y + 3} ${x - 10} ${y - 2} ${x - 3} ${y - 3}Z" fill="${COLORES.DORADO}"/>`;
}

function carril(corredor, indice, posicion, ganador, total) {
    const y = CARRILES.y0 + indice * CARRILES.paso;
    const fondo = COLORES_PISTA[indice % COLORES_PISTA.length];
    const pos = posicionX(posicion, total);
    const nombre = `${indice + 1}. ${corredor?.nombre ?? ""}`;
    const cuota = `×${String(corredor?.cuota ?? "").replace(".", ",")}`;
    const nombreX = ganador ? 62 : 38;
    const marca = ganador
        ? rect({
              x: CARRILES.inicioX,
              y,
              ancho: CARRILES.ancho,
              alto: CARRILES.alto,
              radio: 8,
              fill: "none",
              stroke: COLORES.DORADO,
              grosor: 4,
          }) + estrellaGanador(43, y + 26)
        : "";
    return (
        rect({ x: CARRILES.inicioX, y, ancho: CARRILES.ancho, alto: CARRILES.alto, radio: 8, fill: fondo }) +
        marca +
        texto({ x: nombreX, y: y + 32, texto: nombre, tamano: 22, color: ganador ? COLORES.DORADO : COLORES.TEXTO, ancla: "start" }) +
        texto({ x: 655, y: y + 32, texto: cuota, tamano: 22, color: COLORES.DORADO, ancla: "end" }) +
        caballo(pos, y + 26, COLORES_JOCKEY[indice % COLORES_JOCKEY.length])
    );
}

/** Dibuja la pista con los seis caballos en sus posiciones; `ganador` resalta su carril con una estrella. */
function dibujarEscena(vista = {}) {
    const corredores = (Array.isArray(vista.corredores) ? vista.corredores : []).slice(0, 6);
    const posiciones = Array.isArray(vista.posiciones) ? vista.posiciones : [];
    const ganador = Number.isInteger(vista.ganador) && vista.ganador >= 0 ? vista.ganador : -1;
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFondo(),
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    lienzo.agregar(
        corredores.map((corredor, i) => carril(corredor, i, posiciones[i] || 0, i === ganador, vista.total || PISTA.meta)).join(""),
        `<path d="M${PISTA.linea} 34V370" stroke="#fff" stroke-width="7" stroke-dasharray="10 10"/>`,
    );
    return lienzo.svg();
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = { ANCHO, ALTO, PISTA, dibujarEscena, renderizarEscena };
