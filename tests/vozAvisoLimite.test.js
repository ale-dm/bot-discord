// Aviso público antes del tope de duración de la conversación en directo de /voz (#717): a los 2 minutos del
// final, una sola vez, sin aviso si se cuelga antes ni fantasma de la conversación anterior. Sin Discord ni Gemini reales.
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.DUENDE_LIVE_IDLE_DISCONNECT_MS = "600000";
process.env.DUENDE_LIVE_MAX_DURATION_MS = "180000";

const { EventEmitter } = require("events");
const mockConnection = () => ({
    joinConfig: { channelId: "canal-voz" },
    receiver: { subscribe: jest.fn(() => mockOpusStream()), speaking: new EventEmitter() },
    subscribe: jest.fn(),
    destroy: jest.fn(),
    on: jest.fn(),
});
const mockOpusStream = () => ({
    on: jest.fn(),
    pipe: jest.fn(() => ({ on: jest.fn() })),
    destroy: jest.fn(),
});
let mockConnectionActual;
jest.mock("@discordjs/voice", () => ({
    joinVoiceChannel: jest.fn(() => mockConnectionActual),
    getVoiceConnection: jest.fn(() => null),
    createAudioPlayer: jest.fn(() => ({ play: jest.fn(), on: jest.fn() })),
    createAudioResource: jest.fn(() => ({})),
    entersState: jest.fn(async () => {}),
    VoiceConnectionStatus: { Ready: "ready", Disconnected: "disconnected", Destroyed: "destroyed" },
    StreamType: { Raw: "raw" },
    EndBehaviorType: { Manual: "manual" },
}));
jest.mock("prism-media", () => ({
    FFmpeg: jest.fn(() => ({ write: jest.fn(), end: jest.fn(), on: jest.fn(), destroy: jest.fn() })),
    opus: { Decoder: jest.fn() },
}));
const mockLiveSession = {
    close: jest.fn(),
    sendRealtimeInput: jest.fn(),
    sendToolResponse: jest.fn(),
    sendClientContent: jest.fn(),
};
jest.mock("../src/services/geminiClient", () => ({
    ...jest.requireActual("../src/services/geminiClient"),
    getGenAI: () => ({ live: { connect: jest.fn(async () => mockLiveSession) } }),
}));

const liveVoz = require("../src/services/duende/liveVoz");
const conversacionVoz = require("../src/systems/conversacionVoz");

const G = "guild-aviso-directo";
const AVISO = {
    content: "⏳ A la conversación en directo le quedan 2 minutos antes de cortarse por el tope de duración.",
    allowedMentions: { parse: [] },
};

function interaccion(canal) {
    mockConnectionActual = mockConnection();
    return {
        guildId: G,
        guild: { id: G, name: "Server", members: { me: {}, cache: new Map() } },
        channelId: canal.id,
        channel: canal,
        user: { id: "u-live", username: "ale" },
        member: {
            voice: {
                channel: {
                    id: "canal-voz",
                    name: "General",
                    permissionsFor: () => ({ has: () => true }),
                },
            },
        },
    };
}

const canalFalso = () => ({ id: "canal-texto", isTextBased: () => true, send: jest.fn(async () => {}) });

beforeEach(() => {
    jest.useFakeTimers();
    conversacionVoz._reiniciar();
});

afterEach(() => {
    liveVoz.pararConversacion(G);
    conversacionVoz._reiniciar();
    jest.useRealTimers();
});

test("en directo avisa en el canal cuando quedan 2 minutos para el tope, una sola vez", async () => {
    const canal = canalFalso();
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(interaccion(canal), { onTerminada });

    jest.advanceTimersByTime(60_000 - 1);
    expect(canal.send).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(canal.send).toHaveBeenCalledTimes(1);
    expect(canal.send).toHaveBeenCalledWith(AVISO);

    jest.advanceTimersByTime(120_000);
    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(onTerminada).toHaveBeenCalledTimes(1);
    expect(canal.send).toHaveBeenCalledTimes(1);
});

test("si se cuelga antes de que queden 2 minutos, no sale el aviso", async () => {
    const canal = canalFalso();
    await liveVoz.empezarConversacion(interaccion(canal));
    jest.advanceTimersByTime(30_000);
    expect(liveVoz.pararConversacion(G, "pedido desde /voz")).toBe(true);
    canal.send.mockClear();

    jest.advanceTimersByTime(200_000);
    expect(canal.send).not.toHaveBeenCalled();
});

test("colgar y abrir otra no deja el aviso fantasma de la anterior", async () => {
    const canal = canalFalso();
    await liveVoz.empezarConversacion(interaccion(canal));
    jest.advanceTimersByTime(30_000);
    expect(liveVoz.pararConversacion(G, "pedido desde /voz")).toBe(true);
    await liveVoz.empezarConversacion(interaccion(canal));
    canal.send.mockClear();

    jest.advanceTimersByTime(30_000); // el aviso de la primera habría salido a los 60 s
    expect(canal.send).not.toHaveBeenCalled();

    jest.advanceTimersByTime(30_000); // el de la segunda sí, a los 60 s de empezar
    expect(canal.send).toHaveBeenCalledTimes(1);
    expect(canal.send).toHaveBeenCalledWith(AVISO);
});
