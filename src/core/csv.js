// Escapado de celdas CSV y protección de fórmulas para Excel, común a los CSV de movimientos y apuestas.
const protegerFormula = (texto, prefijos = /^[=+\-@\t\r]/) => (prefijos.test(texto) ? `'${texto}` : texto);
/** Entre comillas si lleva el separador, comillas o (con `saltos`) algún salto de línea; las comillas de dentro, dobladas. */
const celdaCsv = (texto, separador = ",", saltos = true) => {
    const comillas = texto.includes(separador) || texto.includes('"') || (saltos && /[\n\r]/.test(texto));
    return comillas ? `"${texto.replace(/"/g, '""')}"` : texto;
};
module.exports = { protegerFormula, celdaCsv };
