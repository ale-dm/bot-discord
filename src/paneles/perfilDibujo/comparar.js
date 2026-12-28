// ⚖️ Comparar dos perfiles lado a lado (#1077), como docs/planificacion/diseno/perfil/imagenes-nuevas.html:
// las dos personas enfrentadas con su avatar y su nombre (VS en medio) y cinco filas de barras comparadas:
// nivel, XP del mes, logros, racha y horas en voz. La cifra mayor va en dorado y la otra en lila apagado.
const { fmtNumero } = require("../../core/formato");
const { rect, texto } = require("../../systems/casino/dibujo");
const { APAGADO, AVATAR, DORADO, TEXTO, avatar, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 545;
const FILAS = [
    { clave: "nivel", etiqueta: "Nivel", y: 225 },
    { clave: "xpMes", etiqueta: "XP del mes", y: 287 },
    { clave: "logros", etiqueta: "Logros", y: 349 },
    { clave: "racha", etiqueta: "Racha", y: 411 },
    { clave: "voz", etiqueta: "Horas en voz", y: 473 },
];
const MUTED = "#7a6a94";
const BARRA_MAX = 260;

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function horasTexto(segundos) {
    return (entero(segundos) / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function personaDe(datos, clave) {
    const p = datos[clave] || {};
    return {
        nombre: String(p.nombre ?? "Sin nombre"),
        avatarUrl: p.avatarUrl || null,
        avatar: p.avatar || null,
        nivel: entero(p.nivel),
        xpMes: entero(p.xpMes),
        logros: entero(p.logros),
        racha: entero(p.racha),
        voz: entero(p.voz),
    };
}

function formatoValor(clave, valor) {
    if (clave === "voz") return horasTexto(valor);
    if (clave === "nivel" || clave === "racha") return String(valor);
    return fmtNumero(valor);
}

function filaComparada(fila, a, b) {
    const va = a[fila.clave];
    const vb = b[fila.clave];
    const maximo = Math.max(va, vb, 1);
    const altoA = va > 0 ? (BARRA_MAX * va) / maximo : 0;
    const altoB = vb > 0 ? (BARRA_MAX * vb) / maximo : 0;
    const yBarra = fila.y + 10;
    const colorA = va >= vb ? DORADO : MUTED;
    const colorB = vb >= va ? DORADO : MUTED;
    const izq =
        (altoA > 0 ? rect({ x: 340 - altoA, y: yBarra, ancho: altoA, alto: 20, radio: 5, fill: colorA }) : "") +
        (altoB > 0 ? rect({ x: 360, y: yBarra, ancho: altoB, alto: 20, radio: 5, fill: colorB }) : "");
    const valorA = ajustarTexto(formatoValor(fila.clave, va), { maxAncho: 118, max: 24, min: 14, porDefecto: "0" });
    const valorB = ajustarTexto(formatoValor(fila.clave, vb), { maxAncho: 118, max: 24, min: 14, porDefecto: "0" });
    return (
        izq +
        texto({ x: 350, y: fila.y, texto: fila.etiqueta, tamano: 21, color: APAGADO, peso: 400 }) +
        texto({ x: 36, y: fila.y, texto: valorA.texto, tamano: valorA.tamano, color: va >= vb ? DORADO : TEXTO, ancla: "start" }) +
        texto({ x: 664, y: fila.y, texto: valorB.texto, tamano: valorB.tamano, color: vb >= va ? DORADO : TEXTO, ancla: "end" })
    );
}

function encabezado(a, b) {
    return (
        avatar({
            cx: 150,
            cy: 90,
            radio: 52,
            grosor: 4,
            color: AVATAR,
            anillo: DORADO,
            nombre: a.nombre,
            imagen: a.avatar,
            id: "compararA",
        }) +
        avatar({
            cx: 550,
            cy: 90,
            radio: 52,
            grosor: 4,
            color: AVATAR,
            anillo: DORADO,
            nombre: b.nombre,
            imagen: b.avatar,
            id: "compararB",
        }) +
        texto({ x: 350, y: 108, texto: "VS", tamano: 52, color: DORADO }) +
        texto({
            x: 150,
            y: 176,
            texto: ajustarTexto(a.nombre, { maxAncho: 270, max: 26, min: 16, porDefecto: "Sin nombre" }).texto,
            tamano: 26,
            color: TEXTO,
            ancla: "middle",
        }) +
        texto({
            x: 550,
            y: 176,
            texto: ajustarTexto(b.nombre, { maxAncho: 270, max: 26, min: 16, porDefecto: "Sin nombre" }).texto,
            tamano: 26,
            color: TEXTO,
            ancla: "middle",
        })
    );
}

/** SVG comparativo; `opciones.soloFondo` deja solo el lienzo. */
function dibujarComparar(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const a = personaDe(datos, "a");
    const b = personaDe(datos, "b");
    lienzo.agregar(encabezado(a, b), FILAS.map((fila) => filaComparada(fila, a, b)).join(""));
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, FILAS, MUTED, horasTexto, formatoValor, dibujarComparar };
