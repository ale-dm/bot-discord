// 👂 Escuchar → 🔌 Salir → 👂 Escuchar (#971): con el STT real y @discordjs/voice simulado, cerrar la conexión
// avisa del abandono, libera la sesión y una escucha nueva vuelve a funcionar sin listeners duplicados.
let mockConexionActual = null;
const mockConexiones = [];

jest.mock("@discordjs/voice", () => ({
    ...jest.requireActual("@discordjs/voice"),
    getVoiceConnection: jest.fn(() => mockConexionActual),
    joinVoiceChannel: jest.fn((opciones) => {
        const { EventEmitter: Emisor } = require("events");
        const conexion = new Emisor();
        conexion.joinConfig = opciones;
        conexion.receiver = { speaking: new Emisor(), subscribe: jest.fn(), _recordingUsers: undefined };
        conexion.destroy = jest.fn(() => {
            if (conexion._destruida) return;
            conexion._destruida = true;
            if (mockConexionActual === conexion) mockConexionActual = null;
            conexion.emit("destroyed");
        });
        mockConexiones.push(conexion);
        mockConexionActual = conexion;
        return conexion;
    }),
    entersState: jest.fn(async () => {}),
}));

const voice = require("@discordjs/voice");
const db = require("../src/core/db");
const presencia = require("../src/systems/presencia");
const escucharVoz = require("../src/systems/escucharVoz");
const voz = require("../src/commands/voz/voz");

const G = "g-escuchar-salir";
const EFIMERO = 64;

function canalVoz(id = "v1") {
    const guild = {
        id: G,
        voiceAdapterCreator: () => ({}),
        members: {
            me: { id: "bot", voice: { channelId: null } },
            cache: new Map(),
            fetch: jest.fn(async (userId) => (userId === "ana" ? { id: "ana", voice: { channelId: id } } : null)),
        },
        channels: { fetch: jest.fn(async () => canal), cache: new Map() },
    };
    const canal = {
        id,
        name: `Voz ${id}`,
        isVoiceBased: () => true,
        guild,
        members: new Map([["ana", { id: "ana", user: { id: "ana", bot: false } }]]),
        permissionsFor: () => ({ has: (perm) => ["Connect", "Speak"].includes(perm) }),
    };
    return canal;
}

function interaccion(customId) {
    const canal = canalVoz();
    const guild = canal.guild;
    const canalTexto = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
    return {
        client: { guilds: { fetch: jest.fn(async () => guild) } },
        guildId: G,
        guild,
        channelId: canalTexto.id,
        channel: canalTexto,
        customId,
        user: { id: "ana", username: "ana", tag: "ana#0001" },
        member: {
            id: "ana",
            displayName: "ana",
            voice: { channel: canal },
            permissions: { has: () => false },
            roles: { cache: new Map() },
        },
        memberPermissions: { has: () => false },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    };
}

const asentar = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
    process.env.STT_LISTEN_TIMEOUT_MS = "5000";
    mockConexiones.length = 0;
    mockConexionActual = null;
    jest.clearAllMocks();
    escucharVoz._reiniciar();
    presencia.desconectar(G);
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
});

afterEach(() => {
    for (const conexion of mockConexiones) conexion.destroy();
    escucharVoz._reiniciar();
    presencia.desconectar(G);
    delete process.env.STT_LISTEN_TIMEOUT_MS;
    jest.restoreAllMocks();
});

test("Conversación, Colgar, Salir y volver a Conversación funciona sin listeners duplicados", async () => {
    const entrar = interaccion("voz_entrar");
    await voz.handleButton({}, entrar);
    expect(entrar.editReply.mock.calls[0][0].content).toMatch(/Conectado a \*\*Voz v1\*\*/);
    expect(mockConexiones).toHaveLength(1);
    const conexion = mockConexiones[0];

    const primera = interaccion("voz_escuchar");
    await voz.handleButton({}, primera);
    expect(primera.reply.mock.calls[0][0]).toEqual({
        content: expect.stringMatching(/💬 Conversación por turnos empezada: escucho a \*\*ana\*\*/),
        flags: EFIMERO,
    });
    await asentar();
    expect(mockConexiones).toHaveLength(1);
    expect(conexion.receiver.speaking.listenerCount("start")).toBe(1);
    expect(escucharVoz.estaEscuchando(G)).toBe(true);

    const colgar = interaccion("voz_conversacion");
    await voz.handleButton({}, colgar);
    expect(colgar.reply).toHaveBeenCalledWith(expect.objectContaining({ content: "🔴 Conversación terminada.", flags: EFIMERO }));
    await asentar();
    expect(conexion.receiver.speaking.listenerCount("start")).toBe(0);
    expect(escucharVoz.estaEscuchando(G)).toBe(false);
    expect(conexion.destroy).not.toHaveBeenCalled(); // la conexión es de la presencia de /voz

    const salir = interaccion("voz_salir");
    await voz.handleButton({}, salir);
    expect(salir.reply).toHaveBeenCalledWith(expect.objectContaining({ content: "🔌 Me he salido del canal.", flags: EFIMERO }));
    expect(conexion.destroy).toHaveBeenCalled();
    await asentar();

    const segunda = interaccion("voz_escuchar");
    await voz.handleButton({}, segunda);
    expect(segunda.reply.mock.calls[0][0].content).toContain("💬 Conversación por turnos empezada: escucho a **ana**");
    await asentar();
    expect(mockConexiones).toHaveLength(2);
    expect(mockConexiones[1].receiver.speaking.listenerCount("start")).toBe(1);
    expect(escucharVoz.estaEscuchando(G)).toBe(true);
    expect(voice.joinVoiceChannel).toHaveBeenCalledTimes(2);
});
