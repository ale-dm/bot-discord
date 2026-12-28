// Escenas dibujadas del bingo (#1018): la vista pública con el tablero de los 75 números (marcados los ya
// cantados) y, a la derecha, última bola, anteriores y bote; y el cartón privado de cada jugador, siguiendo la
// muestra docs/planificacion/diseno/casino/bingo.svg. El tablero público nunca es el cartón de nadie.
const { COLORES, crearLienzo, formatoNumero, rect, renderizarPng, texto } = require("../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 620;
const ALTO_CARTON = 420;
const FONDO = { centro: "#1f7a8c", borde: "#072a33" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const CELDA = { ancho: 60, alto: 59, xs: [47, 113, 179, 245, 311], ys: [72, 137, 202, 267, 332] };
const CABECERAS = ["B", "I", "N", "G", "O"];
const COLOR_CELDA = "#fdfbf5";
const COLOR_MARCADA = "#f2b51d";
const COLOR_CASILLA = "#0d4652";
const COLOR_CASILLA_BORDE = "#2f7682";
const TINTA = "#161a1d";
const COLOR_GANA = "#7dffa8";
const COLOR_PIERDE = "#ff8a8a";
const TABLERO = { x: 30, y: 136, anchoCelda: 68, altoCelda: 27, pasoCol: 78, pasoFila: 31 };
const COLUMNA = {
    sala: { x: 560, y: 160, radio: 60, labelY: 64, bolasX: 476, bolasY: 275, bolasPaso: 56, boteY: 380, montoY: 430, montoTam: 44 },
    carton: { x: 540, y: 135, radio: 55, labelY: 58, bolasX: 453, bolasY: 235, bolasPaso: 58, boteY: 315, montoY: 360, montoTam: 42 },
};

const defsFondo = () =>
    `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
const tamanoJusto = (contenido, max = 36, ancho = 420) =>
    Math.max(22, Math.min(max, Math.floor(ancho / (Math.max(1, String(contenido).length) * 0.56))));

/** «N·38» con el punto de la muestra. */
function nombreBola(n) {
    const columna = CABECERAS[Math.floor((Number(n) - 1) / 15)] || "";
    return `${columna}·${n}`;
}

function bolaGrande(numero, cfg) {
    const etiqueta = numero ? nombreBola(numero) : "—";
    const tamano = etiqueta.length <= 3 ? 50 : 42;
    return (
        `<circle cx="${cfg.x}" cy="${cfg.y}" r="${cfg.radio}" fill="${COLOR_CELDA}" stroke="${COLORES.DORADO}" stroke-width="4"/>` +
        texto({ x: cfg.x, y: cfg.y + tamano * 0.35, texto: etiqueta, tamano, color: TINTA })
    );
}

function bolasAnteriores(bolas, cfg) {
    const anteriores = (Array.isArray(bolas) ? bolas : []).slice(0, -1).slice(-4).reverse();
    return anteriores
        .map((n, i) => {
            const x = cfg.bolasX + i * cfg.bolasPaso;
            return (
                `<circle cx="${x}" cy="${cfg.bolasY}" r="24" fill="${COLOR_CELDA}" stroke="${COLORES.DORADO}" stroke-width="4"/>` +
                texto({ x, y: cfg.bolasY + 8, texto: String(n), tamano: 22, color: TINTA })
            );
        })
        .join("");
}

function columnaDerecha(bote, cfg) {
    return (
        texto({ x: cfg.x, y: cfg.labelY, texto: "ÚLTIMA BOLA", tamano: 22, color: COLORES.TEXTO }) +
        texto({ x: cfg.x, y: cfg.boteY, texto: "BOTE", tamano: 22, color: COLORES.TEXTO }) +
        texto({ x: cfg.x, y: cfg.montoY, texto: formatoNumero(bote), tamano: cfg.montoTam, color: COLORES.DORADO })
    );
}

function estadoSala(vista) {
    if (vista.estado === "terminada") return { texto: "¡BINGO!", color: COLOR_GANA };
    if (vista.estado === "cancelada") return { texto: "CANCELADA", color: COLOR_PIERDE };
    if (vista.estado === "jugando") return { texto: "EN JUEGO", color: COLORES.TEXTO };
    return { texto: "ESPERANDO JUGADORES", color: COLORES.DORADO };
}

function encabezadoSala(vista) {
    const estado = estadoSala(vista);
    const bolas = Array.isArray(vista.bolas) ? vista.bolas : [];
    const cantadas = Number.isFinite(Number(vista.cantadas)) ? Number(vista.cantadas) : bolas.length;
    const total = Number(vista.total) || 75;
    const lineaEstado = vista.estado === "esperando" ? estado.texto : `${estado.texto} · ${cantadas}/${total} bolas`;
    return (
        texto({
            x: TABLERO.x,
            y: 50,
            texto: vista.sala ? `BINGO #${vista.sala}` : "BINGO",
            tamano: 34,
            color: COLORES.DORADO,
            ancla: "start",
        }) +
        texto({
            x: TABLERO.x,
            y: 90,
            texto: lineaEstado,
            tamano: tamanoJusto(lineaEstado, 26),
            color: estado.color,
            ancla: "start",
        })
    );
}

function celdaTablero(numero, x, y, marcada) {
    const cuerpo = rect({
        x,
        y,
        ancho: TABLERO.anchoCelda,
        alto: TABLERO.altoCelda,
        radio: 6,
        fill: marcada ? COLOR_MARCADA : COLOR_CASILLA,
        stroke: marcada ? null : COLOR_CASILLA_BORDE,
        grosor: 1,
    });
    return (
        cuerpo +
        texto({ x: x + TABLERO.anchoCelda / 2, y: y + 20, texto: String(numero), tamano: 22, color: marcada ? TINTA : COLOR_CELDA })
    );
}

function tableroNumeros(vista) {
    const bolas = new Set((Array.isArray(vista.bolas) ? vista.bolas : []).map(Number));
    const piezas = [];
    for (let col = 0; col < CABECERAS.length; col++) {
        const x = TABLERO.x + col * TABLERO.pasoCol;
        piezas.push(texto({ x: x + TABLERO.anchoCelda / 2, y: 126, texto: CABECERAS[col], tamano: 24, color: COLORES.DORADO }));
        for (let fila = 0; fila < 15; fila++) {
            const numero = col * 15 + fila + 1;
            piezas.push(celdaTablero(numero, x, TABLERO.y + fila * TABLERO.pasoFila, bolas.has(numero)));
        }
    }
    return piezas.join("");
}

/** Dibuja la escena pública: tablero de 75 números a la izquierda y última bola, anteriores y bote a la derecha. */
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
    const cfg = COLUMNA.sala;
    lienzo.agregar(
        encabezadoSala({ ...vista, bolas }),
        tableroNumeros({ ...vista, bolas }),
        bolaGrande(bolas.at(-1) || null, cfg),
        bolasAnteriores(bolas, cfg),
        columnaDerecha(vista.bote, cfg),
    );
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
        alto: ALTO_CARTON,
        defs: defsFondo(),
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    const bolas = Array.isArray(vista.bolas) ? vista.bolas : [];
    const cfg = COLUMNA.carton;
    lienzo.agregar(
        cartonDibujo(vista),
        bolaGrande(bolas.at(-1) || null, cfg),
        bolasAnteriores(bolas, cfg),
        columnaDerecha(vista.bote, cfg),
    );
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
    ALTO_CARTON,
    dibujarSala,
    dibujarCarton,
    dibujarEscena,
    renderizarSala,
    renderizarCarton,
    renderizarEscena,
};
