// Escena dibujada del doble o nada (muestra docs/planificacion/diseno/casino/doble.png): la moneda con cara o cruz
// y, debajo, el resultado grande (gana en verde, pierde en rojo).
const { COLORES, crearLienzo, renderizarPng, texto } = require("../../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 420;
const FONDO = { centro: "#9c2233", borde: "#33070d" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const CENTRO = { x: 350, y: 205 };
const COLOR_CARA = "#f2b51d";
const COLOR_CRUZ = "#b98a1c";

const numero = (n) => Number(n || 0).toLocaleString("es");
const tamanoJusto = (contenido, max = 36, ancho = 620) =>
    Math.max(22, Math.min(max, Math.floor(ancho / (Math.max(1, String(contenido).length) * 0.58))));

function defsFondo() {
    return `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
}

function moneda(gana) {
    const fondo = COLORES.DORADO;
    const letra = gana ? "C" : "X";
    return (
        `<circle cx="${CENTRO.x}" cy="${CENTRO.y}" r="102" fill="${fondo}" stroke="${gana ? COLOR_CARA : COLOR_CRUZ}" stroke-width="10"/>` +
        `<circle cx="${CENTRO.x}" cy="${CENTRO.y}" r="78" fill="none" stroke="${gana ? "#a87700" : "#7a5600"}" stroke-width="3" stroke-dasharray="6 7"/>` +
        texto({ x: CENTRO.x, y: CENTRO.y + 29, texto: letra, tamano: 82, color: "#7a5600" })
    );
}

function resultado(vista) {
    const gana = Boolean(vista.gana);
    const textoResultado = gana
        ? `¡CARA! ${numero(vista.ganancia)} → ${numero(Number(vista.ganancia) * 2)}`
        : `¡CRUZ! pierdes ${numero(vista.ganancia)}`;
    return (
        texto({ x: ANCHO / 2, y: 58, texto: "DOBLE O NADA", tamano: 32, color: COLORES.DORADO, espaciado: 4 }) +
        moneda(gana) +
        texto({
            x: ANCHO / 2,
            y: 362,
            texto: textoResultado,
            tamano: tamanoJusto(textoResultado, 36),
            color: gana ? COLORES.GANANCIA : COLORES.PERDIDA,
        }) +
        texto({ x: ANCHO / 2, y: 398, texto: "solo una vez por victoria", tamano: 22 })
    );
}

/** Dibuja la moneda y el resultado del doble o nada. */
function dibujarEscena(vista = {}) {
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFondo(),
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    lienzo.agregar(resultado(vista));
    return lienzo.svg();
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = { ANCHO, ALTO, dibujarEscena, renderizarEscena };
