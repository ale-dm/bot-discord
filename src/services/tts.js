// Voz del bot (/tts, las respuestas habladas del Duende y 🔊 Probar voz): elige el motor según TTS_PROVIDER.
// - auto (por defecto): Edge TTS (gratis) y, si falla, Gemini TTS (gasta saldo; solo si hay GOOGLE_API_KEY).
// - edge: solo Edge. - gemini: solo Gemini, como antes.
// Siempre devuelve un WAV.
const { Readable } = require("stream");
const { createLogger } = require("../core/logger");
const edge = require("./edgeTts");
const gemini = require("./geminiTts");

const log = createLogger("TTS");

let motorQueFunciona = null;

function motores() {
    const proveedor = String(process.env.TTS_PROVIDER || "auto").toLowerCase();
    if (proveedor === "gemini") return ["gemini"];
    if (proveedor === "edge" || !process.env.GOOGLE_API_KEY) return ["edge"];
    return ["edge", "gemini"];
}

const SINTETIZAR = { edge: edge.synthesizeSpeech, gemini: gemini.synthesizeSpeech };

async function synthesizeSpeech(text, opts = {}) {
    const fallos = [];
    for (const motor of motores()) {
        try {
            const wav = await SINTETIZAR[motor](text, opts);
            if (fallos.length) log.warn(`Voz generada con ${motor} después de fallar: ${fallos.join(" · ")}`);
            motorQueFunciona = motor;
            return wav;
        } catch (e) {
            if (/Texto vacío/.test(e.message)) throw e;
            fallos.push(`${motor}: ${e.message}`);
            log.warn(`TTS con ${motor} fallido: ${e.message}`);
        }
    }
    throw new Error(`No se pudo generar la voz (${fallos.join(" · ")})`);
}

async function getTtsAudioStream(text, opts = {}) {
    return Readable.from(await synthesizeSpeech(text, opts));
}

/** Con qué se generó la última voz, para el panel: «Edge (es-ES-AlvaroNeural)» o «Gemini (modelo)». */
function motorActual(voz) {
    if (motorQueFunciona === "edge") return `Edge (${edge.vozEdge(voz)})`;
    if (motorQueFunciona === "gemini") return `Gemini (${gemini.modeloActual() || "?"})`;
    return "ninguno todavía";
}

module.exports = {
    synthesizeSpeech,
    getTtsAudioStream,
    motorActual,
    /** La voz por defecto (nombre de Gemini; Edge usa su equivalente). */
    VOZ_POR_DEFECTO: gemini.GEMINI_TTS_VOICE,
    __test: { reiniciar: () => (motorQueFunciona = null) },
};
