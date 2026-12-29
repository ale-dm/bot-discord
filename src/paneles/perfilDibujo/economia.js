// Gráfico del reparto del patrimonio de 💰 Economía (#1075), como
// docs/planificacion/diseno/perfil/perfil-economia-logros.html: donut con banco, efectivo, negocios y cripto,
// el total en el centro y el nombre de la persona dentro de la imagen.
const { rect, texto } = require("../../systems/casino/dibujo");
const { fmtNumero } = require("../../core/formato");
const { APAGADO, DORADO, TEXTO, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 320;
const CENTRO = { x: 160, y: 190, radio: 85, grosor: 42 };
const SEGMENTOS = [
    { clave: "banco", etiqueta: "Banco", color: "#e3bd68" },
    { clave: "efectivo", etiqueta: "Efectivo", color: "#7dffa8" },
    { clave: "negocios", etiqueta: "Negocios", color: "#6fb7ff" },
    { clave: "cripto", etiqueta: "Cripto", color: "#d48cff" },
];
const FILAS_Y = [103, 155, 207, 259];
const CIRCUNFERENCIA = 2 * Math.PI * CENTRO.radio;
const ANIMACION_MS = 1500;
const easeOut = (p) => 1 - (1 - p) ** 3;

function numero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.floor(n) : 0;
}

function valoresDe(datos = {}) {
    const valores = {};
    for (const segmento of SEGMENTOS) valores[segmento.clave] = numero(datos[segmento.clave]);
    return valores;
}

function totalDe(valores) {
    return SEGMENTOS.reduce((suma, segmento) => suma + valores[segmento.clave], 0);
}

function totalPositivoDe(valores) {
    return SEGMENTOS.reduce((suma, segmento) => suma + Math.max(0, valores[segmento.clave]), 0);
}

function arcos(valores, total) {
    if (!(total > 0)) return "";
    let acumulado = 0;
    const piezas = SEGMENTOS.map((segmento) => {
        const valor = Math.max(0, valores[segmento.clave]);
        if (!(valor > 0)) return "";
        const largo = (valor / total) * CIRCUNFERENCIA;
        const arco =
            `<circle cx="${CENTRO.x}" cy="${CENTRO.y}" r="${CENTRO.radio}" fill="none" stroke="${segmento.color}" ` +
            `stroke-width="${CENTRO.grosor}" stroke-dasharray="${largo.toFixed(2)} ${CIRCUNFERENCIA.toFixed(2)}" ` +
            `stroke-dashoffset="${(-acumulado).toFixed(2)}" transform="rotate(-90 ${CENTRO.x} ${CENTRO.y})"/>`;
        acumulado += largo;
        return arco;
    });
    return piezas.join("");
}

function leyenda(valores) {
    return SEGMENTOS.map((segmento, i) => {
        const y = FILAS_Y[i];
        return (
            rect({ x: 330, y, ancho: 22, alto: 22, radio: 5, fill: segmento.color }) +
            texto({ x: 366, y: y + 19, texto: segmento.etiqueta, tamano: 23, color: TEXTO, peso: 400, ancla: "start" }) +
            texto({
                x: 664,
                y: y + 19,
                texto: fmtNumero(valores[segmento.clave]),
                tamano: 23,
                color: TEXTO,
                ancla: "end",
            })
        );
    }).join("");
}

function tamanoTotal(textoTotal) {
    const largo = Math.max(1, [...textoTotal].length);
    return Math.min(30, Math.max(14, Math.floor(124 / (largo * 0.62))));
}

/** SVG del gráfico del patrimonio; `opciones.soloFondo` deja solo el lienzo y `tiempoMs` anima el anillo y las cifras. */
function dibujarEconomia(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const base = valoresDe(datos);
    const progreso = opciones.tiempoMs === undefined ? 1 : easeOut(Math.max(0, Math.min(1, opciones.tiempoMs / ANIMACION_MS)));
    const valores =
        progreso === 1
            ? base
            : Object.fromEntries(Object.entries(base).map(([clave, valor]) => [clave, Math.floor(valor * progreso) || 0]));
    const total = totalDe(valores);
    const textoTotal = fmtNumero(total);
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 300, max: 26, min: 18, porDefecto: "Sin nombre" });
    const titulo = datos.propio === false ? "SU PATRIMONIO" : "TU PATRIMONIO";
    const pista = `<circle cx="${CENTRO.x}" cy="${CENTRO.y}" r="${CENTRO.radio}" fill="none" stroke="#ffffff1a" stroke-width="${CENTRO.grosor}"/>`;
    lienzo.agregar(
        texto({ x: 36, y: 52, texto: titulo, tamano: 30, color: DORADO, ancla: "start" }),
        texto({ x: 664, y: 52, texto: nombre.texto, tamano: nombre.tamano, color: TEXTO, peso: 400, ancla: "end" }),
        pista,
        arcos(valores, totalPositivoDe(valores)),
        texto({
            x: CENTRO.x,
            y: 186,
            texto: textoTotal,
            tamano: tamanoTotal(textoTotal),
            color: TEXTO,
            ancla: "middle",
        }),
        texto({ x: CENTRO.x, y: 212, texto: "en total", tamano: 23, color: APAGADO, peso: 400 }),
        leyenda(valores),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, CENTRO, SEGMENTOS, ANIMACION_MS, valoresDe, totalDe, totalPositivoDe, dibujarEconomia };
