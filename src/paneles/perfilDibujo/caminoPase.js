// Camino del pase de batalla (#1074/#1070), como docs/planificacion/diseno/perfil/animaciones.html:
// diez niveles en dos filas; el tramo recorrido se va pintando y el nivel actual lleva el aro blanco.
// Cada nivel puede ser cobrado (dorado), alcanzado sin cobrar (borde dorado grueso) o por alcanzar.
const { texto } = require("../../systems/casino/dibujo");
const { APAGADO, DORADO, TEXTO, crearLienzoPerfil, progresoEntre } = require("./comun");
const { ajustarTexto, limpiarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 320;
const NODOS = [
    { x: 80, y: 130 },
    { x: 215, y: 130 },
    { x: 350, y: 130 },
    { x: 485, y: 130 },
    { x: 620, y: 130 },
    { x: 620, y: 235 },
    { x: 485, y: 235 },
    { x: 350, y: 235 },
    { x: 215, y: 235 },
    { x: 80, y: 235 },
];

function punto(valor) {
    if (Array.isArray(valor)) return String(limpiarTexto(valor[0] ?? ""));
    if (valor && typeof valor === "object") return limpiarTexto(valor.etiqueta ?? valor.texto ?? "");
    return limpiarTexto(valor ?? "");
}

function nivelesDe(datos) {
    const lista = Array.isArray(datos.niveles) ? datos.niveles : [];
    return NODOS.map((_, i) => {
        const valor = lista[i];
        const objeto = valor && typeof valor === "object" && !Array.isArray(valor);
        return { etiqueta: punto(valor), estado: objeto ? valor.estado || null : null };
    });
}

function caminoHasta(actual) {
    const puntos = NODOS.slice(0, Math.max(1, Math.min(NODOS.length, actual)));
    if (puntos.length === 1) return { d: "", largo: 0 };
    let d = `M${puntos[0].x} ${puntos[0].y}`;
    let largo = 0;
    for (let i = 1; i < puntos.length; i++) {
        const a = puntos[i - 1];
        const b = puntos[i];
        if (a.x === b.x) d += `V${b.y}`;
        else d += `H${b.x}`;
        largo += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    }
    return { d, largo };
}

function estiloNodo(numero, actual, estado) {
    if (numero === actual) return { fill: "#2a1545", stroke: "#fff", grosor: 5, colorNumero: TEXTO, radio: 34 };
    if (estado === "cobrado" || (!estado && numero < actual))
        return { fill: DORADO, stroke: DORADO, grosor: 2, colorNumero: "#160a26", radio: 28 };
    if (estado === "alcanzado") return { fill: "#2a1545", stroke: DORADO, grosor: 5, colorNumero: TEXTO, radio: 28 };
    return { fill: "#2a1545", stroke: DORADO, grosor: 2, colorNumero: TEXTO, radio: 28 };
}

function nodo(i, actual, inicio, item) {
    const p = NODOS[i];
    const numero = inicio + i;
    const estilo = estiloNodo(numero, actual, item.estado);
    const visible = item.etiqueta ? ajustarTexto(item.etiqueta, { maxAncho: 160, max: 22, min: 22, factor: 0.52 }).texto : "";
    const etiquetaSvg = visible ? texto({ x: p.x, y: p.y + 55, texto: visible, tamano: 22, color: APAGADO, peso: 400 }) : "";
    return (
        `<circle cx="${p.x}" cy="${p.y}" r="${estilo.radio}" fill="${estilo.fill}" stroke="${estilo.stroke}" ` +
        `stroke-width="${estilo.grosor}"/>` +
        texto({ x: p.x, y: p.y + 9, texto: String(numero), tamano: 26, color: estilo.colorNumero }) +
        etiquetaSvg
    );
}

function dibujarCaminoPase(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const u = opciones.tiempoMs === undefined ? 1 : Math.max(0, Math.min(1, opciones.tiempoMs / 5000));
    const inicio = Math.max(1, Math.floor(Number(datos.inicio) || 1));
    const actual = Math.max(1, Math.min(inicio + NODOS.length - 1, Math.floor(Number(datos.actual) || inicio)));
    const actualEnBloque = Math.max(1, Math.min(NODOS.length, actual - inicio + 1));
    const titulo = ajustarTexto(datos.titulo, { maxAncho: 350, max: 30, min: 22, porDefecto: "TEMPORADA" });
    const restante = ajustarTexto(datos.restante, { maxAncho: 280, max: 23, min: 22 });
    const camino = caminoHasta(actualEnBloque);
    const avance = camino.largo > 0 ? camino.largo * progresoEntre(u, 0.06, 0.42) : 0;
    const activo =
        camino.largo > 0 && avance > 0
            ? `<path d="${camino.d}" stroke="${DORADO}" stroke-width="12" fill="none" ` +
              `stroke-dasharray="${camino.largo}" stroke-dashoffset="${(camino.largo - avance).toFixed(2)}"/>`
            : "";
    const etiquetas = nivelesDe(datos);
    lienzo.agregar(
        texto({ x: 36, y: 52, texto: titulo.texto, tamano: titulo.tamano, color: DORADO, ancla: "start" }),
        restante.texto ? texto({ x: 664, y: 52, texto: restante.texto, tamano: 22, color: APAGADO, peso: 400, ancla: "end" }) : "",
        `<path d="M80 130H620V235H80" stroke="#ffffff33" stroke-width="12" fill="none"/>`,
        activo,
        NODOS.map((_, i) => nodo(i, actual, inicio, etiquetas[i])).join(""),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, NODOS, dibujarCaminoPase };
