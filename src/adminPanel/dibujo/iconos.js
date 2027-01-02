// Iconos dibujados de las cabeceras del panel admin (#1345): engranaje (portada y configuración), medalla (niveles),
// balón (apuestas), claqueta (Plex/Seerr/comunidad), gráfica (sistema), escudo (moderación) y altavoz (sonidos).
// Reutiliza el cofre y el carro de la tienda y la base morada/dorada de tiendaDibujo.
const { rect } = require("../../systems/casino/dibujo");
const { DORADO, TEXTO, moneda, grupo } = require("../../paneles/tiendaDibujo/comun");
const { iconoCatalogo, iconoInventario } = require("../../paneles/tiendaDibujo/iconos");

const AZUL = "#3e526d";
const OSCURO = "#2d3b4f";
const PROFUNDO = "#160a26";

function piezaEngranaje() {
    const dientes = Array.from(
        { length: 8 },
        (_, i) =>
            `<g transform="rotate(${i * 45})">${rect({ x: -9, y: -68, ancho: 18, alto: 26, radio: 4, fill: DORADO, stroke: "#8a6a1f", grosor: 2 })}</g>`,
    ).join("");
    return (
        dientes +
        `<circle cx="0" cy="0" r="46" fill="${AZUL}" stroke="${DORADO}" stroke-width="4"/>` +
        `<circle cx="0" cy="0" r="20" fill="${PROFUNDO}" stroke="${DORADO}" stroke-width="4"/>` +
        moneda(0, 0, 13)
    );
}

/** Engranaje con monedas alrededor, para la portada del panel. */
function iconoPortada(x, y, escala = 1) {
    return grupo(x, y, escala, piezaEngranaje() + moneda(74, 48, 16) + moneda(82, -40, 12));
}

function iconoConfig(x, y, escala = 1) {
    return grupo(x, y, escala, piezaEngranaje());
}

/** Medalla dorada con su cinta, para niveles y pase. */
function iconoNiveles(x, y, escala = 1) {
    const pieza =
        `<polygon points="-28,-64 -12,-58 -2,-44 2,-44 12,-58 28,-64 34,-52 20,-36 42,-30 40,-16 12,-20 0,4 8,42 0,56 -8,42 0,4 -12,-20 -40,-16 -42,-30 -20,-36 -34,-52" fill="${DORADO}" stroke="#8a6a1f" stroke-width="3"/>` +
        `<circle cx="0" cy="0" r="34" fill="${AZUL}" stroke="${DORADO}" stroke-width="4"/>` +
        `<polygon points="0,-22 7,-6 24,-6 11,5 16,22 0,13 -16,22 -11,5 -24,-6 -7,-6" fill="${DORADO}" stroke="#8a6a1f" stroke-width="2"/>`;
    return grupo(x, y, escala, pieza);
}

/** Balón de fútbol con su moneda, para apuestas. */
function iconoApuestas(x, y, escala = 1) {
    const pieza =
        `<circle cx="0" cy="0" r="58" fill="${TEXTO}" stroke="${DORADO}" stroke-width="4"/>` +
        `<polygon points="0,-34 32,-10 20,28 -20,28 -32,-10" fill="${OSCURO}" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M0 -58 V-34 M52 -18 L32 -10 M36 46 L20 28 M-36 46 L-20 28 M-52 -18 L-32 -10" stroke="${DORADO}" stroke-width="4"/>` +
        moneda(72, 42, 15);
    return grupo(x, y, escala, pieza);
}

/** Claqueta de cine con su play, para Plex, Seerr y comunidad. */
function iconoComunidad(x, y, escala = 1) {
    const pieza =
        rect({ x: -80, y: -14, ancho: 160, alto: 74, radio: 10, fill: OSCURO, stroke: DORADO, grosor: 3 }) +
        `<path d="M-88 -14 L82 -14 L94 -50 L-74 -50 Z" fill="${AZUL}" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M-66 -48 L-48 -16 M-26 -48 L-8 -16 M14 -48 L32 -16 M54 -48 L72 -16" stroke="${DORADO}" stroke-width="4"/>` +
        `<polygon points="-18,4 24,22 -18,40" fill="${DORADO}"/>`;
    return grupo(x, y, escala, pieza);
}

/** Gráfica de barras con su moneda, para sistema y estadísticas. */
function iconoSistema(x, y, escala = 1) {
    const pieza =
        rect({ x: -74, y: -54, ancho: 148, alto: 92, radio: 10, fill: OSCURO, stroke: DORADO, grosor: 3 }) +
        rect({ x: -46, y: 8, ancho: 20, alto: 22, radio: 3, fill: "#3498db" }) +
        rect({ x: -16, y: -8, ancho: 20, alto: 38, radio: 3, fill: DORADO }) +
        rect({ x: 14, y: -26, ancho: 20, alto: 56, radio: 3, fill: "#7dffa8" }) +
        `<path d="M-56 20 L56 20" stroke="${DORADO}" stroke-width="2" opacity=".7"/>` +
        rect({ x: -22, y: 42, ancho: 44, alto: 10, radio: 4, fill: "#8a6a1f" }) +
        moneda(66, -46, 16);
    return grupo(x, y, escala, pieza);
}

/** Escudo con moneda, para moderación. */
function iconoModeracion(x, y, escala = 1) {
    const pieza =
        `<path d="M0 -78 Q46 -58 46 -18 Q46 42 0 76 Q-46 42 -46 -18 Q-46 -58 0 -78 Z" fill="${AZUL}" stroke="${DORADO}" stroke-width="4"/>` +
        `<path d="M0 -50 L0 42 M-28 -14 L28 -14" stroke="${DORADO}" stroke-width="5" stroke-linecap="round"/>` +
        moneda(56, 48, 14);
    return grupo(x, y, escala, pieza);
}

/** Altavoz con ondas, para sonidos. */
function iconoSonidos(x, y, escala = 1) {
    const pieza =
        `<polygon points="-76,-20 -38,-20 2,-52 2,52 -38,20 -76,20" fill="${OSCURO}" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M26 -24 Q44 0 26 24 M46 -40 Q76 0 46 40" fill="none" stroke="${DORADO}" stroke-width="5" stroke-linecap="round"/>` +
        moneda(56, 46, 13);
    return grupo(x, y, escala, pieza);
}

module.exports = {
    iconoPortada,
    iconoConfig,
    iconoBanco: iconoInventario,
    iconoCatalogo,
    iconoNiveles,
    iconoApuestas,
    iconoComunidad,
    iconoSistema,
    iconoModeracion,
    iconoSonidos,
    ICONOS: {
        portada: iconoPortada,
        banco: iconoInventario,
        niveles: iconoNiveles,
        catalogo: iconoCatalogo,
        apuestas: iconoApuestas,
        comunidad: iconoComunidad,
        config: iconoConfig,
        sistema: iconoSistema,
        moderacion: iconoModeracion,
        sonidos: iconoSonidos,
    },
};
