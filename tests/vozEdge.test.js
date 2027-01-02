// Voz del bot (services/tts.js + services/edgeTts.js): Edge primero y Gemini solo si Edge falla; TTS_PROVIDER fuerza uno;
// las voces de Gemini se traducen a una de Edge; velocidad, tono y volumen llegan a Edge; y la voz global del panel
// (/paneladmin → 🤖 Duende → 🔊 Voz y ▶️ Escuchar). Edge y Gemini están simulados: no sale nada a la red.
process.env.DATA_DIR = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "el-duende-voz-edge-"));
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
    expect(mockEdge.toStream).toHaveBeenCalledWith("Hola  menor que amigo mayor que   y  tal", {
        rate: "+0%",
        pitch: "+0%",
        volume: "+0%",
    });
    expect(gemini.synthesizeSpeech).not.toHaveBeenCalled();
    expect(tts.motorActual("Kore")).toBe("Edge (Elvira)");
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

test("velocidad, tono y volumen llegan a Edge como porcentajes; Gemini recibe su voz equivalente", async () => {
    await tts.synthesizeSpeech("hola", { voice: "es-MX-JorgeNeural", velocidad: 20, tono: -5, volumen: 0 });
    expect(mockEdge.setMetadata).toHaveBeenCalledWith("es-MX-JorgeNeural", "mp3");
    expect(mockEdge.toStream).toHaveBeenCalledWith("hola", { rate: "+20%", pitch: "-5%", volume: "+0%" });

    mockEdge.toStream.mockImplementation(() => {
        throw new Error("403");
    });
    await tts.synthesizeSpeech("hola", { voice: "es-MX-JorgeNeural", velocidad: 20 });
    expect(gemini.synthesizeSpeech).toHaveBeenCalledWith("hola", expect.objectContaining({ voice: "Fenrir" }));
});

test("si Edge corta el audio una vez, lo intenta otra antes de pasar a Gemini", async () => {
    mockEdge.toStream
        .mockImplementationOnce(() => {
            throw new Error("Stream closed before the synthesis completed");
        })
        .mockImplementation(() => audioEdge("MP3"));
    await expect(tts.synthesizeSpeech("hola")).resolves.toEqual(Buffer.from("WAV:MP3"));
    expect(mockEdge.toStream).toHaveBeenCalledTimes(2);
    expect(gemini.synthesizeSpeech).not.toHaveBeenCalled();
});

describe("/paneladmin → ⚙️ Config Global → 🤖 Duende → 🔊 Voz", () => {
    const paneladmin = require("../src/commands/admin/paneladmin");
    const { campo } = require("./helpers/v2");
    const guildSettings = require("../src/systems/guildSettings");
    const P = "g-panel-voz";
    const interaccion = (extra) => ({
        guildId: P,
        guild: { id: P },
        user: { id: "admin", tag: "admin" },
        member: { permissions: { has: () => true } },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        ...extra,
    });
    const voz = (payload) => campo(payload, "🔊 Voz");

    test("el formulario guarda los cuatro ajustes, la pantalla los enseña y ▶️ Escuchar suena con ellos", async () => {
        const boton = interaccion({ customId: "paneladmin_cfg_duende_voz" });
        await paneladmin.handleButton(null, boton);
        const marcados = boton.showModal.mock.calls[0][0].toJSON().components.map((r) => r.component.options.find((o) => o.default)?.value);
        expect(marcados).toEqual([expect.any(String), "0", "0", "0"]);

        const valores = { voz: "es-ES-XimenaNeural", velocidad: "30", tono: "10", volumen: "-20" };
        const ok = interaccion({
            customId: "paneladmin_cfg_duende_voz_modal",
            fields: { getStringSelectValues: (k) => [valores[k]] },
        });
        await paneladmin.handleModal(null, ok);
        expect(guildSettings.getSettings(P).duende).toMatchObject({
            voz: "es-ES-XimenaNeural",
            voz_velocidad: 30,
            voz_tono: 10,
            voz_volumen: -20,
        });
        expect(voz(ok.update.mock.calls[0][0])).toBe("Ximena · velocidad +30% · tono +10% · volumen -20%");

        const escuchar = interaccion({ customId: "paneladmin_cfg_duende_voz_muestra" });
        await paneladmin.handleButton(null, escuchar);
        expect(mockEdge.setMetadata).toHaveBeenLastCalledWith("es-ES-XimenaNeural", "mp3");
        expect(mockEdge.toStream).toHaveBeenLastCalledWith(expect.any(String), { rate: "+30%", pitch: "+10%", volume: "-20%" });
        const r = escuchar.editReply.mock.calls[0][0];
        expect(r.content).toMatch(/✅ 🔊 Voz global \(Ximena · velocidad \+30%.*\): generada con \*\*Edge \(Ximena\)\*\*/);
        expect(r.files[0]).toMatchObject({ name: "muestra-voz.wav" });
    });
});
