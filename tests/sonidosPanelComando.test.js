// 🔊 /sonidos (#891): comando público que abre el panel nuevo en Components V2 y atiende los ids nuevos y clásicos.
const db = require("../src/core/db");
const sonidos = require("../src/commands/voz/sonidos");
const registro = require("../src/panelSonidos/registro");
const enrutador = require("../src/panelSonidos/enrutador");
const antiguos = require("../src/panelSonidos/antiguos");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-comando-sonidos";

function interaccion({ admin = false } = {}) {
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

describe("/sonidos (#891)", () => {
    test("definición: público, descripción del panel y prefijos nuevos y clásicos con acl de sonidos", () => {
        const data = sonidos.data.toJSON();
        expect(data.name).toBe("sonidos");
        expect(data.description).toBe("🔊 Panel de sonidos: pulsa uno y el bot lo reproduce");
        expect(data.default_member_permissions).toBeUndefined();
        expect(sonidos.componentHandlers).toEqual([
            expect.objectContaining({ types: ["button", "stringSelect"], prefixes: ["snd_"], method: "handleComponent", acl: "sonidos" }),
            expect.objectContaining({ types: ["modal"], prefixes: ["snd_modal_"], method: "handleComponent", acl: "sonidos" }),
            expect.objectContaining({ types: ["button", "stringSelect"], prefixes: ["sonido_"], method: "handleAntiguo", acl: "sonidos" }),
            expect.objectContaining({ types: ["modal"], prefixes: ["sonido_modal_"], method: "handleAntiguo", acl: "sonidos" }),
        ]);
    });

    test("un no admin recibe el panel V2 y queda registrado en el canal", async () => {
        const i = interaccion({ admin: false });
        await sonidos.run({}, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(registro.delCanal("c1")).toMatchObject({ guildId: G, mensajeId: "m1", pagina: 0, categoria: "", orden: "nombre" });
    });

    test("handleComponent delega en el enrutador", async () => {
        const espia = jest.spyOn(enrutador, "manejar").mockResolvedValue("ok");
        const i = interaccion();
        expect(await sonidos.handleComponent({}, i)).toBe("ok");
        expect(espia).toHaveBeenCalledWith({}, i);
    });

    test("handleAntiguo delega en los ids antiguos", async () => {
        const espia = jest.spyOn(antiguos, "manejar").mockResolvedValue("ok");
        const i = interaccion();
        expect(await sonidos.handleAntiguo({}, i)).toBe("ok");
        expect(espia).toHaveBeenCalledWith(i);
    });
});
