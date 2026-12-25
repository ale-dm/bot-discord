// 🛡️ /guardia (#933): poner y quitar la guardia con las mismas reglas que el botón de /duende: ventaja de nivel 20,
// solo quien la puso o un admin la mueve o la quita, y dos veces seguidas no falla ni duplica. BD en memoria; la voz se
// simula con jest.mock de @discordjs/voice (no se conecta nada).
process.env.DATA_DIR = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "el-duende-guardia-cmd-"));
process.env.GOOGLE_API_KEY = "clave-de-prueba";

const conexiones = [];
jest.mock("@discordjs/voice", () => ({
    ...jest.requireActual("@discordjs/voice"),
    joinVoiceChannel: jest.fn(() => {
        const c = new (require("events").EventEmitter)();
        c.destroy = jest.fn(() => c.emit("destroyed"));
        conexiones.push(c);
        return c;
    }),
    entersState: jest.fn(async () => {}),
}));

const { MessageFlags } = require("discord.js");
const comando = require("../src/commands/voz/guardia");
const presencia = require("../src/systems/presencia");
const guardia = require("../src/systems/guardia");
const db = require("../src/core/db");

const G = "g-guardia-cmd";
const guild = {
    id: G,
    voiceAdapterCreator: () => {},
    members: { me: {} },
    channels: { fetch: async (id) => canales.get(id) ?? null },
};
const canalVoz = (id, permisos = true) => ({
    id,
    name: `Voz ${id}`,
    guild,
    isVoiceBased: () => true,
    permissionsFor: () => (permisos ? { has: () => true } : null),
});
const canales = new Map([
    ["v1", canalVoz("v1")],
    ["v2", canalVoz("v2")],
    ["v-cerrado", canalVoz("v-cerrado", false)],
]);

function interaccion({ sub, userId = "ana", admin = false, enCanal = null, canal = null } = {}) {
    return {
        guildId: G,
        guild,
        channelId: "texto-1",
        user: { id: userId, username: userId, tag: userId },
        member: { permissions: { has: () => admin }, voice: { channel: enCanal ? canales.get(enCanal) : null } },
        options: {
            getSubcommand: () => sub,
            getChannel: (nombre) => (nombre === "canal" && canal ? canales.get(canal) : null),
        },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
    };
}
const fila = () => db.prepare("SELECT * FROM guardia_voz WHERE guildId = ?").get(G);
const conNivel = (userId, nivel) =>
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G, userId, nivel);
const ejecutar = (opciones) => {
    const i = interaccion(opciones);
    return comando.run(null, i).then(() => i);
};

beforeEach(() => {
    presencia.desconectar(G);
    db.prepare("DELETE FROM guardia_voz").run();
    conexiones.length = 0;
    conNivel("ana", 20);
    conNivel("luis", 20);
});
afterEach(() => jest.clearAllMocks());

describe("/guardia poner", () => {
    test("sin canal entra al canal de voz de quien lo pide y responde en privado", async () => {
        const i = await ejecutar({ sub: "poner", enCanal: "v1" });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: MessageFlags.Ephemeral });
        expect(i.editReply.mock.calls[0][0]).toMatch(/De guardia en \*\*Voz v1\*\*/);
        expect(guardia.actual(G)).toMatchObject({ canalId: "v1", porUserId: "ana" });
        expect(fila()).toMatchObject({ canalId: "v1", porUserId: "ana" });
    });

    test("con la opción canal entra al canal indicado aunque esté en otro", async () => {
        const i = await ejecutar({ sub: "poner", enCanal: "v1", canal: "v2" });
        expect(i.editReply.mock.calls[0][0]).toMatch(/De guardia en \*\*Voz v2\*\*/);
        expect(fila()).toMatchObject({ canalId: "v2" });
    });

    test("sin canal y sin estar en un canal de voz lo dice y no conecta", async () => {
        const i = await ejecutar({ sub: "poner" });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/Entra en un canal de voz/),
        });
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();
    });

    test("sin el nivel 20 no lo pone y lo dice en privado", async () => {
        conNivel("luis", 19);
        const i = await ejecutar({ sub: "poner", userId: "luis", enCanal: "v1" });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/nivel 20/),
        });
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();
    });

    test("si faltan permisos de Conectar o Hablar, avisa y no guarda nada", async () => {
        const i = await ejecutar({ sub: "poner", canal: "v-cerrado" });
        expect(i.editReply.mock.calls[0][0]).toMatch(/Me faltan permisos/);
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();
    });

    test("dos veces seguidas en el mismo canal no vuelve a conectar y avisa de que ya está", async () => {
        await ejecutar({ sub: "poner", enCanal: "v1" });
        const segunda = await ejecutar({ sub: "poner", enCanal: "v1" });
        expect(segunda.editReply.mock.calls[0][0]).toMatch(/Ya estoy de guardia en \*\*Voz v1\*\*/);
        expect(conexiones).toHaveLength(1);
        expect(conexiones[0].destroy).not.toHaveBeenCalled();
        expect(fila()).toMatchObject({ canalId: "v1", porUserId: "ana" });
    });

    test("otra persona no puede mover la guardia de quien la puso; un admin sí", async () => {
        await ejecutar({ sub: "poner", userId: "ana", enCanal: "v1" });
        const luis = await ejecutar({ sub: "poner", userId: "luis", enCanal: "v2" });
        expect(luis.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/Solo quien puso la guardia/),
        });
        expect(guardia.actual(G).canalId).toBe("v1");

        const admin = await ejecutar({ sub: "poner", userId: "jefa", admin: true, enCanal: "v2" });
        expect(admin.editReply.mock.calls[0][0]).toMatch(/De guardia en \*\*Voz v2\*\*/);
        expect(guardia.actual(G)).toMatchObject({ canalId: "v2", porUserId: "jefa" });
    });
});

describe("/guardia quitar", () => {
    test("quien la puso la quita: sale del canal, borra el registro y avisa en privado", async () => {
        await ejecutar({ sub: "poner", userId: "ana", enCanal: "v1" });
        const i = await ejecutar({ sub: "quitar", userId: "ana" });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/He dejado la guardia/),
        });
        expect(conexiones[0].destroy).toHaveBeenCalled();
        expect(guardia.actual(G)).toBeNull();
        expect(fila()).toBeUndefined();
    });

    test("otra persona no puede quitarla; sigue puesta", async () => {
        await ejecutar({ sub: "poner", userId: "ana", enCanal: "v1" });
        const i = await ejecutar({ sub: "quitar", userId: "luis" });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/Solo quien puso la guardia/),
        });
        expect(conexiones[0].destroy).not.toHaveBeenCalled();
        expect(guardia.actual(G)).not.toBeNull();
    });

    test("un admin la puede quitar", async () => {
        await ejecutar({ sub: "poner", userId: "ana", enCanal: "v1" });
        const i = await ejecutar({ sub: "quitar", userId: "jefa", admin: true });
        expect(i.reply.mock.calls[0][0].content).toMatch(/He dejado la guardia/);
        expect(guardia.actual(G)).toBeNull();
    });

    test("dos veces seguidas: la segunda dice que no hay guardia", async () => {
        await ejecutar({ sub: "poner", enCanal: "v1" });
        await ejecutar({ sub: "quitar" });
        const segunda = await ejecutar({ sub: "quitar" });
        expect(segunda.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/no estoy de guardia/),
        });
        expect(fila()).toBeUndefined();
    });

    test("quien la puso la puede quitar aunque ya no tenga el nivel 20", async () => {
        await ejecutar({ sub: "poner", userId: "ana", enCanal: "v1" });
        conNivel("ana", 1);
        const i = await ejecutar({ sub: "quitar", userId: "ana" });
        expect(i.reply.mock.calls[0][0].content).toMatch(/He dejado la guardia/);
        expect(guardia.actual(G)).toBeNull();
    });
});
