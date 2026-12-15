// 🔊 /sonidos2 (#858): comando provisional solo para admins y su prefijo snd_.
const db = require("../src/core/db");
const sonidos2 = require("../src/commands/voz/sonidos2");
const registro = require("../src/panelSonidos/registro");
const enrutador = require("../src/panelSonidos/enrutador");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-comando-sonidos2";

function interaccion({ admin = true } = {}) {
    const permisos = { has: (p) => admin && p === "Administrator" };
    return {
        guildId: G,
        user: { id: "u1", username: "ana" },
        member: { permissions: permisos, roles: { cache: new Set() } },
        memberPermissions: permisos,
        reply: jest.fn(async () => {}),
        fetchReply: jest.fn(async () => ({ id: "m1", channelId: "c1", flags: { has: () => false } })),
        channel: { messages: { delete: jest.fn(async () => {}) } },
    };
}

beforeEach(() => {
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM sonidos").run();
});

afterEach(() => jest.restoreAllMocks());

describe("/sonidos2 (#858)", () => {
    test("definición: solo admins, descripción en pruebas y prefijo snd_ con acl de sonidos", () => {
        const data = sonidos2.data.toJSON();
        expect(data.name).toBe("sonidos2");
        expect(data.description).toBe("🔊 (en pruebas) Panel de sonidos nuevo, solo admins");
        expect(data.default_member_permissions).toBe("8");
        expect(sonidos2.componentHandlers).toEqual([
            expect.objectContaining({ types: ["button", "stringSelect"], prefixes: ["snd_"], method: "handleComponent", acl: "sonidos" }),
            expect.objectContaining({ types: ["modal"], prefixes: ["snd_modal_"], method: "handleComponent", acl: "sonidos" }),
        ]);
    });

    test("un no admin recibe aviso privado y no publica el panel", async () => {
        const i = interaccion({ admin: false });
        await sonidos2.run({}, i);
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: "🔒 Solo los administradores pueden usar /sonidos2.",
            flags: 64,
        });
        expect(registro.delCanal("c1")).toBeNull();
    });

    test("un admin publica el panel V2 y queda registrado en el canal", async () => {
        const i = interaccion();
        await sonidos2.run({}, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(registro.delCanal("c1")).toMatchObject({ guildId: G, mensajeId: "m1", pagina: 0, categoria: "", orden: "nombre" });
    });

    test("handleComponent delega en el enrutador", async () => {
        const espia = jest.spyOn(enrutador, "manejar").mockResolvedValue("ok");
        const i = interaccion();
        expect(await sonidos2.handleComponent({}, i)).toBe("ok");
        expect(espia).toHaveBeenCalledWith({}, i);
    });
});
