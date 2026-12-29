// Normalización y limpieza de texto para búsquedas, comparaciones y formularios (#1161, #1172).

/**
 * Texto comparable: en minúsculas y sin tildes. Con `signos` deja solo letras, números y espacios simples; con
 * `espacios` junta los repetidos y quita los de los extremos; con `locale` usa el orden español para minúsculas.
 */
function normalizarTexto(texto, { signos = false, espacios = false, locale = false } = {}) {
    let s = String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    s = locale ? s.toLocaleLowerCase("es") : s.toLowerCase();
    if (espacios) s = s.replace(/\s+/g, " ").trim();
    if (signos) s = s.replace(/[^a-z0-9]+/g, " ").trim();
    return s;
}

/** Un texto de una línea: todo espacio o salto repetido queda en uno, sin sobrar en los extremos. */
const limpiarTexto = (texto) =>
    String(texto ?? "")
        .replace(/\s+/g, " ")
        .trim();

/** Un texto de varias líneas: espacios horizontales repetidos fuera y de tres o más saltos deja dos. */
const limpiarParrafos = (texto) =>
    String(texto ?? "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

/**
 * Limpia `texto` y comprueba que su longitud esté entre `min` y `max` (ambos incluidos). Con `parrafos` conserva como
 * mucho dos saltos de línea; si no, todo el espacio repetido queda en uno.
 * @returns {{ ok: boolean, texto: string }}
 */
function validarTexto(texto, { min = 0, max = Infinity, parrafos = false } = {}) {
    const limpio = parrafos ? limpiarParrafos(texto) : limpiarTexto(texto);
    return { ok: limpio.length >= min && limpio.length <= max, texto: limpio };
}

module.exports = { normalizarTexto, limpiarTexto, limpiarParrafos, validarTexto };
