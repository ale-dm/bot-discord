// Voz del bot (services/tts.js + services/edgeTts.js): Edge primero y Gemini solo si Edge falla; TTS_PROVIDER fuerza uno;
// las voces de Gemini se traducen a una de Edge. Edge y Gemini están simulados: no sale nada a la red.
const mockEdge = { setMetadata: jest.fn(async () => {}), toStream: jest.fn(), close: jest.fn() };
jest.mock("msedge-tts", () => ({
    MsEdgeTTS: jest.fn(() => mockEdge),
    OUTPUT_FORMAT: { AUDIO_24KHZ_48KBITRATE_MONO_MP3: "mp3" },
}));
jest.mock("prism-media", () => ({ FFmpeg: { getInfo: () => ({ command: "ffmpeg" }) } }));
jest.mock("child_process", () => {
    const { EventEmitter } = require("events");
    return {
        spawn: jest.fn(() => {
            const p = new EventEmitter();
            p.stdout = new EventEmitter();
            p.stderr = new EventEmitter();
            p.stdin = {
                on: () => {},
                end: (entrada) =>
                    setImmediate(() => {
                        p.stdout.emit("data", Buffer.concat([Buffer.from("WAV:"), entrada]));
                        p.emit("close", 0);
                    }),
            };
            return p;
        }),
    };
});
jest.mock("../src/services/geminiTts", () => ({
    synthesizeSpeech: jest.fn(async () => Buffer.from("WAV-GEMINI")),
    modeloActual: () => "gemini-tts",
    GEMINI_TTS_VOICE: "Charon",
}));

const gemini = require("../src/services/geminiTts");
const tts = require("../src/services/tts");

const ENV = { proveedor: process.env.TTS_PROVIDER, clave: process.env.GOOGLE_API_KEY };
const audioEdge = (...trozos) => ({
    audioStream: (async function* () {
        yield* trozos.map((t) => Buffer.from(t));
    })(),
});

beforeEach(() => {
    delete process.env.TTS_PROVIDER;
    process.env.GOOGLE_API_KEY = "clave";
    mockEdge.setMetadata.mockClear();
    mockEdge.toStream.mockReset().mockImplementation(() => audioEdge("MP3"));
    gemini.synthesizeSpeech.mockClear();
    tts.__test.reiniciar();
});
afterAll(() => {
    for (const [k, v] of [
        ["TTS_PROVIDER", ENV.proveedor],
        ["GOOGLE_API_KEY", ENV.clave],
    ])
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
});

test("por defecto usa Edge, pasa el MP3 a WAV y traduce la voz de Gemini a una de Edge", async () => {
    await expect(tts.synthesizeSpeech("Hola <amigo> & tal", { voice: "Kore" })).resolves.toEqual(Buffer.from("WAV:MP3"));
    expect(mockEdge.setMetadata).toHaveBeenCalledWith("es-ES-ElviraNeural", "mp3");
    expect(mockEdge.toStream).toHaveBeenCalledWith("Hola  menor que amigo mayor que   y  tal");
    expect(gemini.synthesizeSpeech).not.toHaveBeenCalled();
    expect(tts.motorActual("Kore")).toBe("Edge (es-ES-ElviraNeural)");
});

test("si Edge falla, responde Gemini; sin clave de Google, no se intenta", async () => {
    mockEdge.toStream.mockImplementation(() => {
        throw new Error("403");
    });
    await expect(tts.synthesizeSpeech("hola")).resolves.toEqual(Buffer.from("WAV-GEMINI"));
    expect(tts.motorActual()).toBe("Gemini (gemini-tts)");

    delete process.env.GOOGLE_API_KEY;
    await expect(tts.synthesizeSpeech("hola")).rejects.toThrow(/edge: 403/);
    expect(gemini.synthesizeSpeech).toHaveBeenCalledTimes(1);
});

test("TTS_PROVIDER=gemini va directo a Gemini", async () => {
    process.env.TTS_PROVIDER = "gemini";
    await tts.synthesizeSpeech("hola");
    expect(mockEdge.toStream).not.toHaveBeenCalled();
    expect(gemini.synthesizeSpeech).toHaveBeenCalledTimes(1);
});
