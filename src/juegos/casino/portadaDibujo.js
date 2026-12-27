// Dibujo de la cabecera de la portada de /casino (#1010): el cartel de «EL CASINO DEL DUENDE» con las tres cartas,
// igual que docs/planificacion/diseno/casino/portada.png. Se renderiza con resvg en async, como las demás escenas.
const { COLORES, FUENTE, rect, renderizarPng, texto } = require("../../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 230;

const FONDO = { centro: "#3b1d5e", borde: "#160a26" };
const ROJO = "#c8232c";
const NEGRO = "#161a1d";
const CARTA = "#fdfbf5";

function palo(tipo, color) {
    const formas = {
        pica: `<path d="M0-14C8-6 14-1 14 5a7 7 0 0 1-12 4l3 8H-5l3-8a7 7 0 0 1-12-4C-14-1-8-6 0-14Z" transform="translate(56 88) scale(2)" fill="${color}"/>`,
        corazon: `<path d="M0 15C-8 7-15 1-15-6a8 8 0 0 1 15-4 8 8 0 0 1 15 4C15 1 8 7 0 15Z" transform="translate(56 88) scale(2)" fill="${color}"/>`,
        diamante: `<path d="M0-16 12 0 0 16-12 0Z" transform="translate(56 88) scale(2)" fill="${color}"/>`,
    };
    return formas[tipo];
}

function carta({ rango, tipo, color, x, y, giro }) {
    return (
        `<g transform="translate(${x} ${y}) rotate(${giro} 40 60) scale(.8)">` +
        rect({ x: 3, y: 5, ancho: 100, alto: 140, radio: 11, fill: "#000", opacidad: 0.3 }) +
        rect({ ancho: 100, alto: 140, radio: 11, fill: CARTA }) +
        texto({ x: 11, y: 36, texto: rango, tamano: 32, color, ancla: "start" }) +
        palo(tipo, color) +
        "</g>"
    );
}

/** El SVG de la cabecera (700×230). */
function svgPortada() {
    const defs = `<radialGradient id="f" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}"><defs>${defs}</defs>` +
        rect({ ancho: ANCHO, alto: ALTO, radio: 18, fill: "url(#f)" }) +
        rect({ x: 10, y: 10, ancho: ANCHO - 20, alto: ALTO - 20, radio: 14, stroke: COLORES.DORADO, grosor: 2, opacidad: 0.7 }) +
        carta({ rango: "A", tipo: "pica", color: NEGRO, x: 45, y: 48, giro: -16 }) +
        carta({ rango: "K", tipo: "corazon", color: ROJO, x: 109, y: 62, giro: 0 }) +
        carta({ rango: "Q", tipo: "diamante", color: ROJO, x: 173, y: 48, giro: 16 }) +
        texto({ x: 470, y: 112, texto: "EL CASINO", tamano: 52, color: COLORES.DORADO, espaciado: 4 }) +
        texto({ x: 470, y: 160, texto: "DEL DUENDE", tamano: 30, color: COLORES.TEXTO, espaciado: 8 }) +
        "</svg>"
    );
}

/** La cabecera en PNG (async, sin bloquear el event loop). */
async function renderizarPortada() {
    return renderizarPng(svgPortada());
}

module.exports = { ANCHO, ALTO, FUENTE, svgPortada, renderizarPortada };
