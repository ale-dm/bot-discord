// Mesa de blackjack dibujada (escena de docs/planificacion/diseno/casino/blackjack.png): crupier arriba, tú
// abajo y, al separar, dos manos con la activa marcada. El lienzo, la fuente, los colores y las cartas son de
// systems/casino/dibujo*. Aquí solo se compone la vista y se colocan las piezas sin que se salgan.
const { handValue } = require("../../systems/blackjack");
const { COLORES, crearLienzo, defsFieltro, renderizarPng, rect, texto } = require("../../systems/casino/dibujo");
const { ANCHO_CARTA, ALTO_CARTA, dibujarCarta } = require("../../systems/casino/dibujoCartas");

const ANCHO = 700;
const ALTO_NORMAL = 420;
const ALTO_SPLIT = 580;
const CENTRO_DEFECTO = "EL BLACKJACK PAGA 3 A 2";
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const MARGEN_LADO = 40;
const ANCHO_DISPONIBLE = ANCHO - MARGEN_LADO * 2;
const ANCHO_MANO_SPLIT = 300;

/** Cómo caben `n` cartas en `disponible` sin salirse: se escala todo (ancho, hueco y alto) por igual. */
function medidasMano(n, disponible = ANCHO_DISPONIBLE) {
    if (!n) return { ancho: ANCHO_CARTA, separacion: 10, alto: ALTO_CARTA };
    const base = n * ANCHO_CARTA + Math.max(0, n - 1) * 10;
    const escala = Math.min(1, disponible / base);
    return { ancho: ANCHO_CARTA * escala, separacion: 10 * escala, alto: ALTO_CARTA * escala };
}

/** Una fila de cartas centrada en `xCentro`, con `bocaAbajo` en el índice indicado (si lo hay). */
function filaCartas(cartas, { xCentro, y, disponible, bocaAbajo = -1, ocultarUltima = false }) {
    if (!cartas?.length) return "";
    const { ancho, separacion } = medidasMano(cartas.length, disponible);
    const total = cartas.length * ancho + (cartas.length - 1) * separacion;
    const inicio = xCentro - total / 2;
    const indiceTapada = ocultarUltima ? cartas.length - 1 : bocaAbajo;
    return cartas
        .map((carta, i) => {
            const x = inicio + i * (ancho + separacion);
            return dibujarCarta({ x, y, ancho, carta, bocaAbajo: i === indiceTapada });
        })
        .join("");
}

/** Etiqueta centrada; si `activa`, un fondo dorado y un triangulito marcan la mano que se está jugando. */
function etiqueta(textoEtiqueta, { x, y, activa = false, color = COLORES.TEXTO, opacidad = 1 }) {
    const tamano = 18;
    if (!activa) {
        return texto({ x, y, texto: textoEtiqueta, tamano, color, opacidad });
    }
    const anchoTexto = textoEtiqueta.length * tamano * 0.56;
    const anchoPildora = anchoTexto + 34;
    const xPildora = x - anchoPildora / 2;
    const yPildora = y - 20;
    const flecha = `<path d="M${xPildora + 12} ${y - 10}l9 5-9 5z" fill="${COLORES.MESA_BORDE}"/>`;
    return (
        rect({ x: xPildora, y: yPildora, ancho: anchoPildora, alto: 28, radio: 14, fill: COLORES.DORADO }) +
        flecha +
        texto({ x: x + 8, y, texto: textoEtiqueta, tamano, color: COLORES.MESA_BORDE })
    );
}

function dibujarCrupier(lienzo, dealer) {
    const cartas = dealer.cartas || [];
    const { alto } = medidasMano(cartas.length, ANCHO_DISPONIBLE);
    const yCartas = 52;
    lienzo.agregar(
        texto({ x: ANCHO / 2, y: 38, texto: `CRUPIER · ${dealer.puntos ?? 0}`, tamano: 18 }),
        filaCartas(cartas, {
            xCentro: ANCHO / 2,
            y: yCartas,
            disponible: ANCHO_DISPONIBLE,
            bocaAbajo: dealer.ocultar ? 1 : -1,
        }),
    );
    return yCartas + alto;
}

function dibujarCentro(lienzo, vista) {
    lienzo.agregar(
        `<path d="M60 182Q350 214 640 182" fill="none" stroke="${COLORES.DORADO}" stroke-width="2" opacity=".35"/>`,
        texto({
            x: ANCHO / 2,
            y: 222,
            texto: String(vista.centro || CENTRO_DEFECTO).toUpperCase(),
            tamano: 15,
            color: vista.colorCentro || COLORES.TEXTO,
            espaciado: 3,
            opacidad: 0.7,
        }),
    );
}

function textoMano(mano, indice, conNumero) {
    const base = conNumero ? `MANO ${indice + 1} · ${mano.puntos}` : `TÚ · ${mano.puntos}`;
    return mano.marca ? `${base} · ${mano.marca}` : base;
}

function dibujarManoNormal(lienzo, mano) {
    const { alto } = medidasMano((mano.cartas || []).length, ANCHO_DISPONIBLE);
    const yCartas = 368 - alto;
    lienzo.agregar(
        filaCartas(mano.cartas || [], {
            xCentro: ANCHO / 2,
            y: yCartas,
            disponible: ANCHO_DISPONIBLE,
            ocultarUltima: Boolean(mano.ocultarUltima),
        }),
        etiqueta(textoMano(mano, 0, false), { x: ANCHO / 2, y: 398 }),
    );
}

const POSICIONES_SPLIT = [
    { x: 175, yEtiqueta: 252, yCartas: 262 },
    { x: 525, yEtiqueta: 418, yCartas: 428 },
];

function dibujarManosSplit(lienzo, manos) {
    manos.slice(0, 2).forEach((mano, i) => {
        const pos = POSICIONES_SPLIT[i];
        lienzo.agregar(
            etiqueta(textoMano(mano, i, true), { x: pos.x, y: pos.yEtiqueta, activa: Boolean(mano.activa) }),
            filaCartas(mano.cartas || [], {
                xCentro: pos.x,
                y: pos.yCartas,
                disponible: ANCHO_MANO_SPLIT,
                ocultarUltima: Boolean(mano.ocultarUltima),
            }),
        );
    });
}

/** Dibuja la mesa completa a partir de la vista normalizada. Devuelve el SVG. */
function dibujarMesa(vista = {}) {
    const manos = Array.isArray(vista.manos) ? vista.manos : [];
    const alto = manos.length > 1 ? ALTO_SPLIT : ALTO_NORMAL;
    const lienzo = crearLienzo({ ancho: ANCHO, alto, defs: defsFieltro(), fondo: "url(#fieltro)", radio: 18, borde: BORDE });
    dibujarCentro(lienzo, vista);
    dibujarCrupier(lienzo, vista.dealer || { cartas: [], puntos: 0 });
    if (manos.length > 1) dibujarManosSplit(lienzo, manos);
    else if (manos.length === 1) dibujarManoNormal(lienzo, manos[0]);
    return lienzo.svg();
}

// ─── Vistas a partir del estado de la partida ─────────────────────────────────
function cartasCrupier(cartas, ocultar) {
    const visibles = ocultar ? cartas.slice(0, 1) : cartas;
    return { cartas, ocultar, puntos: handValue(visibles) };
}

function centroDePartida(resultado, accion) {
    if (accion === "pasarse") return "TE PASASTE";
    if (accion === "rendirse") return "TE RINDES";
    const base = resultado === "gana" ? "¡GANASTE!" : resultado === "empate" ? "EMPATE" : "PIERDES";
    return accion === "doblar" ? `DOBLADA · ${base}` : base;
}

function vistaJugando(state, { valor, ocultarCrupier = true, centro, pista = "" } = {}) {
    if (state.split) return vistaSplitJugando(state, { centro, pista });
    const puntos = valor ?? handValue(state.userHand);
    return {
        dealer: cartasCrupier(state.botHand, ocultarCrupier),
        manos: [{ titulo: "TÚ", cartas: state.userHand, puntos, activa: false, marca: pista }],
        centro: centro || CENTRO_DEFECTO,
    };
}

function vistaSeguro(state) {
    const coste = Math.floor(state.apuesta / 2);
    return vistaJugando(state, { centro: `¿SEGURO? · ${coste} MONEDAS` });
}

function vistaFinal(state, { userVal, botVal, resultado, accion, centro, pista = "" } = {}) {
    return {
        dealer: cartasCrupier(state.botHand, false),
        manos: [{ titulo: "TÚ", cartas: state.userHand, puntos: userVal ?? handValue(state.userHand), activa: false, marca: pista }],
        centro: centro || centroDePartida(resultado, accion),
    };
}

function vistaNatural(state, tipo) {
    const centros = {
        empate_blackjack: "EMPATE DE BLACKJACKS",
        blackjack: "¡BLACKJACK NATURAL!",
        derrota_blackjack: "EL CRUPIER TIENE BLACKJACK",
    };
    const marca = tipo === "derrota_blackjack" ? "" : "BLACKJACK";
    return vistaFinal(state, {
        resultado: tipo === "blackjack" ? "gana" : tipo === "empate_blackjack" ? "empate" : "pierde",
        centro: centros[tipo],
        pista: marca,
    });
}

function vistaPasada(state, valor) {
    return vistaFinal(state, { userVal: valor, resultado: "pierde", accion: "pasarse" });
}

function vistaRendirse(state) {
    return vistaFinal(state, { resultado: "pierde", accion: "rendirse" });
}

function resultadoMano(resultado) {
    if (!resultado) return "";
    if (resultado.result === "bust") return "SE PASA";
    return "PLANTADA";
}

function vistaSplitJugando(state, { centro, pista = "" } = {}) {
    const activa = state.currentHand ?? 0;
    const manos = state.hands.map((cartas, i) => {
        const resultado = state.handResults?.[i];
        const ocultarUltima = state.handResults.length === 0 && i === 1 && activa === 0;
        const visibles = ocultarUltima ? cartas.slice(0, -1) : cartas;
        return {
            cartas,
            puntos: handValue(visibles),
            activa: i === activa,
            ocultarUltima,
            marca: i === activa ? pista : resultadoMano(resultado),
        };
    });
    return { dealer: cartasCrupier(state.botHand, true), manos, centro: centro || CENTRO_DEFECTO };
}

function marcaManoFinal(mano) {
    if (mano.resultado === "pasada") return "SE PASA";
    if (mano.resultado === "gana") return mano.blackjack ? "BLACKJACK" : "GANA";
    if (mano.resultado === "empate") return "EMPATE";
    return "PIERDE";
}

function vistaSplitFinal(state, { manos, botVal, centro } = {}) {
    const entradas = manos.map((mano) => ({
        cartas: mano.cartas,
        puntos: mano.valor,
        activa: false,
        marca: marcaManoFinal(mano),
    }));
    return {
        dealer: cartasCrupier(state.botHand, false),
        manos: entradas,
        centro: centro || "SPLIT",
    };
}

async function renderizarMesa(vista) {
    return renderizarPng(dibujarMesa(vista));
}

module.exports = {
    ANCHO,
    ALTO_NORMAL,
    ALTO_SPLIT,
    dibujarMesa,
    vistaJugando,
    vistaSeguro,
    vistaFinal,
    vistaNatural,
    vistaPasada,
    vistaRendirse,
    vistaSplitFinal,
    renderizarMesa,
};
