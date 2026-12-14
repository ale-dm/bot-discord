// 📁 Dónde viven los audios de /sonidos (lo usan los sonidos y la copia de seguridad).
const path = require("path");
const { DATA_DIR } = require("../../core/paths");

const carpetaRaiz = () => process.env.SONIDOS_DIR || path.join(DATA_DIR, "sonidos");

module.exports = { carpetaRaiz };
