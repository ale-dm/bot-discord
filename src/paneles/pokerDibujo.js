// Escena dibujada de la mesa de póker (#1019): el tapete con las cartas comunitarias, el bote, los asientos con su
// nombre y fichas, de quién es el turno y quién gana, y la vista privada de las dos cartas de un jugador. Sigue la
// muestra docs/planificacion/diseno/casino/poker.svg y reutiliza las cartas de systems/casino/dibujoCartas.
const { COLORES, crearLienzo, defsFieltro, formatoNumero, rect, renderizarPng, texto } = require("../systems/casino/dibujo");
const { ALTO_CARTA, ANCHO_CARTA, dibujarCarta } = require("../systems/casino/dibujoCartas");

const ANCHO = 700;
const ALTO = 420;
const ALTO_PRIVADA = 300;
const FONDO = { centro: "#17804f", borde: "#082d1d" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const MESA = { cx: 350, cy: 210, rx: 270, ry: 140 };
const PILL = { ancho: 190, alto: 64, radio: 32 };
const CARTA_MESA = { ancho: 62, alto: (62 * ALTO_CARTA) / ANCHO_CARTA, paso: 70, inicio: 179, y: 150 };
const CARTA_MANO = { ancho: 30, alto: (30 * ALTO_CARTA) / ANCHO_CARTA, paso: 22 };
const CARTA_PRIVADA = { ancho: 120, alto: (120 * ALTO_CARTA) / ANCHO_CARTA, y: 88, paso: 16 };
const COLOR_PILL = "#111111";
const COLOR_TURNO = "#7dffa8";
const COLOR_GANADOR = "#7dffa8";
const COLOR_RETIRADO = "#6b7280";
const COLOR_ALLIN = "#ff8a8a";

/** Recorta un texto para que quepa en `ancho` píxeles con el tamaño de fuente dado. */
function recortar(valor, ancho, tamano) {
    const s = String(valor ?? "");
    const maximos = Math.max(1, Math.floor(ancho / (tamano * 0.58)));
    return s.length > maximos ? `${s.slice(0, maximos - 1)}…` : s;
}

/** Posiciones de los asientos según cuántos haya: hasta 4 en dos columnas, 5 o 6 en tres. */
function posicionesAsientos(n) {
    const top = 24;
    const fondo = 332;
    if (n <= 0) return [];
    if (n === 1) return [{ x: 255, y: top }];
    if (n === 2)
        return [
            { x: 255, y: top },
            { x: 255, y: fondo },
        ];
    if (n === 3)
        return [
            { x: 140, y: top },
            { x: 370, y: top },
            { x: 255, y: fondo },
        ];
    if (n === 4)
        return [
            { x: 80, y: top },
            { x: 430, y: top },
            { x: 80, y: fondo },
            { x: 430, y: fondo },
        ];
    if (n === 5)
        return [
            { x: 40, y: top },
            { x: 255, y: top },
            { x: 470, y: top },
            { x: 147, y: fondo },
            { x: 362, y: fondo },
        ];
    return [
        { x: 40, y: top },
        { x: 255, y: top },
        { x: 470, y: top },
        { x: 40, y: fondo },
        { x: 255, y: fondo },
        { x: 470, y: fondo },
    ];
}

/** Dos cartas boca abajo asomando por debajo (arriba) o por encima (abajo) de la píldora del asiento. */
function cartasTapadas(pos) {
    const centroX = pos.x + PILL.ancho / 2;
    const arriba = pos.y < ALTO / 2;
    const y = arriba ? pos.y + 48 : pos.y - 30;
    const x1 = centroX - (CARTA_MANO.paso + CARTA_MANO.ancho) / 2;
    const x2 = x1 + CARTA_MANO.paso;
    return (
        dibujarCarta({ x: x1, y, ancho: CARTA_MANO.ancho, bocaAbajo: true }) +
        dibujarCarta({ x: x2, y, ancho: CARTA_MANO.ancho, bocaAbajo: true })
    );
}

/** La mesa del centro: las cinco plazas de las cartas comunitarias y el bote. */
function cartasComunitarias(cartas) {
    const lista = Array.isArray(cartas) ? cartas.slice(0, 5) : [];
    let piezas = "";
    for (let i = 0; i < 5; i++) {
        const x = CARTA_MESA.inicio + i * CARTA_MESA.paso;
        piezas += lista[i]
            ? dibujarCarta({ x, y: CARTA_MESA.y, ancho: CARTA_MESA.ancho, carta: lista[i] })
            : `<rect x="${x}" y="${CARTA_MESA.y}" width="${CARTA_MESA.ancho}" height="${CARTA_MESA.alto.toFixed(2)}" rx="7" fill="none" stroke="${COLORES.TEXTO}" stroke-width="2" stroke-dasharray="6 6" opacity="0.5"/>`;
    }
    return piezas;
}

/** Una píldora de asiento: nombre, fichas y el borde que dice su estado (turno, ganador, retirado o all-in). */
function dibujarAsiento(asiento, pos) {
    const turno = Boolean(asiento.turno);
    const ganador = Boolean(asiento.ganador);
    const borde = turno
        ? COLOR_TURNO
        : ganador
          ? COLOR_GANADOR
          : asiento.retirado
            ? COLOR_RETIRADO
            : asiento.allIn
              ? COLOR_ALLIN
              : COLORES.DORADO;
    const grosor = turno ? 5 : ganador ? 6 : 2;
    const relleno = asiento.retirado ? "#1c1f24" : COLOR_PILL;
    const colorNombre = asiento.retirado ? "#9ca3af" : COLORES.TEXTO;
    const colorFichas = asiento.retirado ? "#9ca3af" : COLORES.DORADO;
    const centroX = pos.x + PILL.ancho / 2;
    const nombre = recortar(asiento.nombre, PILL.ancho - 20, 22);
    const fichas = `${formatoNumero(asiento.fichas)}${asiento.fuera ? " · fuera" : ""}`;
    return (
        rect({ x: pos.x, y: pos.y, ancho: PILL.ancho, alto: PILL.alto, radio: PILL.radio, fill: relleno, stroke: borde, grosor }) +
        texto({ x: centroX, y: pos.y + 27, texto: nombre, tamano: 22, color: colorNombre }) +
        texto({
            x: centroX,
            y: pos.y + 53,
            texto: recortar(fichas, PILL.ancho - 20, 22),
            tamano: 22,
            color: colorFichas,
        })
    );
}

/** La línea del centro de abajo: de quién es el turno, esperando, ganador o mesa cerrada. */
function lineaEstado(vista, asientos) {
    const ciegas = vista.ciegas || { sb: 50, bb: 100 };
    if (vista.fase === "mano") {
        const turno = asientos.find((a) => a.turno);
        return { texto: recortar(`TURNO · ${turno?.nombre ?? "—"} · ciegas ${ciegas.sb}/${ciegas.bb}`, 660, 22), color: COLORES.TEXTO };
    }
    if (vista.fase === "final") {
        const ganan = asientos.filter((a) => a.ganador).map((a) => a.nombre);
        return { texto: recortar(`GANA ${ganan.length ? ganan.join(" y ") : "—"}`, 660, 22), color: COLOR_TURNO };
    }
    if (vista.fase === "cerrada") return { texto: "MESA CERRADA", color: "#9ca3af" };
    return { texto: `ESPERANDO JUGADORES · ciegas ${ciegas.sb}/${ciegas.bb}`, color: COLORES.DORADO };
}

/** Dibuja la escena pública de la mesa: nunca entran las cartas privadas de los jugadores. */
function dibujarMesa(vista = {}) {
    const asientos = (Array.isArray(vista.asientos) ? vista.asientos : []).slice(0, 6);
    const posiciones = posicionesAsientos(asientos.length);
    const conCartas = vista.fase === "mano" || vista.fase === "final";
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFieltro("fieltro", FONDO),
        fondo: "url(#fieltro)",
        radio: 18,
        borde: BORDE,
    });
    const estado = lineaEstado(vista, asientos);
    lienzo.agregar(
        `<ellipse cx="${MESA.cx}" cy="${MESA.cy}" rx="${MESA.rx}" ry="${MESA.ry}" fill="none" stroke="#5a3416" stroke-width="18"/>`,
        cartasComunitarias(vista.cartas),
        texto({ x: 350, y: 136, texto: `BOTE ${formatoNumero(vista.bote)}`, tamano: 26, color: COLORES.DORADO }),
        conCartas ? asientos.map((a, i) => (a.enMano ? cartasTapadas(posiciones[i]) : "")).join("") : "",
        asientos.map((a, i) => dibujarAsiento(a, posiciones[i])).join(""),
        texto({ x: 350, y: 282, texto: estado.texto, tamano: 22, color: estado.color }),
    );
    return lienzo.svg();
}

/** Dibuja la vista privada de dos cartas boca arriba (solo para su dueño). */
function dibujarPrivada(vista = {}) {
    const cartas = (Array.isArray(vista.cartas) ? vista.cartas : []).slice(0, 2);
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO_PRIVADA,
        defs: defsFieltro("fieltro", FONDO),
        fondo: "url(#fieltro)",
        radio: 18,
        borde: BORDE,
    });
    const total = cartas.length * CARTA_PRIVADA.ancho + Math.max(0, cartas.length - 1) * CARTA_PRIVADA.paso;
    let x = (ANCHO - total) / 2;
    const piezas = cartas
        .map((carta) => {
            const pieza = dibujarCarta({ x, y: CARTA_PRIVADA.y, ancho: CARTA_PRIVADA.ancho, carta });
            x += CARTA_PRIVADA.ancho + CARTA_PRIVADA.paso;
            return pieza;
        })
        .join("");
    const titulo = vista.mesa ? `TUS CARTAS · MESA #${vista.mesa}` : "TUS CARTAS";
    lienzo.agregar(
        texto({ x: 350, y: 52, texto: titulo, tamano: 28, color: COLORES.DORADO }),
        piezas || texto({ x: 350, y: 150, texto: "Sin cartas", tamano: 24, color: COLORES.TEXTO }),
        texto({ x: 350, y: 282, texto: "Solo tú ves esta mano", tamano: 22, color: COLORES.TEXTO }),
    );
    return lienzo.svg();
}

async function renderizarMesa(vista) {
    return renderizarPng(dibujarMesa(vista));
}

async function renderizarPrivada(vista) {
    return renderizarPng(dibujarPrivada(vista));
}

module.exports = { ANCHO, ALTO, ALTO_PRIVADA, dibujarMesa, dibujarPrivada, renderizarMesa, renderizarPrivada };
