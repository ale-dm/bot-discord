// Cartas de baraja dibujadas en SVG: valor con la fuente Outfit y el palo como trazo/forma, nunca como glifo de texto.
const { COLORES, rect, texto } = require("./dibujo");

const ANCHO_CARTA = 92;
const ALTO_CARTA = 128;

function paloDe(carta) {
    const suit = String(carta?.suit ?? carta?.palo ?? "");
    if (suit.includes("♥") || suit.includes("heart")) return "corazon";
    if (suit.includes("♦") || suit.includes("diamond")) return "diamante";
    if (suit.includes("♣") || suit.includes("club")) return "trebol";
    return "pica";
}

function rangoDe(carta) {
    const crudo = String(carta?.display ?? "").replace(/[^A-Za-z0-9]/g, "");
    if (/^(?:10|[2-9]|[AJQK])$/.test(crudo)) return crudo;
    // Las cartas del póker traen `rango` (2..14) y `texto`; las del blackjack, `value` y `display`.
    const rango = Number(carta?.rango);
    if (rango === 14) return "A";
    if (rango === 13) return "K";
    if (rango === 12) return "Q";
    if (rango === 11) return "J";
    if (rango >= 2 && rango <= 10) return String(rango);
    const valor = Number(carta?.value);
    if (valor === 11) return "A";
    if (valor >= 2 && valor <= 10) return String(valor);
    return "?";
}

function esRoja(carta) {
    const palo = paloDe(carta);
    return palo === "corazon" || palo === "diamante";
}

function paloDibujo(palo, color) {
    if (palo === "diamante") {
        return `<path d="M0-16 12 0 0 16-12 0Z" transform="translate(46 82) scale(1.7)" fill="${color}"/>`;
    }
    if (palo === "corazon") {
        return `<path d="M0 15C-8 7-15 1-15-6a8 8 0 0 1 15-4 8 8 0 0 1 15 4C15 1 8 7 0 15Z" transform="translate(46 82) scale(1.7)" fill="${color}"/>`;
    }
    if (palo === "trebol") {
        return `<g transform="translate(46 82) scale(1.7)" fill="${color}"><circle cx="0" cy="-7" r="7"/><circle cx="-8" cy="3" r="7"/><circle cx="8" cy="3" r="7"/><path d="M-3 6h6l2 9h-10z"/></g>`;
    }
    return `<path d="M0-14C8-6 14-1 14 5a7 7 0 0 1-12 4l3 8H-5l3-8a7 7 0 0 1-12-4C-14-1-8-6 0-14Z" transform="translate(46 82) scale(1.7)" fill="${color}"/>`;
}

function cartaBocaArriba(carta) {
    const color = esRoja(carta) ? COLORES.ROJO : COLORES.NEGRO;
    const cuerpo = rect({ x: 3, y: 5, ancho: ANCHO_CARTA, alto: ALTO_CARTA, radio: 10, fill: COLORES.SOMBRA, opacidad: 0.3 });
    return (
        cuerpo +
        rect({ ancho: ANCHO_CARTA, alto: ALTO_CARTA, radio: 10, fill: COLORES.CARTA }) +
        texto({ x: 10, y: 34, texto: rangoDe(carta), tamano: 30, color, ancla: "start" }) +
        paloDibujo(paloDe(carta), color)
    );
}

function cartaBocaAbajo() {
    return (
        rect({ x: 3, y: 5, ancho: ANCHO_CARTA, alto: ALTO_CARTA, radio: 10, fill: COLORES.SOMBRA, opacidad: 0.3 }) +
        rect({ ancho: ANCHO_CARTA, alto: ALTO_CARTA, radio: 10, fill: COLORES.CARTA }) +
        rect({ x: 6, y: 6, ancho: 80, alto: 116, radio: 7, fill: COLORES.REVERSO }) +
        `<path d="M46 34 70 64 46 94 22 64Z" fill="none" stroke="${COLORES.DORADO}" stroke-width="3"/>`
    );
}

/** Una carta en `(x, y)` con el ancho pedido (mantiene la proporción 92×128). */
function dibujarCarta({ x = 0, y = 0, ancho = ANCHO_CARTA, carta, bocaAbajo = false }) {
    const escala = ancho / ANCHO_CARTA;
    const cuerpo = bocaAbajo ? cartaBocaAbajo() : cartaBocaArriba(carta);
    return `<g transform="translate(${Number(x).toFixed(2)} ${Number(y).toFixed(2)}) scale(${escala.toFixed(4)})">${cuerpo}</g>`;
}

module.exports = { ANCHO_CARTA, ALTO_CARTA, rangoDe, paloDe, dibujarCarta };
