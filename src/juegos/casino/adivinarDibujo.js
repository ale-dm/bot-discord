// Escena dibujada de adivinar (muestra docs/planificacion/diseno/casino/adivinar.png): barra de las cuatro rondas,
// las cartas descubiertas (con la siguiente boca abajo) y el estado o resultado grande abajo.
const { COLORES, crearLienzo, defsFieltro, rect, renderizarPng, texto } = require("../../systems/casino/dibujo");
const { dibujarCarta } = require("../../systems/casino/dibujoCartas");

const ANCHO = 700;
const ALTO = 420;
const FIELTRO = { centro: "#23609e", borde: "#0a2038" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const PASOS = ["Color", "Mayor/menor", "Dentro/fuera", "Palo ×20"];
const PASO_X = [110, 270, 430, 590];
const NOMBRE_PALO = { "♠": "picas", "♣": "tréboles", "♥": "corazones", "♦": "diamantes" };
const TAMANO_MIN = 22;

const numero = (n) => Number(n || 0).toLocaleString("es");
const textoCarta = (carta) => `${carta?.valor ?? "?"} de ${NOMBRE_PALO[carta?.palo] || "palo"}`;
const aciertosTexto = (n) => `${n} acierto${Number(n) === 1 ? "" : "s"}`;
const cartaDibujo = (carta) => ({ suit: carta.palo, display: `${carta.valor}${carta.palo}` });
const tamanoJusto = (contenido, max = 34, ancho = 620) =>
    Math.max(TAMANO_MIN, Math.min(max, Math.floor(ancho / (Math.max(1, String(contenido).length) * 0.56))));

/** Un paso de la barra: hecho (verde), actual (dorado), fallo (rojo) o pendiente (solo contorno). */
function estadoPaso(vista, i) {
    const ronda = Number(vista.ronda || 1);
    if (vista.estado === "ganado") return "hecho";
    if (vista.estado === "perdido") {
        if (i + 1 < ronda) return "hecho";
        return i + 1 === ronda ? "fallo" : "pendiente";
    }
    if (i + 1 < ronda) return "hecho";
    return i + 1 === ronda ? "actual" : "pendiente";
}

function circuloPaso(indice, estado) {
    const x = PASO_X[indice];
    const colores = {
        hecho: { fill: "#2fb45a", stroke: COLORES.TEXTO, color: COLORES.TEXTO },
        actual: { fill: COLORES.DORADO, stroke: COLORES.TEXTO, color: COLORES.NEGRO },
        fallo: { fill: COLORES.ROJO, stroke: COLORES.TEXTO, color: COLORES.CARTA },
        pendiente: { fill: "none", stroke: COLORES.TEXTO, color: COLORES.TEXTO },
    }[estado];
    return (
        `<circle cx="${x}" cy="42" r="16" fill="${colores.fill}" stroke="${colores.stroke}" stroke-width="2"/>` +
        texto({ x, y: 50, texto: String(indice + 1), tamano: 22, color: colores.color }) +
        texto({ x, y: 84, texto: PASOS[indice], tamano: 22 })
    );
}

function barraPasos(vista) {
    return PASOS.map((_, i) => circuloPaso(i, estadoPaso(vista, i))).join("");
}

function filaCartas(vista) {
    const cartas = Array.isArray(vista.cartas) ? vista.cartas.slice(0, 4) : [];
    if (!cartas.length) return "";
    const ancho = 100;
    const separacion = 14;
    const total = cartas.length * ancho + (cartas.length - 1) * separacion;
    const inicio = (ANCHO - total) / 2;
    const reveladas = Math.max(0, Math.min(cartas.length, vista.reveladas ?? cartas.length));
    return cartas
        .map((carta, i) =>
            dibujarCarta({
                x: inicio + i * (ancho + separacion),
                y: 106,
                ancho,
                carta: i < reveladas ? cartaDibujo(carta) : null,
                bocaAbajo: i >= reveladas,
            }),
        )
        .join("");
}

function pastilla(contenido, estilo) {
    const mayusculas = String(contenido).toUpperCase();
    const tamano = 36;
    const ancho = Math.min(620, mayusculas.length * tamano * 0.58 + 48);
    return (
        rect({
            x: (ANCHO - ancho) / 2,
            y: 264,
            ancho,
            alto: 52,
            radio: 26,
            fill: estilo.fondo,
        }) + texto({ x: ANCHO / 2, y: 303, texto: mayusculas, tamano, color: estilo.color, espaciado: 1 })
    );
}

function textosFinal(vista) {
    const ultima = vista.cartas?.[Math.max(0, (vista.cartas?.length || 1) - 1)];
    if (vista.estado === "ganado") {
        return {
            pill: pastilla("¡Victoria!", { fondo: COLORES.DORADO, color: "#093522" }),
            lineas: [`Carta final: ${textoCarta(ultima)}`, `Premio: ${numero(vista.premio)} monedas`],
        };
    }
    if (vista.estado === "retirado") {
        return {
            pill: pastilla("Retirado", { fondo: "#2fb45a", color: "#062e1c" }),
            lineas: [`Tras ${aciertosTexto(vista.aciertos)}`, `Ganancia: ${numero(vista.ganancia)} monedas`],
        };
    }
    return {
        pill: pastilla("Pierdes", { fondo: COLORES.ROJO, color: COLORES.CARTA }),
        lineas: [`La carta era ${textoCarta(ultima)}`, `Pierdes ${numero(vista.apuesta)} monedas`],
    };
}

function textosJugando(vista) {
    const ronda = Number(vista.ronda || 1);
    const [c1, c2] = vista.cartas || [];
    const lineas = {
        1: ["Rojo: corazones y diamantes", "Negro: picas y tréboles"],
        2: [`Llevas ${aciertosTexto(vista.aciertos ?? 1)}`, "La siguiente carta está tapada"],
        3: [`Llevas ${aciertosTexto(vista.aciertos ?? 2)} · puedes retirarte`, "Entre las dos, ambas incluidas"],
        4: [`Llevas ${aciertosTexto(vista.aciertos ?? 3)} · puedes retirarte`, "Espadas · Tréboles · Corazones · Diamantes"],
    }[ronda] || ["", ""];
    const preguntas = {
        1: "¿Rojo o negro?",
        2: `¿Mayor o menor de ${c1?.valor ?? "?"}?`,
        3: `¿Dentro o fuera de ${c1?.valor ?? "?"} a ${c2?.valor ?? "?"}?`,
        4: "¿De qué palo será?",
    };
    return { titulo: preguntas[ronda] || "", lineas };
}

function capaTexto(vista) {
    if (vista.estado === "jugando") {
        const { titulo, lineas } = textosJugando(vista);
        return (
            texto({ x: ANCHO / 2, y: 316, texto: titulo, tamano: tamanoJusto(titulo, 34) }) +
            texto({ x: ANCHO / 2, y: 352, texto: lineas[0], tamano: tamanoJusto(lineas[0], 24) }) +
            texto({ x: ANCHO / 2, y: 386, texto: lineas[1], tamano: tamanoJusto(lineas[1], 22) })
        );
    }
    const { pill, lineas } = textosFinal(vista);
    return (
        pill +
        texto({ x: ANCHO / 2, y: 348, texto: lineas[0], tamano: tamanoJusto(lineas[0], 26) }) +
        texto({ x: ANCHO / 2, y: 382, texto: lineas[1], tamano: tamanoJusto(lineas[1], 24) })
    );
}

/** Dibuja la escena completa a partir de la vista normalizada. */
function dibujarEscena(vista = {}) {
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFieltro("fieltro", FIELTRO),
        fondo: "url(#fieltro)",
        radio: 18,
        borde: BORDE,
    });
    lienzo.agregar(barraPasos(vista), filaCartas(vista), capaTexto({ estado: "jugando", ...vista }));
    return lienzo.svg();
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = {
    ANCHO,
    ALTO,
    PASOS,
    dibujarEscena,
    renderizarEscena,
    textoCarta,
};
