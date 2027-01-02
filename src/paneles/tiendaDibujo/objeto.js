// Ficha dibujada de un objeto de la tienda (#1319): nombre, rareza y su dibujo según el tipo, sobre la base de la
// tienda. Es independiente de la tienda para que la reutilice también la ficha de subasta (#1323); sin tipo conocido
// o sin rareza usa el dibujo genérico y el color por defecto.
const { texto } = require("../../systems/casino/dibujo");
const { ANCHO, DORADO, TEXTO, APAGADO, crearLienzoTienda, moneda, grupo, rect } = require("./comun");
const { barridoLuz } = require("./barrido");
const { ajustarTexto, limpiarTexto, recortarTexto } = require("../perfilDibujo/texto");

const ALTO = 180;
const ALTO_LOTE = 220;

const normalizar = (valor) =>
    String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

const COLOR_RAREZA = {
    legendario: "#f1c40f",
    epico: "#9b59b6",
    raro: "#3498db",
    comun: "#95a5a6",
};
const COLOR_RAREZA_DEFECTO = "#2980b9";

function iconoArma() {
    return (
        rect({ x: -10, y: -86, ancho: 20, alto: 116, radio: 5, fill: "#c9d1d9", stroke: "#7d8790", grosor: 2 }) +
        `<polygon points="-10,-86 0,-104 10,-86" fill="#eef4fb" stroke="#7d8790" stroke-width="2"/>` +
        rect({ x: -32, y: 28, ancho: 64, alto: 12, radio: 4, fill: DORADO, stroke: "#8a6a1f", grosor: 2 }) +
        rect({ x: -6, y: 40, ancho: 12, alto: 34, radio: 4, fill: "#8a5a3c" }) +
        `<circle cx="0" cy="78" r="7" fill="${DORADO}"/>`
    );
}

function iconoArmadura() {
    return (
        `<path d="M0 -78 Q46 -58 46 -18 Q46 42 0 76 Q-46 42 -46 -18 Q-46 -58 0 -78 Z" fill="#6b7a8f" stroke="${DORADO}" stroke-width="3"/>` +
        `<path d="M0 -50 L0 48" stroke="${DORADO}" stroke-width="4"/>` +
        `<path d="M-26 -22 L26 -22" stroke="${DORADO}" stroke-width="4"/>`
    );
}

function iconoConsumible() {
    return (
        `<path d="M-16 -78 H16 V-46 L36 -8 Q44 12 38 42 Q30 74 0 78 Q-30 74 -38 42 Q-44 12 -36 -8 L-16 -46 Z" fill="#dfe6ef" stroke="#7d8790" stroke-width="3"/>` +
        rect({ x: -20, y: -94, ancho: 40, alto: 16, radio: 5, fill: "#8a5a3c", stroke: DORADO, grosor: 2 }) +
        `<path d="M-30 22 Q0 10 30 22 Q32 54 0 66 Q-32 54 -30 22 Z" fill="#c0392b"/>` +
        `<circle cx="-8" cy="36" r="5" fill="#f4ecd8" opacity=".7"/>`
    );
}

function iconoMoneda() {
    return moneda(-26, 10, 38) + moneda(38, 30, 28) + moneda(10, -26, 20);
}

function iconoRol() {
    return (
        `<path d="M-58 34 L-66 -32 L-28 -4 L0 -58 L28 -4 L66 -32 L58 34 Z" fill="${DORADO}" stroke="#8a6a1f" stroke-width="3"/>` +
        rect({ x: -58, y: 34, ancho: 116, alto: 24, radio: 6, fill: "#c9a13b", stroke: "#8a6a1f", grosor: 3 }) +
        `<circle cx="0" cy="-58" r="8" fill="#c0392b"/>` +
        `<circle cx="-42" cy="-8" r="6" fill="#3498db"/>` +
        `<circle cx="42" cy="-8" r="6" fill="#3498db"/>`
    );
}

function iconoColeccionable() {
    return (
        `<path d="M-58 -58 H52 Q62 -58 62 -48 V62 H-48 Q-58 62 -58 52 Z" fill="#6f442e" stroke="${DORADO}" stroke-width="3"/>` +
        rect({ x: -48, y: -48, ancho: 100, alto: 100, radio: 4, fill: "#f4ecd8" }) +
        `<path d="M-26 -28 H34 M-26 -6 H34 M-26 16 H20" stroke="#b7a9cc" stroke-width="4" stroke-linecap="round"/>` +
        `<path d="M-58 -58 V62" stroke="#8a6a1f" stroke-width="5"/>`
    );
}

function iconoGenerico() {
    return (
        rect({ x: -58, y: -44, ancho: 116, alto: 104, radio: 10, fill: "#8a5a3c", stroke: DORADO, grosor: 3 }) +
        rect({ x: -68, y: -62, ancho: 136, alto: 30, radio: 8, fill: "#a06a48", stroke: DORADO, grosor: 3 }) +
        texto({ x: 0, y: 30, texto: "?", tamano: 50, color: TEXTO, peso: 700 })
    );
}

const ICONOS = {
    arma: iconoArma,
    armadura: iconoArmadura,
    consumible: iconoConsumible,
    moneda: iconoMoneda,
    rol: iconoRol,
    coleccionable: iconoColeccionable,
};

function textoTitulo(nombre, maxAncho = 410) {
    const crudo = limpiarTexto(String(nombre ?? "").toUpperCase());
    return ajustarTexto(crudo, { maxAncho, max: 30, min: 18, porDefecto: "OBJETO" });
}

function piezaIcono(tipo) {
    const clave = normalizar(tipo);
    const icono = ICONOS[clave] || iconoGenerico;
    return icono();
}

function piezaRareza(rareza, y = 94) {
    const clave = normalizar(rareza);
    const color = COLOR_RAREZA[clave] || COLOR_RAREZA_DEFECTO;
    const etiqueta = recortarTexto(limpiarTexto(String(rareza ?? "").toUpperCase()) || "OBJETO", 180, 14);
    const ancho = Math.max(70, Math.min(220, etiqueta.length * 9 + 28));
    return {
        piezas:
            rect({ x: 36, y, ancho, alto: 28, radio: 8, fill: "#241338", stroke: color, grosor: 2, opacidad: 0.95 }) +
            texto({ x: 36 + ancho / 2, y: y + 20, texto: etiqueta, tamano: 14, color, peso: 700 }),
        color,
    };
}

/**
 * SVG de la ficha dibujada de un objeto; recibe su tipo, rareza y nombre (sin depender de la tienda). Con `lote`
 * (p. ej. «LOTE #14» de una subasta) la ficha es más alta, lleva el número arriba y quita el pie de tienda. Con
 * `opciones.tiempoMs` (0..1500) lleva encima el barrido de luz.
 */
function dibujarObjeto(datos = {}, rarezaSuelta, nombreSuelto, opciones = {}) {
    const fuente = typeof datos === "string" ? { tipo: datos, rareza: rarezaSuelta, nombre: nombreSuelto } : datos || {};
    const { tipo, rareza, nombre } = fuente;
    const lote = fuente.lote ? recortarTexto(limpiarTexto(String(fuente.lote).toUpperCase()), 280, 24) : "";
    const alto = lote ? ALTO_LOTE : ALTO;
    if (opciones.soloFondo) return crearLienzoTienda({ ancho: ANCHO, alto }).svg();
    const barrido = barridoLuz({ ancho: ANCHO, alto, tiempoMs: opciones.tiempoMs });
    const lienzo = crearLienzoTienda({ ancho: ANCHO, alto, defs: barrido.defs });
    const titulo = textoTitulo(nombre, lote ? 380 : 410);
    const { piezas: piezasRareza, color } = piezaRareza(rareza, lote ? 122 : 94);
    const centroY = alto / 2 + 6;
    lienzo.agregar(
        lote ? texto({ x: 36, y: 52, texto: lote, tamano: 22, color: DORADO, peso: 700, ancla: "start" }) : "",
        texto({ x: 36, y: lote ? 102 : 72, texto: titulo.texto, tamano: titulo.tamano, color: TEXTO, peso: 700, ancla: "start" }),
        piezasRareza,
        `<circle cx="560" cy="${centroY}" r="66" fill="${color}" opacity=".16"/>`,
        grupo(560, centroY, 0.72, piezaIcono(tipo)),
        moneda(650, lote ? alto - 44 : centroY + 44, 15),
        lote ? "" : texto({ x: 36, y: 156, texto: "OBJETO DE LA TIENDA", tamano: 13, color: APAGADO, peso: 400, ancla: "start" }),
        barrido.svg,
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, ALTO_LOTE, dibujarObjeto };
