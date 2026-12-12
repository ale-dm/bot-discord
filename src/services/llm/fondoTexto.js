// Texto libre de las tareas de fondo (espontáneos, recuerdos y /trabajar): OpenCode si OPENCODE_FONDO=1 y, si falla o
// está apagado, generarConGemini igual que antes (instrucción breve, sin filtros, error si sale vacío).
const { probarOpencode } = require("./fondo");
const { generarConGemini } = require("../duende/gemini");
const { INSTRUCCION_BREVE, buildPromptFromParts } = require("../duende/geminiAjustes");

async function generarTextoFondo(parts, options = {}) {
    const deOpencode = await probarOpencode({ prompt: buildPromptFromParts(parts), system: INSTRUCCION_BREVE }, options);
    if (deOpencode) return deOpencode;
    // sinOpencode: si OPENCODE_CHAT=1, generarConGemini volvería a probar OpenCode, que acaba de fallar.
    return generarConGemini(parts, { ...options, sinOpencode: true });
}

module.exports = { generarTextoFondo };
