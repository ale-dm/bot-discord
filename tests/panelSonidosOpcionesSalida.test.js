// 🚪 Mi salida en el panel nuevo (#854): pantalla V2, elegir/quitar/paginar, permisos y enrutado.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const salidaSistema = require("../src/systems/sonidos/salida");
const enrutador = require("../src/panelSonidos/enrutador");
const opcionesSalida = require("../src/panelSonidos/opciones/salida");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-salida";
const OTRO = "g-op-salida-otro";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const EFIMERO = MessageFlags.Ephemeral;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const controles = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2 || c.type === 3));
const ids = (payload) => controles(payload).map((c) => c.custom_id);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));

function interaccion(customId = "", extra = {}) {
    const userId = extra.userId ?? "u1";
    return {
        guildId: extra.guildId === undefined ? G : extra.guildId,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: "ana" },
        member: {
            id: userId,
            displayName: "Ana",
            roles: { cache: new Set(extra.roles ?? []) },
        },
        values: extra.values ?? [],
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
}

const nuevo = (nombre, guildId = G) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(guildId, nombre)
        .lastInsertRowid;

function esperarV2(payload) {
    expect(payload.flags).toBe(PRIVADO);
    expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    expect(json(payload).components[0]).toMatchObject({ type: 17, accent_color: COLOR_AZUL });
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
}

beforeEach(() => {
    for (const guildId of [G, OTRO]) {
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(guildId);
        db.prepare("DELETE FROM sonido_salida WHERE guildId = ?").run(guildId);
        db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(guildId);
    }
    salidaSistema._reiniciar();
});

afterEach(() => jest.restoreAllMocks());

describe("vista de Mi salida en V2 (#854)", () => {
    test("sin sonidos usables es un V2 privado de 4 componentes con Volver y el texto vacío", () => {
        const p = opcionesSalida.pantallaSalida(G, { id: "u1", roles: { cache: new Set() } });
        esperarV2(p);
        expect(contarLimites(p).componentes).toBe(4);
        expect(textos(p)[0]).toContain("🚪 **Tu sonido de salida**: ninguno.");
        expect(textos(p)[0]).toContain("Suena cuando sales del canal de voz en el que está el bot");
        expect(textos(p)[0]).toContain("Todavía no hay sonidos para elegir.");
        expect(ids(p)).toEqual(["snd_op_volver"]);
        expect(botones(p)[0].label).toBe("↩️ Volver");
    });

    test("con 25+ sonidos y uno elegido pagina de 25 en 25, limita a 12 componentes y usa los ids de salida", () => {
        for (let i = 0; i < 30; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
        const primero = sonidos.listar(G)[0];
        salidaSistema.elegir(G, "u1", primero.id);
        const miembro = { id: "u1", roles: { cache: new Set() } };
        const p = opcionesSalida.pantallaSalida(G, miembro, 0);
        esperarV2(p);
        const selector = controles(p).find((c) => c.type === 3);
        expect(selector.options).toHaveLength(25);
        expect(selector.options.every((o) => o.label.length <= 100)).toBe(true);
        expect(botones(p).find((b) => b.custom_id === "snd_op_salida_quitar").label).toBe("Quitar");
        expect(ids(p)).toEqual(
            expect.arrayContaining(["snd_op_salida_select", "snd_op_salida_p_-1", "snd_op_salida_p_info", "snd_op_salida_p_1"]),
        );
        expect(contarLimites(p).componentes).toBe(12);
        expect(contarLimites(p).componentes).toBeLessThanOrEqual(40);
        expect(contarLimites(p).caracteres).toBeLessThanOrEqual(4000);
        expect(contarLimites(p).caracteresEtiquetas).toBeLessThanOrEqual(4000);

        const p2 = opcionesSalida.pantallaSalida(G, miembro, 1);
        const selector2 = controles(p2).find((c) => c.type === 3);
        expect(selector2.options).toHaveLength(5);
        expect(selector2.options[0].value).toBe(String(sonidos.listar(G)[25].id));
    });
});

describe("acciones de Mi salida en V2 (#854)", () => {
    test("el menú tiene Mi salida y abrir, elegir y quitar guardan y borran la salida en el mismo mensaje", async () => {
        const id = nuevo("Adiós");
        const abrir = interaccion("snd_op_salida");
        await enrutador.manejar({}, abrir);
        esperarV2(abrir.update.mock.calls[0][0]);
        expect(textos(abrir.update.mock.calls[0][0])[0]).toContain("🚪 **Tu sonido de salida**: ninguno.");

        const elegir = interaccion("snd_op_salida_select", { values: [String(id)] });
        await enrutador.manejar({}, elegir);
        expect(salidaSistema.actual(G, "u1").id).toBe(id);
        const payload = elegir.update.mock.calls[0][0];
        esperarV2(payload);
        expect(textos(payload)[0]).toContain("**Adiós**");
        expect(contarLimites(payload).componentes).toBe(8);

        const quitar = interaccion("snd_op_salida_quitar");
        await enrutador.manejar({}, quitar);
        expect(salidaSistema.actual(G, "u1")).toBeNull();
        const tras = quitar.update.mock.calls[0][0];
        esperarV2(tras);
        expect(textos(tras)[0]).toContain("ninguno");
        expect(ids(tras)).not.toContain("snd_op_salida_quitar");
    });

    test("un sonido sin permiso, inexistente o de otro servidor no cambia la salida", async () => {
        const bueno = nuevo("Bueno");
        const privado = nuevo("Privado");
        ajustes.fijarRoles(privado, ["r1"]);
        const ajeno = nuevo("Ajeno", OTRO);
        salidaSistema.elegir(G, "u1", bueno);
        for (const value of [String(privado), "999999", String(ajeno)]) {
            const i = interaccion("snd_op_salida_select", { values: [value] });
            await enrutador.manejar({}, i);
            expect(salidaSistema.actual(G, "u1").id).toBe(bueno);
            esperarV2(i.update.mock.calls[0][0]);
        }
    });

    test("pasar de página muestra los siguientes 25 y un id ajeno no toca la salida de otra persona", async () => {
        const idsCreados = Array.from({ length: 27 }, (_, i) => nuevo(`Sonido ${String(i).padStart(2, "0")}`));
        const pagina = interaccion("snd_op_salida_p_1");
        await enrutador.manejar({}, pagina);
        const payload = pagina.update.mock.calls[0][0];
        const selector = controles(payload).find((c) => c.type === 3);
        expect(selector.options).toHaveLength(2);

        const deUno = interaccion("snd_op_salida_select", { values: [String(idsCreados[0])], userId: "u2" });
        await enrutador.manejar({}, deUno);
        expect(salidaSistema.actual(G, "u2").id).toBe(idsCreados[0]);
        expect(salidaSistema.actual(G, "u1")).toBeNull();
    });

    test("ids desconocidos o sin servidor avisan en privado con el panel antiguo", async () => {
        for (const [customId, extra] of [
            ["snd_op_salida_inventado", {}],
            ["snd_op_salida_p_info", {}],
            ["snd_op_salida", { guildId: null }],
        ]) {
            const i = interaccion(customId, extra);
            await enrutador.manejar({}, i);
            expect(i.reply.mock.calls[0][0]).toEqual({ content: PANEL_ANTIGUO, flags: EFIMERO });
        }
    });
});
