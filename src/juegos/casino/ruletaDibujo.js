// Escena dibujada de la ruleta (muestra docs/planificacion/diseno/casino/ruleta.png): la rueda europea a la izquierda
// y a la derecha el número que sale, el resultado o el aviso de que gira. El GIF de cada número se genera de antemano
// con scripts/generar-ruleta-gifs.js a partir de estas mismas piezas; aquí no hay nada de Discord.
const { WHEEL, esRojo, infoNum } = require("../../systems/casino/ruletaNumeros");
const { COLORES, crearLienzo, defsFieltro, rect, renderizarPng, texto } = require("../../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 420;
const CENTRO_X = 215;
const CENTRO_Y = 215;
const PASO = 360 / 37;
const RADIO_EXTERNO = 180;
const RADIO_CASILLAS = 165;
const RADIO_TEXTO = 150;
const FIELTRO = { centro: "#17804f", borde: "#082d1d" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };

// Giro fluido: 38 fotogramas, un salto máximo de 25° por fotograma, frenado hasta parar en el número y 3,48 s.
const FOTOGRAMAS = 38;
const PASO_MAXIMO = 25;
const TRAMO_RAPIDO = 0.18;
const FRENADO = 1.35;
const RETARDO_INICIAL_MS = 40;
const RETARDO_EXTRA_MS = 200;
const PAUSA_PARADA_MS = 300;

function retardoFotograma(indice) {
    const t = indice / (FOTOGRAMAS - 1);
    const ms = RETARDO_INICIAL_MS + RETARDO_EXTRA_MS * Math.pow(t, 3);
    return Math.max(20, Math.round(ms / 10) * 10);
}

const DURACION_GIRO_MS = Array.from({ length: FOTOGRAMAS }, (_, i) => retardoFotograma(i)).reduce((a, b) => a + b, 0);
const ESPERA_GIRO_MS = DURACION_GIRO_MS + PAUSA_PARADA_MS;

function normalizar(grados) {
    return ((grados % 360) + 360) % 360;
}

function punto(radio, grados) {
    const rad = (grados * Math.PI) / 180;
    return [radio * Math.cos(rad), radio * Math.sin(rad)];
}

/** Ángulo al que hay que girar la rueda para que quede arriba la casilla de `numero`. */
function anguloFinal(numero) {
    const indice = WHEEL.indexOf(Number(numero));
    return indice < 0 ? 0 : normalizar(-indice * PASO);
}

/** El número que queda bajo el puntero con la rueda girada `angulo` grados. */
function numeroEnPuntero(angulo) {
    const indice = ((Math.round(-angulo / PASO) % 37) + 37) % 37;
    return WHEEL[indice];
}

function colorCasilla(numero) {
    if (numero === 0) return COLORES.VERDE;
    return esRojo(numero) ? COLORES.ROJO : COLORES.NEGRO;
}

function casilla(indice) {
    const numero = WHEEL[indice];
    const centro = -90 + indice * PASO;
    const [x1, y1] = punto(RADIO_CASILLAS, centro - PASO / 2);
    const [x2, y2] = punto(RADIO_CASILLAS, centro + PASO / 2);
    const cuerpo = `<path d="M0 0L${x1.toFixed(2)},${y1.toFixed(2)}A${RADIO_CASILLAS} ${RADIO_CASILLAS} 0 0 1 ${x2.toFixed(
        2,
    )},${y2.toFixed(2)}Z" fill="${colorCasilla(numero)}" stroke="${COLORES.DORADO}" stroke-width=".8"/>`;
    const [tx, ty] = punto(RADIO_TEXTO, centro);
    const numeroSvg = `<text transform="translate(${tx.toFixed(2)} ${ty.toFixed(
        2,
    )}) rotate(${(centro + 90).toFixed(2)})" y="4" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="12" fill="#fff">${numero}</text>`;
    return cuerpo + numeroSvg;
}

function dibujarRueda(angulo) {
    const casillas = WHEEL.map((_, i) => casilla(i)).join("");
    // Solo giran las casillas y sus números: el aro, el cono y el centro son fijos y no cambian entre fotogramas.
    const fijaAtras = `<circle r="${RADIO_EXTERNO}" fill="${COLORES.RUEDA_BORDE}" stroke="${COLORES.DORADO}" stroke-width="4"/>`;
    const girando = `<g transform="rotate(${normalizar(angulo).toFixed(2)})">${casillas}</g>`;
    const fijaDelante = `<circle r="132" fill="none" stroke="${COLORES.DORADO}" stroke-width="3"/><circle r="100" fill="${COLORES.RUEDA_CENTRO}"/><circle r="28" fill="${COLORES.DORADO}"/>`;
    return `<g transform="translate(${CENTRO_X} ${CENTRO_Y})">${fijaAtras}${girando}${fijaDelante}</g>`;
}

function dibujarPuntero() {
    const bola = `<circle cx="${CENTRO_X}" cy="${CENTRO_Y - 119}" r="9" fill="#fff"/>`;
    const flecha = `<path d="M${CENTRO_X - 12} ${CENTRO_Y - 190}H${CENTRO_X + 12}L${CENTRO_X} ${CENTRO_Y - 164}Z" fill="#fff"/>`;
    return bola + flecha;
}

function etiquetaColor(numero) {
    if (numero === 0) return "VERDE · BANCA";
    const info = infoNum(numero);
    return `${info.colorNombre.toUpperCase()} · ${info.par ? "PAR" : "IMPAR"}`;
}

function cajaNumero(numero) {
    return (
        texto({ x: 550, y: 80, texto: "HA SALIDO", tamano: 18 }) +
        rect({
            x: 482,
            y: 98,
            ancho: 136,
            alto: 120,
            radio: 14,
            fill: COLORES.NEGRO,
            stroke: COLORES.DORADO,
            grosor: 3,
        }) +
        texto({ x: 550, y: 184, texto: String(numero), tamano: 76 }) +
        texto({ x: 550, y: 248, texto: etiquetaColor(numero), tamano: 22 })
    );
}

function panelGiro() {
    return (
        texto({ x: 550, y: 80, texto: "RULETA EUROPEA", tamano: 16, color: COLORES.DORADO }) +
        rect({
            x: 482,
            y: 98,
            ancho: 136,
            alto: 120,
            radio: 14,
            fill: COLORES.NEGRO,
            stroke: COLORES.DORADO,
            grosor: 3,
        }) +
        texto({ x: 550, y: 184, texto: "...", tamano: 64 }) +
        texto({ x: 550, y: 248, texto: "GIRANDO", tamano: 24 })
    );
}

function tamanoAjustado(contenido, anchoMax = 236, base = 17) {
    const estimado = Math.floor(anchoMax / (Math.max(1, String(contenido).length) * 0.56));
    return Math.max(11, Math.min(base, estimado));
}

function ultimosCirculos(numeros) {
    const lista = (Array.isArray(numeros) ? numeros : []).slice(0, 6);
    if (!lista.length) return "";
    const separacion = 33;
    const inicio = 550 - ((lista.length - 1) * separacion) / 2;
    return lista
        .map((item, i) => {
            const numero = Number(item?.n ?? item);
            const x = inicio + i * separacion;
            const circulo = `<circle cx="${x.toFixed(1)}" cy="385" r="14" fill="${colorCasilla(numero)}" stroke="${COLORES.DORADO}"/>`;
            return circulo + texto({ x, y: 390, texto: String(numero), tamano: 13 });
        })
        .join("");
}

function panelResultado(vista) {
    const numero = Number(vista.numero);
    const gano = Number(vista.gananciaNet) > 0;
    const neto = gano ? `+${Number(vista.gananciaNet).toLocaleString("es")}` : `-${Number(vista.apuesta || 0).toLocaleString("es")}`;
    const apuesta = Number(vista.apuesta || 0).toLocaleString("es");
    const lineaApuesta = `apostaste ${apuesta} a ${vista.apuestaTexto || ""}`.trim();
    return (
        cajaNumero(numero) +
        texto({ x: 550, y: 320, texto: neto, tamano: 38, color: gano ? COLORES.GANANCIA : COLORES.PERDIDA }) +
        texto({ x: 550, y: 350, texto: lineaApuesta, tamano: tamanoAjustado(lineaApuesta) }) +
        ultimosCirculos(vista.ultimos)
    );
}

function lienzoBase(borde) {
    return crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFieltro("fieltro", FIELTRO),
        fondo: "url(#fieltro)",
        radio: 18,
        borde,
    });
}

/** Solo el tapete de fondo (sin rueda, marco ni textos), para sacar su paleta en el generador de GIF. */
function dibujarFondo() {
    return lienzoBase(null).svg();
}

/** Dibuja la escena completa. `estado`: "giro", "final" (rueda parada en `numero`) o "resultado". */
function dibujarEscena(vista = {}) {
    const estado = vista.estado || "resultado";
    const numero = Number(vista.numero ?? 0);
    const angulo = vista.angulo ?? (estado === "giro" ? 0 : anguloFinal(numero));
    const panel = estado === "giro" ? panelGiro() : estado === "final" ? cajaNumero(numero) : panelResultado({ ...vista, numero });
    const lienzo = lienzoBase(BORDE);
    lienzo.agregar(dibujarRueda(angulo), dibujarPuntero(), panel);
    return lienzo.svg();
}

function pasoFotograma(indice) {
    const t = indice / (FOTOGRAMAS - 1);
    const factor = t < TRAMO_RAPIDO ? 1 : Math.pow(1 - (t - TRAMO_RAPIDO) / (1 - TRAMO_RAPIDO), FRENADO);
    return Math.max(1, PASO_MAXIMO * factor);
}

/** Los fotogramas del GIF de un número: rueda girando en un solo sentido y el último ya parada con su número. */
function planDeGiro(numero) {
    const fin = anguloFinal(Number(numero));
    const pasos = Array.from({ length: FOTOGRAMAS }, (_, i) => pasoFotograma(i));
    let angulo = fin - pasos.reduce((a, b) => a + b, 0);
    return pasos.map((paso, indice) => {
        const actual = angulo;
        angulo += paso;
        const ultimo = indice === FOTOGRAMAS - 1;
        return {
            angulo: normalizar(ultimo ? fin : actual),
            delay: retardoFotograma(indice),
            estado: ultimo ? "final" : "giro",
        };
    });
}

async function renderizarResultado(vista) {
    return renderizarPng(dibujarEscena({ ...vista, estado: "resultado" }));
}

module.exports = {
    ANCHO,
    ALTO,
    FOTOGRAMAS,
    PASO_MAXIMO,
    DURACION_GIRO_MS,
    ESPERA_GIRO_MS,
    anguloFinal,
    numeroEnPuntero,
    planDeGiro,
    dibujarEscena,
    dibujarFondo,
    renderizarResultado,
};
