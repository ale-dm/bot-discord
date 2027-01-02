// Base del dibujo de la tienda (#1316): fondo morado con marco dorado, textos, monedas y la bolsa del puesto.
// Se apoya en src/systems/casino/dibujo.js; las cabeceras y las fichas de la tienda arman su SVG con esto.
const { COLORES, crearLienzo, rect, texto } = require("../../systems/casino/dibujo");

const ANCHO = 700;
const FONDO = { centro: "#3b1d5e", borde: "#160a26" };
const BORDE = { margen: 9, radio: 13, color: COLORES.DORADO, grosor: 2, opacidad: 0.6 };
const TEXTO = "#f4ecd8";
const DORADO = "#e3bd68";
const APAGADO = "#b7a9cc";

/** Gradiente radial del fondo de las imágenes de la tienda. */
function defsFondo(id = "fondo") {
    return `<radialGradient id="${id}" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
}

function crearLienzoTienda({ ancho = ANCHO, alto, defs = "", fondo = "url(#fondo)", radio = 18, borde = BORDE } = {}) {
    return crearLienzo({ ancho, alto, defs: defsFondo("fondo") + defs, fondo, radio, borde });
}

/** Moneda de oro con la letra D, como en las escenas del casino. */
function moneda(x, y, r = 16) {
    return (
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${DORADO}" stroke="#8a6a1f" stroke-width="2"/>` +
        `<circle cx="${x}" cy="${y}" r="${(r * 0.72).toFixed(1)}" fill="none" stroke="#8a6a1f" stroke-width="2"/>` +
        texto({ x, y: y + r * 0.34, texto: "D", tamano: Math.round(r * 1.05), color: "#5c4512", peso: 700 })
    );
}

/** Bolsa de compra con el emblema de la moneda. */
function bolsa(x, y, escala = 1) {
    return (
        `<g transform="translate(${x} ${y}) scale(${escala})">` +
        `<path d="M-30 76 Q-58 10 -30 -6 Q-10 -16 0 -44 Q10 -16 30 -6 Q58 10 30 76 Z" fill="#8a5a3c" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M-20 -10 Q0 6 20 -10" fill="none" stroke="${DORADO}" stroke-width="3"/>` +
        `<circle cx="0" cy="34" r="17" fill="${DORADO}" stroke="#8a6a1f" stroke-width="2"/>` +
        `<text x="0" y="41" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="19" fill="#5c4512">D</text>` +
        `</g>`
    );
}

/** Caja de atributos opcional para dibujar un icono desplazado y escalado. */
function grupo(x, y, escala, pieza) {
    return `<g transform="translate(${x} ${y}) scale(${escala})">${pieza}</g>`;
}

module.exports = { ANCHO, FONDO, BORDE, TEXTO, DORADO, APAGADO, defsFondo, crearLienzoTienda, moneda, bolsa, grupo, rect };
