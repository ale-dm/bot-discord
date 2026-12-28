// Escena dibujada del torneo de casino (#1019): el podio de los tres primeros con su nombre, su ganancia neta y el
// premio, y el bote y la hora en el subtítulo. Sigue la muestra docs/planificacion/diseno/casino/torneo.svg.
const { COLORES, crearLienzo, formatoNeto, formatoNumero, renderizarPng, rect, texto } = require("../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 420;
const FONDO = { centro: "#8a6a1f", borde: "#2c2005" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const BARRAS = {
    1: { x: 275, y: 160, ancho: 150, alto: 180, fill: "#f2c22d" },
    2: { x: 110, y: 220, ancho: 150, alto: 120, fill: "#c9ced3" },
    3: { x: 440, y: 255, ancho: 150, alto: 85, fill: "#cd8a4f" },
};
const ORDEN = [2, 1, 3];
const TINTA = "#161a1d";

/** Recorta un texto para que quepa en `ancho` píxeles con el tamaño de fuente dado. */
function recortar(valor, ancho, tamano) {
    const s = String(valor ?? "");
    const maximos = Math.max(1, Math.floor(ancho / (tamano * 0.58)));
    return s.length > maximos ? `${s.slice(0, maximos - 1)}…` : s;
}

/** Tamaño justo del título en mayúsculas para que no se salga del lienzo. */
function tamanoTitulo(titulo) {
    const largo = String(titulo || "").length;
    return Math.max(22, Math.min(30, Math.floor(640 / (Math.max(1, largo) * 0.68))));
}

function barraPodio(puesto, fila) {
    const barra = BARRAS[puesto];
    const centroX = barra.x + barra.ancho / 2;
    const escalon =
        rect({ x: barra.x, y: barra.y, ancho: barra.ancho, alto: barra.alto, radio: 8, fill: barra.fill }) +
        texto({ x: centroX, y: barra.y + 50, texto: String(puesto), tamano: 44, color: TINTA });
    if (!fila) return escalon;
    const nombre = recortar(fila.nombre, 160, 22);
    const tieneNeto = fila.neto !== null && fila.neto !== undefined;
    const neto = tieneNeto ? formatoNeto(fila.neto) : "";
    const colorNeto = tieneNeto ? (fila.neto < 0 ? COLORES.PERDIDA : COLORES.GANANCIA) : COLORES.TEXTO;
    const premio = fila.premio > 0 ? formatoNumero(fila.premio) : "";
    return (
        escalon +
        texto({ x: centroX, y: barra.y - 38, texto: nombre, tamano: 22, color: COLORES.TEXTO }) +
        (tieneNeto ? texto({ x: centroX, y: barra.y - 12, texto: neto, tamano: 22, color: colorNeto }) : "") +
        (premio ? texto({ x: centroX, y: 372, texto: premio, tamano: 22, color: COLORES.DORADO }) : "")
    );
}

/** Dibuja la escena del torneo con el podio de los tres primeros de `vista.filas`. */
function dibujarEscena(vista = {}) {
    const filas = Array.isArray(vista.filas) ? vista.filas : [];
    const titulo = String(vista.titulo || "TORNEO DE CASINO").toUpperCase();
    const subtitulo = String(vista.subtitulo || "");
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`,
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    const podio = ORDEN.map((puesto) => barraPodio(puesto, filas[puesto - 1]));
    lienzo.agregar(
        texto({
            x: 350,
            y: 55,
            texto: titulo,
            tamano: tamanoTitulo(titulo),
            color: COLORES.TEXTO,
            espaciado: 3,
        }),
        texto({ x: 350, y: 87, texto: recortar(subtitulo, 660, 22), tamano: 22, color: COLORES.TEXTO }),
        podio.join(""),
    );
    return lienzo.svg();
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = { ANCHO, ALTO, BARRAS, dibujarEscena, renderizarEscena };
