// 🗣️ TTS desde el panel de sonidos (#753): la frase se genera con la voz del bot y se suma a la mezcla como un sonido más.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createLogger } = require("../../core/logger");
const tts = require("../../services/tts");
const vozAjustes = require("../duende/vozAjustes");
const sonidos = require("../sonidos");
const ventajas = require("../ventajas");

const log = createLogger("Sonidos");
const MAX_FRASE = 200;
let contador = 0;

/** Los caracteres que puede decir esa persona (#798). */
const maximoDe = (guildId, userId) => ventajas.valor(guildId, userId, "frase", MAX_FRASE);

/**
 * Dice la frase en el canal (mismas reglas que un sonido: canal, horario de silencio, ⏹️ Parar). Una frase nueva de la misma
 * persona sustituye a la suya anterior si aún sonaba. `deps` es para los tests.
 * @returns {Promise<{ ok: boolean, motivo?: string }>} se resuelve cuando termina de decirla
 */
async function decir(guildId, canal, { texto, voz, userId }, deps = {}) {
    const frase = String(texto ?? "")
        .trim()
        .slice(0, maximoDe(guildId, userId));
    if (!frase) return { ok: false, motivo: "Escribe algo para decir." };
    const ajustes = vozAjustes.vozGlobal(guildId);
    let audio;
    try {
        const opciones = { voice: voz || ajustes.voz, velocidad: ajustes.velocidad, tono: ajustes.tono, volumen: ajustes.volumen };
        audio = await (deps.sintetizar || tts.synthesizeSpeech)(frase, opciones);
    } catch (e) {
        log.warn(`No se pudo generar la voz de una frase en ${guildId}: ${e.message}`);
        return { ok: false, motivo: "No pude generar la voz. Vuelve a intentarlo." };
    }
    const ruta = path.join(os.tmpdir(), `duende-frase-${process.pid}-${++contador}.wav`);
    fs.writeFileSync(ruta, audio);
    try {
        return await (deps.reproducirArchivo || sonidos.reproducirArchivo)(guildId, canal, { sonidoId: `frase:${userId}`, ruta }, deps);
    } finally {
        fs.rmSync(ruta, { force: true });
    }
}

module.exports = { MAX_FRASE, maximoDe, decir };
