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

// Las voces que se pueden elegir en /voz y en los paneles. Las multilingües leen bien el español y otros idiomas (el
// catalán, por ejemplo), pero Edge las corta alguna vez (sobre todo Andrew): por eso se reintenta hasta 3 veces antes de pasar a Gemini.
const VOCES_EDGE = [
    { id: "es-ES-AlvaroNeural", nombre: "Álvaro", detalle: "España · hombre" },
    { id: "es-ES-ElviraNeural", nombre: "Elvira", detalle: "España · mujer" },
    { id: "es-ES-XimenaNeural", nombre: "Ximena", detalle: "España · mujer" },
    { id: "es-MX-JorgeNeural", nombre: "Jorge", detalle: "México · hombre" },
    { id: "es-MX-DaliaNeural", nombre: "Dalia", detalle: "México · mujer" },
    { id: "en-US-AndrewMultilingualNeural", nombre: "Andrew", detalle: "multilingüe · hombre" },
    { id: "en-US-AvaMultilingualNeural", nombre: "Ava", detalle: "multilingüe · mujer" },
];

// Las voces guardadas antes con nombres de Gemini (DUENDE_TTS_VOICE, personalidades): en Edge, la más parecida.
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

// Y al revés, para cuando Edge falla y responde Gemini, que no conoce las voces de Edge.
const A_GEMINI = {
    "es-ES-AlvaroNeural": "Charon",
    "es-ES-ElviraNeural": "Kore",
    "es-ES-XimenaNeural": "Sulafat",
    "es-MX-JorgeNeural": "Fenrir",
    "es-MX-DaliaNeural": "Despina",
    "en-US-AndrewMultilingualNeural": "Puck",
    "en-US-AvaMultilingualNeural": "Despina",
};

/** La voz de Gemini para `voz`: tal cual si ya es de Gemini, su equivalente si es de Edge, o undefined (la de por defecto). */
function vozGemini(voz) {
    const v = String(voz || "").trim();
    if (VOCES_GEMINI[v]) return v;
    return A_GEMINI[v];
}

/** «Álvaro» para una voz de Edge (o de Gemini, con su equivalente); el id tal cual si no es ninguna conocida. */
function nombreVoz(voz) {
    const id = vozEdge(voz);
    return VOCES_EDGE.find((v) => v.id === id)?.nombre || id;
}

/** La voz si está en el catálogo de Edge, o null si no vale. */
const vozValida = (voz) => (VOCES_EDGE.some((v) => v.id === voz) ? voz : null);

/** El nombre de una voz del catálogo de Edge; el id tal cual si no es ninguna conocida. */
const nombreVozCatalogo = (id) => VOCES_EDGE.find((v) => v.id === id)?.nombre || id;

/** +20 → "+20%" (lo que espera el SSML). */
const porcentaje = (n) => `${Number(n) >= 0 ? "+" : ""}${Math.round(Number(n) || 0)}%`;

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

async function mp3DeEdge(texto, voz, timeoutMs, prosodia) {
    const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
    const tts = new MsEdgeTTS();
    let timer;
    try {
        const generar = (async () => {
            await tts.setMetadata(voz, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
            const { audioStream } = tts.toStream(escaparSsml(texto), prosodia);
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

const INTENTOS = 3;

/**
 * Sintetiza `text` con Edge y devuelve un WAV (Buffer). `velocidad`, `tono` y `volumen` son porcentajes sobre lo normal
 * (0 = sin cambio). Si Edge corta el audio, lo intenta otra vez; si sigue sin llegar, lanza un error.
 */
async function synthesizeSpeech(text, { voice, velocidad = 0, tono = 0, volumen = 0, timeoutMs } = {}) {
    const texto = String(text || "").trim();
    if (!texto) throw new Error("Texto vacío para Edge TTS");
    const prosodia = { rate: porcentaje(velocidad), pitch: porcentaje(tono), volume: porcentaje(volumen) };
    let ultimo;
    for (let intento = 1; intento <= INTENTOS; intento++) {
        try {
            const mp3 = await mp3DeEdge(texto, vozEdge(voice), timeoutMs || EDGE_TTS_TIMEOUT_MS, prosodia);
            if (!mp3.length) throw new Error("Edge TTS no devolvió audio");
            return await aWav(mp3);
        } catch (e) {
            ultimo = e;
        }
    }
    throw ultimo;
}

module.exports = {
    synthesizeSpeech,
    vozEdge,
    vozGemini,
    nombreVoz,
    vozValida,
    nombreVozCatalogo,
    VOCES_EDGE,
    EDGE_TTS_VOICE,
};
