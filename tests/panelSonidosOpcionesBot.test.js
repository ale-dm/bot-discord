// 🤖 Que venga el bot en ⚙️ Opciones (#653): visibilidad, entrada como /conectar, permisos, guardia y doble pulsación.
const { ButtonStyle, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const presencia = require("../src/systems/presencia");
const conectarVoz = require("../src/systems/conectarVoz");
const registro = require("../src/panelSonidos/registro");
const menu = require("../src/panelSonidos/opciones/menu");
const enrutador = require("../src/panelSonidos/enrutador");
const { FLAG_V2 } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-bot";
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));
const ids = (payload) => botones(payload).map((b) => b.custom_id);

function interaccion(customId = "", extra = {}) {
    const permisos = extra.permisos ?? { has: (p) => Boolean(extra.admin && p === "Administrator") };
    return {
        guildId: extra.guildId ?? G,
        channelId: extra.channelId ?? "c1",
        customId,
        user: { id: extra.userId ?? "u1", username: "ana", globalName: "Ana" },
        member: {
            displayName: "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []) },
            permissions: permisos,
        },
        memberPermissions: permisos,
        guild: { members: { me: { voice: { channelId: extra.canalBot ?? null } } } },
        channel: { send: jest.fn(async () => {}) },
        message: { id: "m1" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
    };
}

const presenciaFake = (valor = null) => ({
    actual: () => valor,
    avisoGuardia: presencia.avisoGuardia,
});
const depsBase = (extra = {}) => ({
    presencia: presenciaFake(extra.estado ?? null),
    ajustes: { categorias: () => [] },
    sonidos: { volumenGeneral: () => 1 },
    conectarVoz: extra.conectarVoz ?? conectarFake,
    ...extra,
});
const conectarFake = { ...conectarVoz, entrar: jest.fn() };

beforeEach(() => {
    conectarFake.entrar = jest.fn();
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM panel_sonidos").run();
    guildSettings.invalidarAjustes(G);
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => jest.restoreAllMocks());

describe("botón 🤖 Que venga el bot en ⚙️ Opciones (#653)", () => {
    test("solo aparece si estás en un canal de voz, el bot no está en él y no hay guardia", () => {
        const sinCanal = menu.pantallaMenu(G, { vista: {}, userId: "u1" }, depsBase({ estado: { canalId: "v2", canalNombre: "Voz 2" } }));
        expect(ids(sinCanal)).not.toContain("snd_op_bot");

        const otroCanal = menu.pantallaMenu(
            G,
            { vista: {}, userId: "u1", canalVozId: "v1" },
            depsBase({ estado: { canalId: "v2", canalNombre: "Voz 2" } }),
        );
        const boton = botones(otroCanal).find((b) => b.custom_id === "snd_op_bot");
        expect(boton).toMatchObject({ label: "🤖 Que venga el bot", style: ButtonStyle.Secondary });
        expect(contarLimites(otroCanal).componentes).toBe(32);

        const mismoCanal = menu.pantallaMenu(
            G,
            { vista: {}, userId: "u1", canalVozId: "v1" },
            depsBase({ estado: { canalId: "v1", canalNombre: "Voz 1" } }),
        );
        expect(ids(mismoCanal)).not.toContain("snd_op_bot");

        const guardia = menu.pantallaMenu(
            G,
            { vista: {}, userId: "u1", canalVozId: "v1" },
            depsBase({ estado: { canalId: "g1", canalNombre: "Guardia", guardia: { porUserId: "u9", desde: 1 } } }),
        );
        expect(ids(guardia)).not.toContain("snd_op_bot");
    });

    test("al pulsarlo entra en tu canal con la duración de /conectar, aviso de salida y repinta el menú", async () => {
        let estado = { canalId: "v2", canalNombre: "Voz 2" };
        const presenciaLocal = { actual: () => estado, avisoGuardia: presencia.avisoGuardia };
        conectarFake.entrar.mockImplementation(async () => {
            estado = { canalId: "v1", canalNombre: "Voz de Ana" };
            return { ok: true, expira: Date.now() + 30 * 60 * 1000, canal: "Voz de Ana" };
        });
        const deps = { ...depsBase(), presencia: presenciaLocal };
        const i = interaccion("snd_op_bot", { voz: "v1", canalBot: "v2" });
        await enrutador.manejar({}, i, deps);
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(conectarFake.entrar).toHaveBeenCalledTimes(1);
        const [canal, opciones] = conectarFake.entrar.mock.calls[0];
        expect(canal.id).toBe("v1");
        expect(opciones.minutos).toBe(30);
        expect(typeof opciones.alAvisar).toBe("function");
        await opciones.alAvisar({ canalNombre: "Voz de Ana", minutos: 5 });
        expect(i.channel.send).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringMatching(/Voz de Ana/) }));
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload.attachments).toEqual([]);
        expect(textos(payload)[0]).toContain("Canal: **Voz de Ana**");
        expect(ids(payload)).not.toContain("snd_op_bot");
    });

    test("con guardia activa no la mueve y avisa", async () => {
        const deps = depsBase({ estado: { canalId: "g1", canalNombre: "Guardia", guardia: { porUserId: "u9", desde: 1 } } });
        const i = interaccion("snd_op_bot", { voz: "v1" });
        await menu.manejar({}, i, deps);
        expect(i.reply.mock.calls[0][0].content).toMatch(/de guardia/);
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(conectarFake.entrar).not.toHaveBeenCalled();
    });

    test("el handler vuelve a mirar si sigues en voz y si el bot ya está en tu canal", async () => {
        const deps = depsBase({ estado: { canalId: "v1", canalNombre: "Voz 1" } });
        const yaEsta = interaccion("snd_op_bot", { voz: "v1", canalBot: "v1" });
        await menu.manejar({}, yaEsta, deps);
        expect(yaEsta.reply.mock.calls[0][0].content).toMatch(/Ya estoy en tu canal/);
        expect(yaEsta.deferUpdate).not.toHaveBeenCalled();

        const sinVoz = interaccion("snd_op_bot");
        await menu.manejar({}, sinVoz, deps);
        expect(sinVoz.reply.mock.calls[0][0].content).toMatch(/Entra a un canal de voz/);
        expect(sinVoz.deferUpdate).not.toHaveBeenCalled();
        expect(conectarFake.entrar).not.toHaveBeenCalled();
    });

    test("no se salta el ACL de /conectar ni el modo mantenimiento", async () => {
        guildSettings.setCommandAcl(G, "conectar", { enabled: true, allowedRoles: ["r1"] });
        const sinRol = interaccion("snd_op_bot", { voz: "v1" });
        await menu.manejar({}, sinRol, depsBase({ estado: { canalId: "v2", canalNombre: "Voz 2" } }));
        expect(sinRol.reply.mock.calls[0][0]).toMatchObject({
            flags: MessageFlags.Ephemeral,
            content: expect.stringMatching(/roles permitidos/),
        });
        expect(conectarFake.entrar).not.toHaveBeenCalled();

        guildSettings.setCommandAcl(G, "conectar", { allowedRoles: [] });
        guildSettings.setSetting(G, "mantenimiento.activo", true);
        const enMantenimiento = interaccion("snd_op_bot", { voz: "v1" });
        await menu.manejar({}, enMantenimiento, depsBase({ estado: { canalId: "v2", canalNombre: "Voz 2" } }));
        expect(enMantenimiento.reply.mock.calls[0][0].content).toMatch(/mantenimiento/);
        expect(conectarFake.entrar).not.toHaveBeenCalled();
    });

    test("si no puede entrar lo dice y la presencia anterior sigue", async () => {
        const estado = { canalId: "v2", canalNombre: "Voz 2" };
        conectarFake.entrar.mockResolvedValue({
            ok: false,
            motivo: "Me faltan permisos para entrar a ese canal o hablar en él.",
        });
        const deps = depsBase({ estado });
        const i = interaccion("snd_op_bot", { voz: "v1", canalBot: "v2" });
        await menu.manejar({}, i, deps);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(textos(payload)[0]).toContain("Me faltan permisos para entrar a ese canal");
        expect(textos(payload)[0]).toContain("Canal: **Voz 2**");
        expect(ids(payload)).toContain("snd_op_bot");
        expect(deps.presencia.actual()).toBe(estado);
    });

    test("dos pulsaciones seguidas solo entran una vez y la segunda avisa", async () => {
        let estado = { canalId: "v2", canalNombre: "Voz 2" };
        let resolver;
        const presenciaLocal = { actual: () => estado, avisoGuardia: presencia.avisoGuardia };
        conectarFake.entrar.mockImplementation(
            () =>
                new Promise((res) => {
                    resolver = res;
                }),
        );
        const deps = { ...depsBase(), presencia: presenciaLocal };
        const primera = interaccion("snd_op_bot", { voz: "v1" });
        const segunda = interaccion("snd_op_bot", { voz: "v1" });
        const p1 = menu.manejar({}, primera, deps);
        await new Promise((r) => setImmediate(r));
        await menu.manejar({}, segunda, deps);
        expect(segunda.reply.mock.calls[0][0].content).toMatch(/entrando/);
        expect(conectarFake.entrar).toHaveBeenCalledTimes(1);
        estado = { canalId: "v1", canalNombre: "Voz de Ana" };
        resolver({ ok: true, expira: Date.now() + 30 * 60 * 1000, canal: "Voz de Ana" });
        await p1;
        expect(conectarFake.entrar).toHaveBeenCalledTimes(1);
    });
});
