// Voz con Edge TTS (las voces neuronales de Microsoft Edge, msedge-tts): gratis, sin clave y ~1 s por frase. Es el
// servicio que usa el «Leer en voz alta» de Edge, no una API oficial: si Microsoft lo cambia puede dejar de ir, y por
// eso Gemini queda de respaldo (services/tts.js). Antes se usaba edge-tts-node, que dejó de funcionar y se quitó.
//
// Edge devuelve MP3; aquí se pasa a WAV (24 kHz, mono) con el ffmpeg del bot, para que todo lo demás reciba lo mismo que
// con Gemini.
const { spawn } = require("child_process");
const prism = require("prism-media");

const EDGE_TTS_VOICE = process.env.EDGE_TTS_VOICE || "es-ES-AlvaroNeural";
const EDGE_TTS_TIMEOUT_MS = Number(process.env.EDGE_TTS_TIMEOUT_MS || 20000);

// Las voces de /tts y DUENDE_TTS_VOICE son nombres de Gemini; en Edge se usa la más parecida en español.
const VOCES_GEMINI = {
    Puck: "es-ES-AlvaroNeural",
    Kore: "es-ES-ElviraNeural",
    Charon: "es-ES-AlvaroNeural",
    Fenrir: "es-MX-JorgeNeural",
    Algenib: "es-MX-JorgeNeural",
    Sulafat: "es-ES-XimenaNeural",
    Despina: "es-MX-DaliaNeural",
};

/** La voz de Edge para `voz`: tal cual si ya es una de Edge (es-ES-…Neural), su equivalente si es de Gemini, o la de por defecto. */
function vozEdge(voz) {
    const v = String(voz || "").trim();
    if (/^[a-z]{2}-[A-Z]{2}-\w+Neural$/.test(v)) return v;
    return VOCES_GEMINI[v] || EDGE_TTS_VOICE;
}

/** Quita los caracteres que rompen el SSML que monta msedge-tts. */
const escaparSsml = (texto) => texto.replace(/[<>&]/g, (c) => ({ "<": " menor que ", ">": " mayor que ", "&": " y " })[c]);

function aWav(mp3) {
    return new Promise((resolve, reject) => {
        const ffmpeg = spawn(
            prism.FFmpeg.getInfo(true).command,
            ["-v", "error", "-i", "pipe:0", "-ar", "24000", "-ac", "1", "-f", "wav", "pipe:1"],
            {
                stdio: ["pipe", "pipe", "pipe"],
            },
        );
        const salida = [];
        let error = "";
        ffmpeg.stdout.on("data", (c) => salida.push(c));
        ffmpeg.stderr.on("data", (c) => (error += c));
        ffmpeg.on("error", reject);
        ffmpeg.on("close", (codigo) =>
            codigo === 0
                ? resolve(Buffer.concat(salida))
                : reject(new Error(`ffmpeg terminó con el código ${codigo}: ${error.slice(0, 200)}`)),
        );
        ffmpeg.stdin.on("error", () => {});
        ffmpeg.stdin.end(mp3);
    });
}

async function mp3DeEdge(texto, voz, timeoutMs) {
    const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
    const tts = new MsEdgeTTS();
    let timer;
    try {
        const generar = (async () => {
            await tts.setMetadata(voz, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
            const { audioStream } = tts.toStream(escaparSsml(texto));
            const trozos = [];
            for await (const c of audioStream) trozos.push(c);
            return Buffer.concat(trozos);
        })();
        const limite = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(`Edge TTS no respondió en ${timeoutMs} ms`)), timeoutMs);
        });
        return await Promise.race([generar, limite]);
    } finally {
        clearTimeout(timer);
        try {
            tts.close();
        } catch {
            // ya estaba cerrado
        }
    }
}

/** Sintetiza `text` con Edge y devuelve un WAV (Buffer). Lanza un error si no llega audio. */
async function synthesizeSpeech(text, { voice, timeoutMs } = {}) {
    const texto = String(text || "").trim();
    if (!texto) throw new Error("Texto vacío para Edge TTS");
    const mp3 = await mp3DeEdge(texto, vozEdge(voice), timeoutMs || EDGE_TTS_TIMEOUT_MS);
    if (!mp3.length) throw new Error("Edge TTS no devolvió audio");
    return aWav(mp3);
}

module.exports = { synthesizeSpeech, vozEdge, EDGE_TTS_VOICE };
