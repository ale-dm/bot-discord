// Normalización de nombres/apodos (la usan systems/apodos.js y duende.js).
const { normalizarTexto } = require("../core/texto");

// "Raúl" / "raul" / "  RAUL " -> "raul"
const normalizarApodo = (s) => normalizarTexto(s, { espacios: true });

// El modelo suele mandar el nombre con artículo ("el perro", "la burra"): se prueba también sin él.
function sinArticulo(norm) {
    return norm.replace(/^(el|la|los|las|un|una)\s+/, "");
}

module.exports = { normalizarApodo, sinArticulo };
