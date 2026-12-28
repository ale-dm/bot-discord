// Escena dibujada del rasca y gana (muestra docs/planificacion/diseno/casino/rasca.png): el cartón de 3×3 con los
// símbolos dibujados (resvg no pinta emojis) y a la izquierda el título y el premio o la pérdida.
const { COLORES, crearLienzo, formatoNumero, rect, renderizarPng, texto } = require("../../systems/casino/dibujo");
const { colocarSimbolo } = require("./tragaperrasSimbolosDibujo");

const ANCHO = 700;
const ALTO = 420;
const FONDO = { centro: "#b0832a", borde: "#4a3207" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const CELDA = { ancho: 98, alto: 102, xs: [345, 453, 561], ys: [45, 157, 269] };
const CENTRO_X = 170;
const COLOR_PERDIDA = "#ffe0d0";
const PLURALES = {
    Cereza: "Cerezas",
    Limón: "Limones",
    Naranja: "Naranjas",
    Uvas: "Uvas",
    Campana: "Campanas",
    Diamante: "Diamantes",
    Estrella: "Estrellas",
};
const plural = (nombre) => PLURALES[nombre] || `${nombre}s`;

const tamanoJusto = (contenido, max, ancho = 300) =>
    Math.max(22, Math.min(max, Math.floor(ancho / (Math.max(1, String(contenido).length) * 0.56))));

function defsFondo() {
    return `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
}

function celda(simbolo, { x, y, ganadora }) {
    return (
        rect({
            x,
            y,
            ancho: CELDA.ancho,
            alto: CELDA.alto,
            radio: 12,
            fill: COLORES.CARTA,
            stroke: ganadora ? "#2fb45a" : "#c9c2b0",
            grosor: ganadora ? 7 : 2,
        }) + colocarSimbolo(simbolo, { x: x + CELDA.ancho / 2, y: y + CELDA.alto / 2, escala: 0.85 })
    );
}

function carton(vista) {
    const simbolos = Array.isArray(vista.carton) ? vista.carton : [];
    const ganador = vista.resultado?.simbolo || null;
    return simbolos
        .slice(0, 9)
        .map((simbolo, i) =>
            celda(simbolo, {
                x: CELDA.xs[i % 3],
                y: CELDA.ys[Math.floor(i / 3)],
                ganadora: Boolean(ganador) && simbolo === ganador,
            }),
        )
        .join("");
}

function textoPremio(vista) {
    const resultado = vista.resultado;
    return (
        texto({ x: CENTRO_X, y: 95, texto: "RASCA", tamano: 42, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 142, texto: "Y GANA", tamano: 42, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 232, texto: `TRES ${plural(resultado.nombre).toUpperCase()}`, tamano: 28, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 295, texto: `×${resultado.multiplicador}`, tamano: 60, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 350, texto: `+${formatoNumero(vista.neto)} netos`, tamano: 32, color: "#d8ffb0" })
    );
}

function textoPerdida(vista) {
    const perdida = `-${formatoNumero(vista.apuesta)}`;
    return (
        texto({ x: CENTRO_X, y: 95, texto: "RASCA", tamano: 42, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 142, texto: "Y GANA", tamano: 42, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 240, texto: "SIN PREMIO", tamano: 36, color: "#ffffff" }) +
        texto({ x: CENTRO_X, y: 310, texto: perdida, tamano: tamanoJusto(perdida, 60, 320), color: COLOR_PERDIDA }) +
        texto({
            x: CENTRO_X,
            y: 360,
            texto: "apuesta perdida",
            tamano: tamanoJusto("apuesta perdida", 26),
            color: COLOR_PERDIDA,
        })
    );
}

/** Dibuja la escena del cartón y el resultado. */
function dibujarEscena(vista = {}) {
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFondo(),
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    lienzo.agregar(vista.resultado ? textoPremio(vista) : textoPerdida(vista), carton(vista));
    return lienzo.svg();
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = { ANCHO, ALTO, dibujarEscena, renderizarEscena };
