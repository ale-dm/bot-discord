// Carretes dibujados de la tragaperras (muestra docs/planificacion/diseno/casino/tragaperras.png): fondo morado,
// bote arriba, tres carretes con el símbolo central grande y los de al lado tenues, y abajo el premio y lo ganado.
// El GIF de "girando" se genera con scripts/generar-tragaperras-gif.js a partir de estas piezas; el resto se dibuja
// al vuelo. No hay nada de Discord aquí.
const { ORDEN, SIMBOLOS } = require("../../systems/casino/tragaperrasSimbolos");
const { COLORES, crearLienzo, rect, renderizarPng, texto } = require("../../systems/casino/dibujo");
const { colocarSimbolo, coloresSimbolos } = require("./tragaperrasSimbolosDibujo");

const ANCHO = 700;
const ALTO = 420;
const FONDO = { centro: "#6a2390", borde: "#210a35" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const REELES = [
    { x: 105, cx: 180 },
    { x: 275, cx: 350 },
    { x: 445, cx: 520 },
];
const REEL_Y = 100;
const REEL_ANCHO = 150;
const REEL_ALTO = 220;
const REEL_RADIO = 14;
const CENTRO_Y = 210;
const ARRIBA_Y = 125;
const ABAJO_Y = 296;
const SEPARACION_GIRO = 92;
const CICLO_GIRO = 5 * SEPARACION_GIRO;

// Giro del GIF: 22 fotogramas de 80 ms (1,76 s) y una pausa antes del resultado.
const FOTOGRAMAS = 22;
const RETARDO_MS = 80;
const PAUSA_FINAL_MS = 250;
const DURACION_GIRO_MS = FOTOGRAMAS * RETARDO_MS;
const ESPERA_GIRO_MS = DURACION_GIRO_MS + PAUSA_FINAL_MS;

// Opacidades de los símbolos (centro, intermedio y tenue); la paleta del GIF las reserva todas.
const OPACIDADES_SIMBOLO = [1, 0.55, 0.28];

const COLOR_PREMIO = {
    perdida: COLORES.PERDIDA,
    recupera: "#d4ceda",
    doble: COLORES.GANANCIA,
    triple: COLORES.DORADO,
    jackpot: "#ffd84d",
};

function formatoNumero(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatoNeto(neto) {
    return `${neto >= 0 ? "+" : "-"}${formatoNumero(Math.abs(Number(neto) || 0))}`;
}

function defsEscena() {
    const clips = REELES.map(
        (r, i) =>
            `<clipPath id="reel-${i}"><rect x="${r.x}" y="${REEL_Y}" width="${REEL_ANCHO}" height="${REEL_ALTO}" rx="${REEL_RADIO}"/></clipPath>`,
    ).join("");
    return `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>${clips}`;
}

function lienzoEscena() {
    return crearLienzo({ ancho: ANCHO, alto: ALTO, defs: defsEscena(), fondo: "url(#fondo)", radio: 18, borde: BORDE });
}

/** Solo el fondo morado (sin marco ni carretes), para sacar su paleta en el generador del GIF. */
function dibujarFondo() {
    return crearLienzo({ ancho: ANCHO, alto: ALTO, defs: defsEscena(), fondo: "url(#fondo)", radio: 18 }).svg();
}

function capaBote(bote) {
    if (bote == null) return texto({ x: ANCHO / 2, y: 68, texto: "TRAGAPERRAS", tamano: 24, espaciado: 4 });
    return (
        texto({ x: ANCHO / 2, y: 52, texto: "BOTE", tamano: 22, espaciado: 6 }) +
        texto({ x: ANCHO / 2, y: 86, texto: formatoNumero(bote), tamano: 34, color: COLORES.DORADO })
    );
}

function lineaCentral() {
    return (
        `<path d="M80 ${CENTRO_Y}H105M595 ${CENTRO_Y}H620" stroke="${COLORES.DORADO}" stroke-width="7"/>` +
        REELES.map((r) => rect({ x: r.x, y: REEL_Y, ancho: REEL_ANCHO, alto: REEL_ALTO, radio: REEL_RADIO, fill: COLORES.CARTA })).join("")
    );
}

function vecinos(simbolo, indice) {
    const i = Math.max(0, ORDEN.indexOf(simbolo));
    return {
        arriba: ORDEN[(i + 1 + indice * 2) % ORDEN.length],
        abajo: ORDEN[(i + 5 + indice) % ORDEN.length],
    };
}

function reelResultado(reel, indice, simbolo) {
    const { arriba, abajo } = vecinos(simbolo, indice);
    return (
        rect({ x: reel.x, y: REEL_Y, ancho: REEL_ANCHO, alto: REEL_ALTO, radio: REEL_RADIO, fill: COLORES.CARTA }) +
        colocarSimbolo(arriba, { x: reel.cx, y: ARRIBA_Y, escala: 0.6, opacidad: 0.28 }) +
        colocarSimbolo(simbolo, { x: reel.cx, y: CENTRO_Y, escala: 1.25 }) +
        colocarSimbolo(abajo, { x: reel.cx, y: ABAJO_Y, escala: 0.6, opacidad: 0.28 })
    );
}

function simboloGirando(simbolo, { cx, y, distancia }) {
    if (distancia < 42) return colocarSimbolo(simbolo, { x: cx, y, escala: 1.25, opacidad: OPACIDADES_SIMBOLO[0] });
    if (distancia < 84) return colocarSimbolo(simbolo, { x: cx, y, escala: 0.92, opacidad: OPACIDADES_SIMBOLO[1] });
    return colocarSimbolo(simbolo, { x: cx, y, escala: 0.6, opacidad: OPACIDADES_SIMBOLO[2] });
}

function reelGirando(reel, indice, fase) {
    const desplazamiento = (fase * (34 + indice * 7) + indice * 150) % CICLO_GIRO;
    const piezas = [];
    for (let j = 0; j < 5; j++) {
        const y = CENTRO_Y + ((j * SEPARACION_GIRO + desplazamiento) % CICLO_GIRO) - CICLO_GIRO / 2;
        if (y < REEL_Y - 60 || y > REEL_Y + REEL_ALTO + 60) continue;
        const simbolo = ORDEN[(j + indice * 2 + fase) % ORDEN.length];
        piezas.push(simboloGirando(simbolo, { cx: reel.cx, y, distancia: Math.abs(y - CENTRO_Y) }));
    }
    return (
        rect({ x: reel.x, y: REEL_Y, ancho: REEL_ANCHO, alto: REEL_ALTO, radio: REEL_RADIO, fill: COLORES.CARTA }) +
        `<g clip-path="url(#reel-${indice})">${piezas.join("")}</g>`
    );
}

function simboloRepetido(carretes, tipo) {
    if (tipo === "perdida") return null;
    const conteo = new Map();
    for (const s of carretes) conteo.set(s, (conteo.get(s) || 0) + 1);
    for (const [s, n] of conteo) if (n >= 2) return s;
    return carretes[0];
}

function etiquetaPremio(vista) {
    if (vista.etiqueta) return { etiqueta: vista.etiqueta, color: vista.colorEtiqueta || COLOR_PREMIO[vista.tipo] || COLORES.TEXTO };
    const simbolo = simboloRepetido(vista.carretes || [], vista.tipo);
    const nombre = simbolo ? SIMBOLOS[simbolo]?.nombre.toUpperCase() : "";
    const multi = String(vista.multiplicador || "").replace(/^x/i, "×");
    if (vista.tipo === "jackpot") return { etiqueta: "¡JACKPOT!", color: COLOR_PREMIO.jackpot };
    if (vista.tipo === "triple") return { etiqueta: `TRIPLE ${nombre} ×${multi.replace(/^×/, "")}`, color: COLOR_PREMIO.triple };
    if (vista.tipo === "doble") {
        const color = Number(vista.neto) > 0 ? COLOR_PREMIO.doble : COLOR_PREMIO.recupera;
        return { etiqueta: `DOBLE ${nombre} ${multi || "×1"}`, color };
    }
    return { etiqueta: "SIN PREMIO", color: COLOR_PREMIO.perdida };
}

function capaResultado(vista) {
    const { etiqueta, color } = etiquetaPremio(vista);
    const neto = Number(vista.neto ?? -Number(vista.apuesta || 0));
    return (
        texto({ x: ANCHO / 2, y: 368, texto: etiqueta, tamano: 36, color }) +
        texto({
            x: ANCHO / 2,
            y: 399,
            texto: `apuesta ${formatoNumero(vista.apuesta)} · ${formatoNeto(neto)}`,
            tamano: 22,
            color: COLORES.TEXTO,
        })
    );
}

function capaGiro(fase) {
    const puntos = ".".repeat((fase % 3) + 1);
    return texto({ x: ANCHO / 2, y: 368, texto: `GIRANDO${puntos}`, tamano: 34, color: COLORES.DORADO });
}

/** Dibuja la escena completa: `estado` es "giro" (con `fase`) o "resultado" (con `carretes` y `tipo`). */
function dibujarEscena(vista = {}) {
    const estado = vista.estado || "resultado";
    const lienzo = lienzoEscena();
    lienzo.agregar(capaBote(estado === "giro" ? (vista.bote ?? null) : (vista.bote ?? 0)), lineaCentral());
    if (estado === "giro") {
        REELES.forEach((r, i) => lienzo.agregar(reelGirando(r, i, vista.fase || 0)));
        lienzo.agregar(capaGiro(vista.fase || 0));
    } else {
        const carretes = Array.isArray(vista.carretes) ? vista.carretes : ["🍒", "🍋", "🍊"];
        REELES.forEach((r, i) => {
            const simbolo = carretes[i] || ORDEN[0];
            lienzo.agregar(reelResultado(r, i, simbolo));
        });
        lienzo.agregar(capaResultado(vista));
    }
    return lienzo.svg();
}

/** Los fotogramas del GIF de "girando" (sin resultado): fase y retardo de cada uno. */
function planDeGiro() {
    return Array.from({ length: FOTOGRAMAS }, (_, indice) => ({
        fase: indice,
        delay: indice === FOTOGRAMAS - 1 ? RETARDO_MS + PAUSA_FINAL_MS : RETARDO_MS,
    }));
}

function capaResumen(vista) {
    const neto = Number(vista.neto || 0);
    const colorNeto = neto > 0 ? COLORES.GANANCIA : neto < 0 ? COLORES.PERDIDA : COLORES.TEXTO;
    const estado = vista.jackpot
        ? "¡JACKPOT! LA SERIE SE DETUVO"
        : vista.parada
          ? "PARADA A PETICIÓN"
          : vista.motivo
            ? "SERIE CORTADA"
            : "SERIE COMPLETA";
    return (
        texto({ x: ANCHO / 2, y: 58, texto: "TIRADA AUTOMÁTICA", tamano: 24, espaciado: 4 }) +
        texto({ x: ANCHO / 2, y: 96, texto: estado, tamano: 22, color: COLORES.DORADO }) +
        texto({ x: ANCHO / 2, y: 196, texto: formatoNeto(neto), tamano: 56, color: colorNeto }) +
        texto({ x: ANCHO / 2, y: 238, texto: `apuesta ${formatoNumero(vista.apuesta)} por tirada`, tamano: 22 }) +
        texto({ x: ANCHO / 2, y: 286, texto: `${vista.hechas} de ${vista.tiradas} tiradas · ${vista.aciertos} con premio`, tamano: 24 }) +
        texto({
            x: ANCHO / 2,
            y: 326,
            texto: `apostado ${formatoNumero(vista.apostado)} · ganado ${formatoNumero(vista.ganado)}`,
            tamano: 24,
        }) +
        texto({ x: ANCHO / 2, y: 366, texto: `mejor ganancia +${formatoNumero(vista.mejor)}`, tamano: 22 })
    );
}

/** Dibuja el resumen de una serie automática (para el mensaje final). */
function dibujarResumenSerie(vista = {}) {
    const lienzo = lienzoEscena();
    lienzo.agregar(capaResumen(vista));
    if (vista.bote != null) {
        lienzo.agregar(texto({ x: ANCHO / 2, y: 402, texto: `Bote: ${formatoNumero(vista.bote)}`, tamano: 20, color: COLORES.DORADO }));
    }
    return lienzo.svg();
}

function tarjetaSimbolo(simbolo, { x, y }) {
    const info = SIMBOLOS[simbolo];
    return (
        rect({ x, y, ancho: 145, alto: 126, radio: 12, fill: COLORES.CARTA }) +
        colocarSimbolo(simbolo, { x: x + 72.5, y: y + 44, escala: 0.5 }) +
        texto({ x: x + 72.5, y: y + 92, texto: info.nombre, tamano: 16, color: "#2b123f" }) +
        texto({ x: x + 72.5, y: y + 116, texto: `×${info.valor}`, tamano: 19, color: "#8a651b" })
    );
}

/** La tabla de símbolos y multiplicadores para la ayuda, dibujada. */
function dibujarAyuda() {
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: `<radialGradient id="fondo" cy=".45" r=".75"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`,
        fondo: "url(#fondo)",
        radio: 18,
        borde: BORDE,
    });
    lienzo.agregar(texto({ x: ANCHO / 2, y: 52, texto: "SÍMBOLOS Y PREMIOS", tamano: 26, espaciado: 3, color: COLORES.DORADO }));
    ORDEN.forEach((simbolo, i) => {
        const fila = Math.floor(i / 4);
        const columna = i % 4;
        lienzo.agregar(tarjetaSimbolo(simbolo, { x: 42 + columna * 157, y: 82 + fila * 138 }));
    });
    lienzo.agregar(
        texto({ x: ANCHO / 2, y: 374, texto: "Triple: valor completo · Doble: valor/3 (mín. ×1)", tamano: 22 }),
        texto({ x: ANCHO / 2, y: 400, texto: "Tres 7: JACKPOT · 10% de cada apuesta al bote", tamano: 22 }),
    );
    return lienzo.svg();
}

/** Colores de los dibujos que tiene que reservar la paleta del GIF (incluidas sus versiones tenues). */
function coloresPaletaSimbolos() {
    return coloresSimbolos({ opacidades: OPACIDADES_SIMBOLO, fondo: COLORES.CARTA });
}

async function renderizarResultado(vista) {
    return renderizarPng(dibujarEscena({ ...vista, estado: "resultado" }));
}

async function renderizarResumen(vista) {
    return renderizarPng(dibujarResumenSerie(vista));
}

async function renderizarAyuda() {
    return renderizarPng(dibujarAyuda());
}

module.exports = {
    ANCHO,
    ALTO,
    FOTOGRAMAS,
    DURACION_GIRO_MS,
    ESPERA_GIRO_MS,
    OPACIDADES_SIMBOLO,
    COLOR_PREMIO,
    coloresPaletaSimbolos,
    dibujarEscena,
    dibujarFondo,
    dibujarResumenSerie,
    dibujarAyuda,
    planDeGiro,
    renderizarResultado,
    renderizarResumen,
    renderizarAyuda,
};
