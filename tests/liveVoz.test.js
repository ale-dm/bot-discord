// Conversación de voz en directo (/conversación, Gemini Live API): las herramientas que puede
// usar, el límite de una conversación a la vez por servidor, y los dos cortes de coste
// obligatorios (inactividad y tope de duración) — todo sin tocar audio ni sockets reales.
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.DUENDE_LIVE_IDLE_DISCONNECT_MS = "1000";
process.env.DUENDE_LIVE_MAX_DURATION_MS = "20000";

const { EventEmitter } = require("events");
const mockConnection = () => ({
    joinConfig: { channelId: "canal-voz" },
    receiver: { subscribe: jest.fn(() => mockOpusStream()), speaking: new EventEmitter() },
    subscribe: jest.fn(),
    destroy: jest.fn(),
    on: jest.fn(),
});
let mockPcmStreamListeners;
const mockOpusStream = () => {
    const listeners = {};
    return {
        on: jest.fn((ev, cb) => (listeners[ev] = cb)),
        pipe: jest.fn(() => {
            mockPcmStreamListeners = {};
            return { on: jest.fn((ev, cb) => (mockPcmStreamListeners[ev] = cb)) };
        }),
        destroy: jest.fn(),
    };
};
let mockConnectionActual;
let mockAudioPlayerOpts;
jest.mock("@discordjs/voice", () => ({
    joinVoiceChannel: jest.fn(() => mockConnectionActual),
    getVoiceConnection: jest.fn(() => null),
    createAudioPlayer: jest.fn((opts) => {
        mockAudioPlayerOpts = opts;
        return { play: jest.fn(), on: jest.fn() };
    }),
    createAudioResource: jest.fn(() => ({})),
    entersState: jest.fn(async () => {}),
    VoiceConnectionStatus: { Ready: "ready", Disconnected: "disconnected", Destroyed: "destroyed" },
    StreamType: { Raw: "raw" },
    EndBehaviorType: { Manual: "manual" },
}));
const mockFFmpeg = () => ({ write: jest.fn(), end: jest.fn(), on: jest.fn(), destroy: jest.fn() });
let mockFFmpegActual;
let mockFFmpegArgs;
jest.mock("prism-media", () => ({
    FFmpeg: jest.fn((opts) => {
        mockFFmpegArgs = opts.args;
        mockFFmpegActual = mockFFmpeg();
        return mockFFmpegActual;
    }),
    opus: { Decoder: jest.fn() },
}));

const mockLiveSession = {
    close: jest.fn(),
    sendRealtimeInput: jest.fn(),
    sendToolResponse: jest.fn(),
    sendClientContent: jest.fn(),
};
let mockLiveCallbacks;
const mockConnect = jest.fn(async (opts) => {
    mockLiveCallbacks = opts.callbacks;
    return mockLiveSession;
});
jest.mock("../src/services/geminiClient", () => ({
    ...jest.requireActual("../src/services/geminiClient"),
    getGenAI: () => ({ live: { connect: mockConnect } }),
}));

const liveVoz = require("../src/services/duende/liveVoz");
const conversacionVoz = require("../src/systems/conversacionVoz");
const {
    DUENDE_CORE_TOOL_DECLARATIONS,
    DUENDE_PLEX_TOOL_DECLARATIONS,
    DUENDE_TOOL_EXECUTORS,
} = require("../src/services/duende/herramientas");
const tautulliClient = require("../src/services/tautulliClient");

const G = "guild-live";

function interaccionEnVoz() {
    mockConnectionActual = mockConnection();
    const membersCache = new Map([["u-live", { user: { id: "u-live", username: "ale" }, displayName: "ale" }]]);
    return {
        guildId: G,
        guild: { id: G, name: "Server", members: { me: {}, cache: membersCache } },
        channelId: "canal-texto",
        channel: { id: "canal-texto", isTextBased: () => true, send: jest.fn(async () => {}) },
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

beforeEach(() => {
    jest.useFakeTimers();
    mockConnect.mockClear();
    mockLiveSession.sendClientContent.mockClear();
    mockLiveSession.sendRealtimeInput.mockClear();
});

afterEach(() => {
    liveVoz.pararConversacion(G);
    jest.useRealTimers();
});

test("sin canal de voz, no empieza", async () => {
    const i = interaccionEnVoz();
    i.member.voice.channel = null;
    const r = await liveVoz.empezarConversacion(i);
    expect(r).toEqual({ ok: false, error: "¡Debes estar en un canal de voz!" });
    expect(mockConnect).not.toHaveBeenCalled();
});

test("solo una conversación a la vez por servidor", async () => {
    const i = interaccionEnVoz();
    const primera = await liveVoz.empezarConversacion(i);
    expect(primera.ok).toBe(true);
    const segunda = await liveVoz.empezarConversacion(interaccionEnVoz());
    expect(segunda).toMatchObject({ ok: false });
    expect(segunda.error).toMatch(/Ya hay una conversación/);
});

test("parar limpia la conexión, la sesión de Gemini y avisa con el motivo", async () => {
    const i = interaccionEnVoz();
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(i, { onTerminada });
    expect(liveVoz.hayConversacionActiva(G)).toBe(true);
    expect(conversacionVoz.obtener(G)).toMatchObject({
        modo: "directo",
        canalId: "canal-voz",
        abiertaPor: "u-live",
        canalTextoId: "canal-texto",
    });

    const ok = liveVoz.pararConversacion(G, "pedido con /conversación");
    expect(ok).toBe(true);
    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(conversacionVoz.obtener(G)).toBeNull();
    expect(mockLiveSession.close).toHaveBeenCalled();
    expect(mockConnectionActual.destroy).toHaveBeenCalled();
    expect(onTerminada).toHaveBeenCalledWith("pedido con /conversación");

    expect(liveVoz.pararConversacion(G, "otra vez")).toBe(false);
    expect(onTerminada).toHaveBeenCalledTimes(1);
});

test("se corta sola tras el tiempo de inactividad configurado", async () => {
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(interaccionEnVoz(), { onTerminada });
    expect(liveVoz.hayConversacionActiva(G)).toBe(true);

    jest.advanceTimersByTime(14_000); // antes de la primera comprobación (cada 15 s) y del tope (20 s)
    expect(liveVoz.hayConversacionActiva(G)).toBe(true);
    jest.advanceTimersByTime(1_000); // a los 15 s la inactividad (1 s) ya supera el umbral
    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(onTerminada).toHaveBeenCalledWith(expect.stringMatching(/sin actividad/));
});

test("se corta sola al llegar al tope de duración, aunque haya actividad", async () => {
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(interaccionEnVoz(), { onTerminada });
    // Actividad cada 500ms (mensajes de Gemini), por debajo del umbral de inactividad (1000ms) para siempre.
    for (let t = 0; t < 45; t++) {
        jest.advanceTimersByTime(500);
        mockLiveCallbacks.onmessage({});
        if (!liveVoz.hayConversacionActiva(G)) break;
    }
    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(onTerminada).toHaveBeenCalledWith(expect.stringMatching(/tope de .* duración/));
});

test("con un tope de duración de 2 min o menos no avisa en el canal antes de cortar (#717)", async () => {
    const i = interaccionEnVoz();
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(i, { onTerminada });
    for (let t = 0; t < 45; t++) {
        jest.advanceTimersByTime(500);
        mockLiveCallbacks.onmessage({});
        if (!liveVoz.hayConversacionActiva(G)) break;
    }
    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(onTerminada).toHaveBeenCalledTimes(1);
    expect(onTerminada).toHaveBeenCalledWith(expect.stringMatching(/duración/));
    expect(i.channel.send).not.toHaveBeenCalled();
});

test("los argumentos de ffmpeg no duplican pipe:1 (prism-media ya lo añade solo)", async () => {
    await liveVoz.empezarConversacion(interaccionEnVoz());
    expect(mockFFmpegArgs).not.toContain("pipe:1");
    expect(mockFFmpegArgs).toContain("pipe:0"); // la entrada sí la pone este código
});

test("el audio que manda Gemini se escribe en ffmpeg directamente (sin .stdin, que no existe)", async () => {
    await liveVoz.empezarConversacion(interaccionEnVoz());
    mockLiveCallbacks.onmessage({ data: Buffer.from("audio-falso").toString("base64") });
    expect(mockFFmpegActual.write).toHaveBeenCalledWith(Buffer.from("audio-falso"));
});

test("el reproductor no da la conversación por acabada por un hueco de audio entre turnos (maxMissedFrames)", async () => {
    await liveVoz.empezarConversacion(interaccionEnVoz());
    // Por defecto son 5 (100ms): letal en una conversación real, donde Gemini puede tardar
    // segundos entre turnos sin mandar audio (visto en producción: hablaba el saludo y luego
    // se quedaba muda para siempre, porque el reproductor destruía el stream de ffmpeg).
    expect(mockAudioPlayerOpts).toMatchObject({ behaviors: { maxMissedFrames: Infinity } });
});

test("al conectar, pide un saludo inicial para confirmar que la salida de audio funciona", async () => {
    await liveVoz.empezarConversacion(interaccionEnVoz());
    expect(mockLiveSession.sendClientContent).toHaveBeenCalledWith(expect.objectContaining({ turnComplete: true }));
});

test("no se suscribe al audio del usuario hasta que empieza a hablar (no al conectar)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    expect(mockConnectionActual.receiver.subscribe).not.toHaveBeenCalled();

    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    expect(mockConnectionActual.receiver.subscribe).toHaveBeenCalledWith(i.user.id, expect.anything());
});

test("el audio del usuario se manda por el campo 'audio', no el genérico 'media' (con VAD manual, Gemini necesita ese campo para casarlo con activityStart/End)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);

    mockPcmStreamListeners.data(Buffer.from("audio-de-verdad"));

    expect(mockLiveSession.sendRealtimeInput).toHaveBeenCalledWith({
        audio: { data: Buffer.from("audio-de-verdad").toString("base64"), mimeType: "audio/pcm;rate=16000" },
    });
});

test("cualquiera del canal puede hablarle, no solo quien pidió /conversación", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", "otro-usuario-cualquiera");
    expect(mockConnectionActual.receiver.subscribe).toHaveBeenCalledWith("otro-usuario-cualquiera", expect.anything());
});

test("con soloEscuchaA puesto, ignora a cualquiera que no sea esa persona (un caos con mucha gente, si no)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i, { soloEscuchaA: i.user.id });

    mockConnectionActual.receiver.speaking.emit("start", "otro-usuario-cualquiera");
    expect(mockConnectionActual.receiver.subscribe).not.toHaveBeenCalledWith("otro-usuario-cualquiera", expect.anything());

    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    expect(mockConnectionActual.receiver.subscribe).toHaveBeenCalledWith(i.user.id, expect.anything());
});

test("mientras alguien tiene el turno abierto, se ignora a quien más intente hablar (no se mezclan dos personas en un turno)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id); // abre el turno u-live
    mockLiveSession.sendRealtimeInput.mockClear();

    mockConnectionActual.receiver.speaking.emit("start", "otro-usuario-cualquiera");

    expect(mockConnectionActual.receiver.subscribe).not.toHaveBeenCalledWith("otro-usuario-cualquiera", expect.anything());
    expect(mockLiveSession.sendRealtimeInput).not.toHaveBeenCalledWith({ activityStart: {} });

    // Al terminar u-live, el turno queda libre para la siguiente persona que hable.
    mockConnectionActual.receiver.speaking.emit("end", i.user.id);
    mockConnectionActual.receiver.speaking.emit("start", "otro-usuario-cualquiera");
    expect(mockConnectionActual.receiver.subscribe).toHaveBeenCalledWith("otro-usuario-cualquiera", expect.anything());
});

test("desactiva la detección automática de actividad de Gemini: Discord no manda audio durante los silencios", async () => {
    await liveVoz.empezarConversacion(interaccionEnVoz());
    const { config } = mockConnect.mock.calls.at(-1)[0];
    expect(config.realtimeInputConfig).toEqual({ automaticActivityDetection: { disabled: true } });
});

test("avisa a Gemini del inicio y fin del turno con las señales de 'hablando' de Discord", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);

    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    expect(mockLiveSession.sendRealtimeInput).toHaveBeenCalledWith({ activityStart: {} });

    mockConnectionActual.receiver.speaking.emit("end", i.user.id);
    expect(mockLiveSession.sendRealtimeInput).toHaveBeenCalledWith({ activityEnd: {} });
});

test("descarta el audio que llega después del activityEnd (Gemini corta la sesión si se le escapa alguno)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    mockConnectionActual.receiver.speaking.emit("end", i.user.id);
    mockLiveSession.sendRealtimeInput.mockClear();

    // Un trozo "atrasado" del decoder de Opus, llegado con el stream ya "parado" según Discord.
    mockPcmStreamListeners.data(Buffer.from("audio-atrasado"));

    expect(mockLiveSession.sendRealtimeInput).not.toHaveBeenCalledWith(expect.objectContaining({ audio: expect.anything() }));
});

test("el aviso de inicio/fin de turno se manda cada vez que habla, no solo la primera (a diferencia de la suscripción de audio)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);

    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    mockConnectionActual.receiver.speaking.emit("end", i.user.id);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);

    const avisosInicio = mockLiveSession.sendRealtimeInput.mock.calls.filter(([arg]) => "activityStart" in arg);
    expect(avisosInicio).toHaveLength(2);
    expect(mockConnectionActual.receiver.subscribe).toHaveBeenCalledTimes(1);
});

test("si la persona habla varias veces, solo se suscribe una vez", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    expect(mockConnectionActual.receiver.subscribe).toHaveBeenCalledTimes(1);
});

test("las herramientas que pide Gemini se ejecutan con las de siempre y se responden", async () => {
    const toolContext = { guildId: G, userId: "u-live", guild: { id: G }, channelId: "canal-texto" };
    const toolCall = { functionCalls: [{ id: "call-1", name: "consultar_saldo", args: {} }] };

    await liveVoz.responderLlamadasHerramientas(mockLiveSession, toolCall, toolContext);

    expect(mockLiveSession.sendToolResponse).toHaveBeenCalledTimes(1);
    const { functionResponses } = mockLiveSession.sendToolResponse.mock.calls[0][0];
    expect(functionResponses).toHaveLength(1);
    expect(functionResponses[0]).toMatchObject({ id: "call-1", name: "consultar_saldo" });
    expect(functionResponses[0].response).not.toHaveProperty("error");
});

test("una herramienta desconocida no rompe la respuesta", async () => {
    await liveVoz.responderLlamadasHerramientas(
        mockLiveSession,
        { functionCalls: [{ id: "x", name: "no_existe", args: {} }] },
        { guildId: G, userId: "u-live" },
    );
    const { functionResponses } = mockLiveSession.sendToolResponse.mock.calls.at(-1)[0];
    expect(functionResponses[0].response).toEqual({ error: "Herramienta desconocida." });
});

test("un nombre del prototipo se trata como herramienta desconocida", async () => {
    await liveVoz.responderLlamadasHerramientas(
        mockLiveSession,
        { functionCalls: [{ id: "proto", name: "constructor", args: {} }] },
        { guildId: G, userId: "u-live" },
    );
    const { functionResponses } = mockLiveSession.sendToolResponse.mock.calls.at(-1)[0];
    expect(functionResponses[0].response).toEqual({ error: "Herramienta desconocida." });
});

test("las declaraciones de herramientas incluyen las básicas siempre, y colgar_llamada (solo tiene sentido en la llamada)", () => {
    const declaraciones = liveVoz.construirDeclaracionesHerramientas(G, "canal-texto");
    expect(declaraciones.some((d) => d.name === "consultar_saldo")).toBe(true);
    expect(declaraciones.some((d) => d.name === "colgar_llamada")).toBe(true);
    expect(declaraciones.findIndex((d) => d.name === "colgar_llamada")).toBe(DUENDE_CORE_TOOL_DECLARATIONS.length);
});

test("Plex solo se declara en los canales permitidos", () => {
    const GA = "guild-live-canal-permitido";
    tautulliClient.addAllowedChannel(GA, "canal-ok", "ok");
    try {
        const dentro = liveVoz.construirDeclaracionesHerramientas(GA, "canal-ok").map((d) => d.name);
        const fuera = liveVoz.construirDeclaracionesHerramientas(GA, "otro").map((d) => d.name);
        expect(dentro).toContain(DUENDE_PLEX_TOOL_DECLARATIONS[0].name);
        expect(fuera).not.toContain(DUENDE_PLEX_TOOL_DECLARATIONS[0].name);
    } finally {
        tautulliClient.clearAllowedChannels(GA);
    }
});

test("las instrucciones de sistema recuerdan usar las herramientas sea cual sea la personalidad", () => {
    const instrucciones = liveVoz.construirInstruccionesSistema("canal-texto");
    expect(instrucciones).toMatch(/úsalas siempre/);
    expect(instrucciones).toMatch(/conversación de voz en directo/);
});

test("las instrucciones de sistema avisan de que puede hablar más de una persona y dicen cómo preguntar por otra", () => {
    const instrucciones = liveVoz.construirInstruccionesSistema("canal-texto");
    expect(instrucciones).toMatch(/más de una persona/);
    expect(instrucciones).toMatch(/consultar_perfil_persona/);
});

test("la personalidad elegida al empezar manda sobre la del canal y si se borra cae a la del canal (#716)", async () => {
    const db = require("../src/core/db");
    const perfiles = require("../src/systems/duende/perfiles");
    const limpiar = () => {
        db.prepare("DELETE FROM duende_canales WHERE channel_id = ?").run("canal-live-716");
        db.prepare("DELETE FROM duende_personalidades WHERE id IN (?, ?)").run("live-canal-716", "live-elegida-716");
    };
    limpiar();
    try {
        perfiles.guardarPersonalidad({ id: "live-canal-716", title: "Canal", systemInstructions: "INSTRUCCION-CANAL" });
        perfiles.guardarPersonalidad({ id: "live-elegida-716", title: "Elegida", systemInstructions: "INSTRUCCION-ELEGIDA" });
        perfiles.asignarPersonalidadCanal("canal-live-716", "live-canal-716");
        const sin = liveVoz.construirInstruccionesSistema("canal-live-716");
        const con = liveVoz.construirInstruccionesSistema("canal-live-716", { personalidadId: "live-elegida-716" });
        const borrada = liveVoz.construirInstruccionesSistema("canal-live-716", { personalidadId: "no-existe-716" });
        expect(sin).toContain("INSTRUCCION-CANAL");
        expect(con).toContain("INSTRUCCION-ELEGIDA");
        expect(con).not.toContain("INSTRUCCION-CANAL");
        expect(borrada).toContain("INSTRUCCION-CANAL");

        const i = { ...interaccionEnVoz(), channelId: "canal-live-716" };
        await liveVoz.empezarConversacion(i, { personalidadId: "live-elegida-716" });
        expect(mockConnect.mock.calls.at(-1)[0].config.systemInstruction).toContain("INSTRUCCION-ELEGIDA");
        liveVoz.pararConversacion(G, "prueba");
        await liveVoz.empezarConversacion(i);
        expect(mockConnect.mock.calls.at(-1)[0].config.systemInstruction).toContain("INSTRUCCION-CANAL");
    } finally {
        limpiar();
    }
});

test("al empezar a hablar alguien, se le identifica a Gemini antes de su turno (como el chat de texto)", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockLiveSession.sendClientContent.mockClear();

    mockConnectionActual.receiver.speaking.emit("start", i.user.id);

    expect(mockLiveSession.sendClientContent).toHaveBeenCalledWith(
        expect.objectContaining({ turns: expect.stringContaining("ale"), turnComplete: false }),
    );
});

test("si Gemini pide colgar_llamada, termina la conversación y responde ok", async () => {
    const i = interaccionEnVoz();
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(i, { onTerminada });
    expect(liveVoz.hayConversacionActiva(G)).toBe(true);

    mockLiveCallbacks.onmessage({ toolCall: { functionCalls: [{ id: "call-x", name: "colgar_llamada", args: {} }] } });

    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(onTerminada).toHaveBeenCalledWith("pedido por voz");
    expect(mockLiveSession.sendToolResponse).toHaveBeenCalledWith({
        functionResponses: [{ id: "call-x", name: "colgar_llamada", response: { ok: true } }],
    });
});

test("si pide colgar_llamada otra persona que no la abrió ni es admin, no se cuelga y se le dice quién puede", async () => {
    const i = interaccionEnVoz();
    i.guild.members.cache.set("u-otra", {
        user: { id: "u-otra", username: "bea" },
        displayName: "bea",
        permissions: { has: () => false },
    });
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(i, { onTerminada });
    mockConnectionActual.receiver.speaking.emit("start", "u-otra");
    mockLiveSession.sendToolResponse.mockClear();

    mockLiveCallbacks.onmessage({ toolCall: { functionCalls: [{ id: "call-y", name: "colgar_llamada", args: {} }] } });

    expect(liveVoz.hayConversacionActiva(G)).toBe(true);
    expect(onTerminada).not.toHaveBeenCalled();
    expect(mockLiveSession.sendToolResponse).toHaveBeenCalledWith({
        functionResponses: [{ id: "call-y", name: "colgar_llamada", response: { error: conversacionVoz.AVISO_SOLO_OPENER } }],
    });
});

test("un admin puede colgar_llamada aunque no sea quien abrió la conversación", async () => {
    const i = interaccionEnVoz();
    i.guild.members.cache.set("u-admin", {
        user: { id: "u-admin", username: "jefa" },
        displayName: "jefa",
        permissions: { has: (p) => p === "Administrator" },
    });
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(i, { onTerminada });
    mockConnectionActual.receiver.speaking.emit("start", "u-admin");

    mockLiveCallbacks.onmessage({ toolCall: { functionCalls: [{ id: "call-z", name: "colgar_llamada", args: {} }] } });

    expect(liveVoz.hayConversacionActiva(G)).toBe(false);
    expect(onTerminada).toHaveBeenCalledWith("pedido por voz");
});

test("en tertulia colgar_llamada no cuelga porque no se sabe quién habla", async () => {
    const i = interaccionEnVoz();
    const onTerminada = jest.fn();
    await liveVoz.empezarConversacion(i, { onTerminada, tertulia: true });
    mockLiveCallbacks.onmessage({ toolCall: { functionCalls: [{ id: "call-t", name: "colgar_llamada", args: {} }] } });

    expect(liveVoz.hayConversacionActiva(G)).toBe(true);
    expect(onTerminada).not.toHaveBeenCalled();
    expect(mockLiveSession.sendToolResponse).toHaveBeenCalledWith({
        functionResponses: [{ id: "call-t", name: "colgar_llamada", response: { error: expect.stringMatching(/tertulia/) } }],
    });
});

test("modo 'solo si le llaman' (por defecto): sin decir la palabra de llamada, se ignora la respuesta de Gemini", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    mockLiveCallbacks.onmessage({ serverContent: { inputTranscription: { text: "qué tiempo hace hoy" } } });

    mockLiveCallbacks.onmessage({ data: Buffer.from("respuesta-ignorada").toString("base64") });

    expect(mockFFmpegActual.write).not.toHaveBeenCalledWith(Buffer.from("respuesta-ignorada"));
});

test("modo 'solo si le llaman': en cuanto dice 'duende' en el turno, deja pasar la respuesta", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i);
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    mockLiveCallbacks.onmessage({ serverContent: { inputTranscription: { text: "oye duende, qué tiempo hace" } } });

    mockLiveCallbacks.onmessage({ data: Buffer.from("respuesta-permitida").toString("base64") });

    expect(mockFFmpegActual.write).toHaveBeenCalledWith(Buffer.from("respuesta-permitida"));
});

test("modo 'siempre' (soloSiLeLlaman: false): contesta aunque no se diga 'duende'", async () => {
    const i = interaccionEnVoz();
    await liveVoz.empezarConversacion(i, { soloSiLeLlaman: false });
    mockConnectionActual.receiver.speaking.emit("start", i.user.id);
    mockLiveCallbacks.onmessage({ serverContent: { inputTranscription: { text: "qué tal" } } });

    mockLiveCallbacks.onmessage({ data: Buffer.from("respuesta").toString("base64") });

    expect(mockFFmpegActual.write).toHaveBeenCalledWith(Buffer.from("respuesta"));
});

test("DUENDE_TOOL_EXECUTORS sigue teniendo consultar_saldo (si cambia de nombre, este test avisa)", () => {
    expect(typeof DUENDE_TOOL_EXECUTORS.consultar_saldo).toBe("function");
});
