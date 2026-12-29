// Texto para las imágenes de /perfil: la fuente Outfit no tiene emojis ni escrituras de otros alfabetos,
// así que se quitan antes de dibujar y lo que no cabe se recorta con puntos suspensivos.

// Rangos de puntos de código que sí tiene Outfit-Regular.ttf (sacados con fc-query del propio fichero).
const RANGOS_FUENTE = [
    [0x20, 0x7e],
    [0xa0, 0x107],
    [0x10a, 0x113],
    [0x116, 0x11b],
    [0x11e, 0x123],
    [0x126, 0x127],
    [0x12a, 0x12b],
    [0x12e, 0x133],
    [0x136, 0x137],
    [0x139, 0x13e],
    [0x141, 0x148],
    [0x14a, 0x14d],
    [0x150, 0x15b],
    [0x15e, 0x161],
    [0x164, 0x165],
    [0x16a, 0x17e],
    [0x1cd, 0x1ce],
    [0x218, 0x21b],
    [0x237, 0x237],
    [0x2bc, 0x2bc],
    [0x2c6, 0x2c7],
    [0x2d8, 0x2dd],
    [0x300, 0x304],
    [0x306, 0x308],
    [0x30a, 0x30c],
    [0x312, 0x312],
    [0x326, 0x328],
    [0x1e80, 0x1e85],
    [0x1e9e, 0x1e9e],
    [0x1ef2, 0x1ef3],
    [0x2013, 0x2014],
    [0x2018, 0x201a],
    [0x201c, 0x201e],
    [0x2022, 0x2022],
    [0x2026, 0x2026],
    [0x2039, 0x203a],
    [0x2044, 0x2044],
    [0x2074, 0x2074],
    [0x20ac, 0x20ac],
    [0x2120, 0x2120],
    [0x2122, 0x2122],
    [0x2190, 0x2193],
    [0x2196, 0x2199],
    [0x2212, 0x2212],
    [0x2215, 0x2215],
    [0x2713, 0x2713],
    [0xfb01, 0xfb02],
];

const EMOJIS = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3|\ufe0e|\ufe0f|\u200d/gu;

function esDibujable(cp) {
    return RANGOS_FUENTE.some(([desde, hasta]) => cp >= desde && cp <= hasta);
}

/** Quita emojis y caracteres que Outfit no pinta; los huecos se convierten en un solo espacio. */
function limpiarTexto(valor) {
    const crudo = String(valor ?? "")
        .normalize("NFC")
        .replace(EMOJIS, " ");
    let salida = "";
    for (const caracter of crudo) {
        salida += esDibujable(caracter.codePointAt(0)) ? caracter : " ";
    }
    return salida.replace(/\s+/g, " ").trim();
}

/** La inicial que va dentro del avatar cuando no hay imagen; «?» si no queda ninguna letra. */
function inicialDe(valor, porDefecto = "?") {
    const limpio = limpiarTexto(valor);
    const letra = [...limpio].find((c) => /[0-9A-Za-zÀ-ÖØ-öø-ÿĀ-ž]/u.test(c));
    return (letra || porDefecto).toUpperCase();
}

/** Ancho aproximado con la misma estimación que usan las escenas del casino. */
function anchoTexto(valor, tamano, factor = 0.56) {
    return [...String(valor ?? "")].length * tamano * factor;
}

function recortarTexto(valor, maxAncho, tamano, factor = 0.56) {
    const caracteres = [...String(valor ?? "")];
    const max = Math.max(1, Math.floor(maxAncho / (Math.max(1, tamano) * factor)));
    if (caracteres.length <= max) return caracteres.join("");
    if (max <= 1) return "…";
    return `${caracteres
        .slice(0, max - 1)
        .join("")
        .trimEnd()}…`;
}

/** Limpia y ajusta el tamaño (nunca baja de `min`) o recorta para que quepa en `maxAncho`. */
function ajustarTexto(valor, { maxAncho, max = 36, min = 22, factor = 0.56, porDefecto = "" } = {}) {
    const limpio = limpiarTexto(valor) || limpiarTexto(porDefecto);
    if (!limpio) return { texto: "", tamano: max };
    const estimado = Math.floor(maxAncho / (Math.max(1, [...limpio].length) * factor));
    if (estimado >= min) return { texto: limpio, tamano: Math.min(max, estimado) };
    return { texto: recortarTexto(limpio, maxAncho, min, factor), tamano: min };
}

module.exports = { EMOJIS, limpiarTexto, inicialDe, anchoTexto, recortarTexto, ajustarTexto };
