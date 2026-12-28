// 📊 Récords personales en 👤 Perfil → 📊 Récords (#995), como docs/planificacion/diseno/perfil/imagenes-nuevas.html:
// tres bloques (MEJOR DÍA, MÁS VOZ y MEJOR RACHA) con su valor, su unidad y su fecha; sin fecha si no se sabe y
// con una línea de «desde» si el historial empezó a contarse a medias.
const { texto, formatoNumero } = require("../../systems/casino/dibujo");
const { APAGADO, DORADO, TEXTO, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 320;
const ALTO_PARCIAL = 356;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const BLOQUES = [
    { clave: "xp", x: 36, centro: 136, etiqueta: "MEJOR DÍA" },
    { clave: "voz", x: 250, centro: 350, etiqueta: "MÁS VOZ" },
    { clave: "racha", x: 464, centro: 564, etiqueta: "MEJOR RACHA" },
];

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function etiquetaFecha(dia) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dia || ""));
    if (!m) return "";
    const mes = MESES[Number(m[2]) - 1];
    if (!mes) return "";
    return `${Number(m[3])} ${mes}`;
}

/** Horas en voz con un decimal y coma, como en la maqueta («9,5»). */
function horasTexto(segundos) {
    return (entero(segundos) / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function tamanoValor(valor, maxAncho = 168) {
    const largo = Math.max(1, [...valor].length);
    return Math.max(18, Math.min(60, Math.floor(maxAncho / (largo * 0.56))));
}

function tarjeta(bloque, datos) {
    const xp = datos.xp || {};
    const voz = datos.voz || {};
    const racha = datos.racha || {};
    let valor;
    let unidad;
    let fecha;
    let vacio = false;
    if (bloque.clave === "xp") {
        const n = entero(xp.valor);
        vacio = !(n > 0);
        valor = vacio ? "—" : formatoNumero(n);
        unidad = vacio ? "" : "XP";
        fecha = vacio ? "Sin datos" : etiquetaFecha(xp.dia);
    } else if (bloque.clave === "voz") {
        const s = entero(voz.segundos ?? voz.valor);
        vacio = !(s > 0);
        valor = vacio ? "—" : horasTexto(s);
        unidad = vacio ? "" : "horas";
        fecha = vacio ? "Sin datos" : etiquetaFecha(voz.dia);
    } else {
        const dias = entero(racha.dias ?? racha.valor);
        vacio = !(dias > 0);
        valor = vacio ? "—" : formatoNumero(dias);
        unidad = vacio ? "" : dias === 1 ? "día" : "días";
        fecha = vacio ? "Sin datos" : etiquetaFecha(racha.dia);
    }
    const tamano = tamanoValor(valor);
    const piezas = [
        `<rect x="${bloque.x}" y="80" width="200" height="210" rx="14" fill="#ffffff" fill-opacity=".07" ` +
            `stroke="${DORADO}" stroke-opacity=".5"/>`,
        texto({ x: bloque.centro, y: 118, texto: bloque.etiqueta, tamano: 21, color: APAGADO }),
        texto({ x: bloque.centro, y: 192, texto: valor, tamano, color: vacio ? APAGADO : DORADO }),
    ];
    if (unidad) piezas.push(texto({ x: bloque.centro, y: 226, texto: unidad, tamano: 23, color: TEXTO, peso: 400 }));
    if (fecha) piezas.push(texto({ x: bloque.centro, y: 268, texto: fecha, tamano: 21, color: APAGADO, peso: 400 }));
    return piezas.join("");
}

function notaDesde(datos) {
    const xp = datos.xp || {};
    const voz = datos.voz || {};
    const desdeXp = xp.desde ? etiquetaFecha(xp.desde) : "";
    const desdeVoz = voz.desde ? etiquetaFecha(voz.desde) : "";
    if (!desdeXp && !desdeVoz) return null;
    const quien = datos.propio === false ? "Sus" : "Tus";
    if (desdeXp && desdeVoz && xp.desde === voz.desde) {
        return `${quien} récords cuentan desde el ${desdeXp}`;
    }
    const notas = [];
    if (desdeXp) notas.push(`XP desde el ${desdeXp}`);
    if (desdeVoz) notas.push(`voz desde el ${desdeVoz}`);
    return `${quien} récords: ${notas.join(" · ")}`;
}

/** SVG de los récords; `opciones.soloFondo` deja solo el lienzo. */
function dibujarRecords(datos = {}, opciones = {}) {
    const nota = opciones.soloFondo ? null : notaDesde(datos);
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: nota ? ALTO_PARCIAL : ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 280, max: 24, min: 14, porDefecto: "Sin nombre" });
    const piezas = [
        texto({ x: 36, y: 52, texto: "RÉCORDS", tamano: 30, color: DORADO, ancla: "start" }),
        texto({ x: 664, y: 52, texto: nombre.texto, tamano: nombre.tamano, color: TEXTO, peso: 400, ancla: "end" }),
        ...BLOQUES.map((bloque) => tarjeta(bloque, datos)),
    ];
    if (nota) {
        const ajustada = ajustarTexto(nota, { maxAncho: 628, max: 20, min: 14 });
        piezas.push(texto({ x: 350, y: 332, texto: ajustada.texto, tamano: ajustada.tamano, color: APAGADO, peso: 400 }));
    }
    lienzo.agregar(...piezas);
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, ALTO_PARCIAL, horasTexto, etiquetaFecha, notaDesde, dibujarRecords };
