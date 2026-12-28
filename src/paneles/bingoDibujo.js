// Escenas dibujadas del bingo (#1018): la vista pública (bolas cantadas y bote, sin cartón) y el cartón privado de
// cada jugador, siguiendo la muestra docs/planificacion/diseno/casino/bingo.svg.
const { COLORES, crearLienzo, formatoNumero, rect, renderizarPng, texto } = require("../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 420;
const FONDO = { centro: "#1f7a8c", borde: "#072a33" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const CELDA = { ancho: 60, alto: 59, xs: [47, 113, 179, 245, 311], ys: [72, 137, 202, 267, 332] };
const CABECERAS = ["B", "I", "N", "G", "O"];
const COLOR_CELDA = "#fdfbf5";
const COLOR_MARCADA = "#f2b51d";
const TINTA = "#161a1d";
const COLOR_GANA = "#7dffa8";
const COLOR_PIERDE = "#ff8a8a";
const X_CENTRO = 540;

const defsFondo = () =>
    `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
const tamanoJusto = (contenido, max = 36, ancho = 340) =>
    Math.max(22, Math.min(max, Math.floor(ancho / (Math.max(1, String(contenido).length) * 0.56))));

/** «N·38» con el punto de la muestra. */
function nombreBola(n) {
    const columna = CABECERAS[Math.floor((Number(n) - 1) / 15)] || "";
    return `${columna}·${n}`;
}

function bolaGrande(numero) {
    const etiqueta = numero ? nombreBola(numero) : "—";
    const tamano = etiqueta.length <= 3 ? 50 : 42;
    return (
        `<circle cx="${X_CENTRO}" cy="135" r="55" fill="${COLOR_CELDA}" stroke="${COLORES.DORADO}" stroke-width="4"/>` +
        texto({ x: X_CENTRO, y: 135 + tamano * 0.35, texto: etiqueta, tamano, color: TINTA })
    );
}

function bolasAnteriores(bolas) {
    const anteriores = (Array.isArray(bolas) ? bolas : []).slice(0, -1).slice(-4).reverse();
    return anteriores
        .map((n, i) => {
            const x = 453 + i * 58;
            return (
                `<circle cx="${x}" cy="235" r="24" fill="${COLOR_CELDA}" stroke="${COLORES.DORADO}" stroke-width="4"/>` +
                texto({ x, y: 243, texto: String(n), tamano: 22, color: TINTA })
            );
        })
        .join("");
}

function columnaBote(bote) {
    return (
        texto({ x: X_CENTRO, y: 58, texto: "ÚLTIMA BOLA", tamano: 22, color: COLORES.TEXTO }) +
        texto({ x: X_CENTRO, y: 315, texto: "BOTE", tamano: 22, color: COLORES.TEXTO }) +
        texto({ x: X_CENTRO, y: 360, texto: formatoNumero(bote), tamano: 42, color: COLORES.DORADO })
    );
}

function estadoSala(vista) {
    if (vista.estado === "terminada") return { texto: "¡BINGO!", color: COLOR_GANA };
    if (vista.estado === "cancelada") return { texto: "CANCELADA", color: COLOR_PIERDE };
    if (vista.estado === "jugando") return { texto: "EN JUEGO", color: COLORES.TEXTO };
    return { texto: "ESPERANDO JUGADORES", color: COLORES.DORADO };
}

function bloqueSala(vista) {
    const estado = estadoSala(vista);
    const salida = vista.bolas || [];
    const cantadas = Number.isFinite(Number(vista.cantadas)) ? Number(vista.cantadas) : salida.length;
    const total = Number(vista.total) || 75;
    return (
        texto({ x: 40, y: 70, texto: "BINGO", tamano: 42, color: COLORES.DORADO, ancla: "start" }) +
        (vista.sala ? texto({ x: 40, y: 108, texto: `SALA #${vista.sala}`, tamano: 24, ancla: "start" }) : "") +
        texto({
            x: 40,
            y: 170,
            texto: estado.texto,
            tamano: tamanoJusto(estado.texto, 36),
            color: estado.color,
            ancla: "start",
        }) +
        texto({ x: 40, y: 214, texto: `${cantadas} de ${total} bolas`, tamano: 26, ancla: "start" })
    );
}

/** Dibuja la escena pública: título y estado a la izquierda, última bola, anteriores y bote a la derecha. */
function dibujarSala(vista = {}) {
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFondo(),
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    const bolas = Array.isArray(vista.bolas) ? vista.bolas : [];
    const ultima = bolas.at(-1) || null;
    lienzo.agregar(bloqueSala({ ...vista, bolas }), bolaGrande(ultima), bolasAnteriores(bolas), columnaBote(vista.bote));
    return lienzo.svg();
}

function estrellaCentro(x, y) {
    return `<g transform="translate(${x} ${y}) scale(.6)"><path d="M0-40 11-13 40-11 18 8 25 36 0 21-25 36-18 8-40-11-11-13Z" fill="#ffd23f" stroke="#c48f00" stroke-width="3"/></g>`;
}

function celdaCarton(numero, x, y, marcada) {
    const fill = marcada ? COLOR_MARCADA : COLOR_CELDA;
    const cuerpo = rect({ x, y, ancho: CELDA.ancho, alto: CELDA.alto, radio: 9, fill });
    if (!numero) return cuerpo + estrellaCentro(x + CELDA.ancho / 2, y + CELDA.alto / 2 - 0.5);
    return cuerpo + texto({ x: x + CELDA.ancho / 2, y: y + 39, texto: String(numero), tamano: 25, color: TINTA });
}

function cartonDibujo(vista) {
    const carton = Array.isArray(vista.carton) ? vista.carton : [];
    const marcadas = new Set(Array.isArray(vista.marcadas) ? vista.marcadas : [...(vista.marcadas || [])]);
    const cabeceras = CABECERAS.map((c, i) => texto({ x: 77 + i * 66, y: 58, texto: c, tamano: 32, color: COLORES.DORADO })).join("");
    const celdas = [];
    for (let col = 0; col < CABECERAS.length; col++) {
        const numeros = Array.isArray(carton[col]) ? carton[col] : [];
        for (let fila = 0; fila < 5; fila++) {
            const numero = numeros[fila] || 0;
            celdas.push(celdaCarton(numero, CELDA.xs[col], CELDA.ys[fila], numero !== 0 && marcadas.has(numero)));
        }
    }
    return cabeceras + celdas.join("");
}

/** Dibuja el cartón privado de un jugador con las bolas ya marcadas y la última bola. */
function dibujarCarton(vista = {}) {
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFondo(),
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    const bolas = Array.isArray(vista.bolas) ? vista.bolas : [];
    const ultima = bolas.at(-1) || null;
    lienzo.agregar(cartonDibujo(vista), bolaGrande(ultima), bolasAnteriores(bolas), columnaBote(vista.bote));
    return lienzo.svg();
}

async function renderizarSala(vista) {
    return renderizarPng(dibujarSala(vista));
}

async function renderizarCarton(vista) {
    return renderizarPng(dibujarCarton(vista));
}

function dibujarEscena(vista = {}) {
    return vista.tipo === "carton" ? dibujarCarton(vista) : dibujarSala(vista);
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = {
    ANCHO,
    ALTO,
    dibujarSala,
    dibujarCarton,
    dibujarEscena,
    renderizarSala,
    renderizarCarton,
    renderizarEscena,
};
