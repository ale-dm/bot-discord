// Formato de números para los mensajes: separador de miles en español. Vacío o no numérico cuenta como 0.
const fmtNumero = (n) => Number(n || 0).toLocaleString("es");

/** Marca de tiempo de Discord a partir de milisegundos (por defecto, relativa). */
const ts = (ms, estilo = "R") => `<t:${Math.floor(ms / 1000)}:${estilo}>`;

/** Recorta a `max` caracteres con «…» cuando no cabe. Vacío o nulo cuentan como "". */
function recortar(valor, max = 100) {
    const s = String(valor ?? "");
    if (max <= 0) return "";
    if (s.length <= max) return s;
    if (max === 1) return "…";
    return `${s.slice(0, max - 1)}…`;
}

/** Número escrito a mano: quita puntos y espacios («1.234» -> 1234); no admite coma decimal. */
const parsearNumero = (texto) => Number(String(texto ?? "").replace(/[.\s]/g, ""));

module.exports = { fmtNumero, ts, recortar, parsearNumero };
