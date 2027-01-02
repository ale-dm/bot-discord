// Iconos dibujados de las cabeceras de la tienda (#1316): el puesto con toldo (portada), el carro (catálogo), el
// cofre (inventario) y la etiqueta de precio (mercado). Cada uno se dibuja centrado en (x, y) para reutilizarlo.
const { DORADO, bolsa, moneda, grupo, rect } = require("./comun");

function iconoTienda(x, y, escala = 1) {
    const pieza =
        `<polygon points="-100,-48 82,-48 94,-24 -112,-24" fill="#c0392b" stroke="${DORADO}" stroke-width="2"/>` +
        `<polygon points="-58,-48 -16,-48 -22,-24 -63,-24" fill="#f4ecd8" opacity=".9"/>` +
        `<polygon points="26,-48 68,-48 74,-24 32,-24" fill="#f4ecd8" opacity=".9"/>` +
        rect({ x: -90, y: -24, ancho: 10, alto: 72, fill: "#8a5a3c" }) +
        rect({ x: 70, y: -24, ancho: 10, alto: 72, fill: "#8a5a3c" }) +
        rect({ x: -98, y: 14, ancho: 172, alto: 34, radio: 6, fill: "#6f442e", stroke: DORADO, grosor: 2 }) +
        bolsa(-24, -10, 0.5) +
        moneda(30, 4, 14) +
        moneda(52, 34, 11);
    return grupo(x, y, escala, pieza);
}

function iconoCatalogo(x, y, escala = 1) {
    const pieza =
        `<path d="M-78 -30 L72 -30 L56 30 L-56 30 Z" fill="#2d3b4f" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M-80 -30 L84 -30 L76 -52 L-74 -52 Z" fill="#3e526d" stroke="${DORADO}" stroke-width="3"/>` +
        `<circle cx="-40" cy="46" r="14" fill="#1b1f24" stroke="${DORADO}" stroke-width="3"/>` +
        `<circle cx="40" cy="46" r="14" fill="#1b1f24" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M-60 0 L60 0" stroke="${DORADO}" stroke-width="3" opacity=".7"/>` +
        moneda(90, -24, 14) +
        moneda(112, 16, 11);
    return grupo(x, y, escala, pieza);
}

function iconoInventario(x, y, escala = 1) {
    const pieza =
        rect({ x: -72, y: 6, ancho: 144, alto: 66, radio: 8, fill: "#8a5a3c", stroke: DORADO, grosor: 3 }) +
        `<path d="M-72 10 Q0 -42 72 10 Z" fill="#a06a48" stroke="${DORADO}" stroke-width="3"/>` +
        rect({ x: -12, y: 18, ancho: 24, alto: 26, radio: 5, fill: DORADO, stroke: "#8a6a1f", grosor: 2 }) +
        rect({ x: -76, y: 32, ancho: 152, alto: 8, fill: DORADO, opacidad: 0.8 }) +
        moneda(82, -44, 13);
    return grupo(x, y, escala, pieza);
}

function iconoMercado(x, y, escala = 1) {
    const pieza =
        `<path d="M-96 0 L-40 -58 L82 -58 Q94 -58 94 -46 V46 Q94 58 82 58 L-40 58 Z" fill="#3e526d" stroke="${DORADO}" stroke-width="3"/>` +
        `<circle cx="-38" cy="0" r="10" fill="${DORADO}" stroke="#8a6a1f" stroke-width="2"/>` +
        `<path d="M-8 -14 H62 M-8 14 H40" stroke="${DORADO}" stroke-width="4" stroke-linecap="round"/>` +
        moneda(88, -44, 15);
    return grupo(x, y, escala, pieza);
}

/** El martillo de la casa de subastas con su moneda, para la cabecera de /subastas. */
function iconoSubastas(x, y, escala = 1) {
    const pieza =
        `<g transform="rotate(-35)">` +
        rect({ x: -12, y: -20, ancho: 24, alto: 120, radio: 7, fill: "#8a5a3c", stroke: DORADO, grosor: 2 }) +
        rect({ x: -52, y: -70, ancho: 104, alto: 50, radio: 10, fill: "#c9d1d9", stroke: "#7d8790", grosor: 2 }) +
        rect({ x: -52, y: -70, ancho: 20, alto: 50, radio: 8, fill: DORADO, opacidad: 0.85 }) +
        rect({ x: 32, y: -70, ancho: 20, alto: 50, radio: 8, fill: DORADO, opacidad: 0.85 }) +
        `</g>` +
        moneda(70, 40, 15);
    return grupo(x, y, escala, pieza);
}

/** Las flechas de ida y vuelta con sus monedas, para la cabecera de /prestamo. */
function iconoPrestamos(x, y, escala = 1) {
    const pieza =
        `<path d="M-64 -18 H46" stroke="${DORADO}" stroke-width="7" stroke-linecap="round"/>` +
        `<polygon points="46,-34 78,-18 46,-2" fill="${DORADO}"/>` +
        `<path d="M64 22 H-46" stroke="#7dffa8" stroke-width="7" stroke-linecap="round"/>` +
        `<polygon points="-46,6 -78,22 -46,38" fill="#7dffa8"/>` +
        moneda(-72, -54, 16) +
        moneda(80, 50, 16);
    return grupo(x, y, escala, pieza);
}

/** El sobre con su moneda, para la cabecera del DM de propuesta de préstamo (#1325). */
function iconoDm(x, y, escala = 1) {
    const pieza =
        rect({ x: -65, y: -42, ancho: 130, alto: 84, radio: 10, fill: "#2d3b4f", stroke: DORADO, grosor: 3 }) +
        `<path d="M-65 -42 L0 6 L65 -42" fill="none" stroke="${DORADO}" stroke-width="3"/>` +
        moneda(55, 44, 16);
    return grupo(x, y, escala, pieza);
}

module.exports = { iconoTienda, iconoCatalogo, iconoInventario, iconoMercado, iconoSubastas, iconoPrestamos, iconoDm };
