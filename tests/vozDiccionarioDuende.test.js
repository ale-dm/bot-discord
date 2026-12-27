// 🗣️ El Duende por voz aplica el diccionario de pronunciación del servidor (#708) sin cambiar el texto visible.
process.env.DUENDE_VOICE_PLAYBACK_MAX_MS = "100";
process.env.DUENDE_VOICE_IDLE_DISCONNECT_MS = "10";

jest.mock("@discordjs/voice", () => ({
    joinVoiceChannel: jest.fn(),
    getVoiceConnection: jest.fn(() => undefined),
    createAudioPlayer: jest.fn(() => {
        const p = new (require("events").EventEmitter)();
        p.play = jest.fn(() => setImmediate(() => p.emit("idle")));
        p.stop = jest.fn();
        return p;
    }),
    createAudioResource: jest.fn(() => ({ volume: { setVolume() {} } })),
    entersState: jest.fn(async () => {}),
    VoiceConnectionStatus: { Ready: "ready", Destroyed: "destroyed", Disconnected: "disconnected" },
    StreamType: { Arbitrary: "arbitrary" },
}));

const db = require("../src/core/db");
const voiceMock = require("@discordjs/voice");
const ttsService = require("../src/services/tts");
const vozDiccionario = require("../src/systems/vozDiccionario");
const { tryVoiceReply } = require("../src/services/duende/voz");

const G = "g-voz-diccionario-duende";

function conexion() {
    return {
        joinConfig: { channelId: "c1" },
        state: { status: "ready" },
        subscribe: jest.fn(() => ({})),
        destroy: jest.fn(),
        on: jest.fn(),
    };
}

function interaccion() {
    const channel = { id: "c1", name: "Canal", permissionsFor: () => ({ has: () => true, toArray: () => [] }) };
    const member = { voice: { channel } };
    const guild = {
        id: G,
        name: "Servidor",
        voiceAdapterCreator: () => {},
        members: { me: {}, fetch: async () => member },
    };
    return { guildId: G, guild, user: { id: "u1", tag: "usuario#1" }, forceVoiceReply: true };
}

let escucha;

beforeEach(() => {
    db.prepare("DELETE FROM voz_diccionario WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    voiceMock.joinVoiceChannel.mockReset();
    voiceMock.joinVoiceChannel.mockImplementation(() => conexion());
    escucha = jest.spyOn(ttsService, "getTtsAudioStream").mockResolvedValue({});
});

afterEach(() => jest.restoreAllMocks());

describe("el Duende por voz con el diccionario (#708)", () => {
    test("lo que dice en voz alta usa la pronunciación del diccionario", async () => {
        vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Mariana" });
        const ok = await tryVoiceReply({ guilds: {} }, interaccion(), "Hola Ana");
        expect(ok).toBe(true);
        expect(escucha).toHaveBeenCalledWith(
            "Hola Mariana",
            expect.objectContaining({ voice: expect.any(String), velocidad: expect.any(Number) }),
        );
    });

    test("sin entradas, la voz recibe el mismo texto que antes", async () => {
        const ok = await tryVoiceReply({ guilds: {} }, interaccion(), "Hola Ana");
        expect(ok).toBe(true);
        expect(escucha).toHaveBeenCalledWith("Hola Ana", expect.any(Object));
    });
});
