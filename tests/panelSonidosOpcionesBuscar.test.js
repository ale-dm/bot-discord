// 🔍 Buscar sonido en ⚙️ Opciones (#853): búsqueda sin mayúsculas ni acentos, roles, 15 resultados y V2.
const { ButtonStyle, ComponentType, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const registro = require("../src/panelSonidos/registro");
const enrutador = require("../src/panelSonidos/enrutador");
const buscar = require("../src/panelSonidos/opciones/buscar");
const { pantallaMenu } = require("../src/panelSonidos/opciones/menu");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-buscar";
const OTRO = "g-op-buscar-otro";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const EFIMERO = MessageFlags.Ephemeral;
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
const headers = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .map((f) => f.components.length);
const ids = (payload) => botones(payload).map((b) => b.custom_id);

function nuevo(nombre, { categoria = null, guildId = G } = {}) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)")
        .run(guildId, nombre).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(guildId, id, categoria);
    return id;
}

function interaccion(customId = "", extra = {}) {
    const userId = extra.userId ?? "u1";
    return {
        guildId: extra.guildId === undefined ? G : extra.guildId,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            id: userId,
            displayName: extra.nombre ?? "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []) },
        },
        message: { id: extra.mensajeId ?? "m1" },
        values: extra.values ?? [],
        fields: { getTextInputValue: (id) => extra.campos?.[id] ?? "" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "aviso" })),
        showModal: jest.fn(async () => {}),
    };
}

function esperarV2(payload, componentes) {
    expect(payload.flags).toBe(PRIVADO);
    expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    expect(json(payload).components[0]).toMatchObject({ type: ComponentType.Container, accent_color: COLOR_AZUL });
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
    expect(contarLimites(payload).componentes).toBe(componentes);
    expect(contarLimites(payload).componentes).toBeLessThanOrEqual(40);
    expect(contarLimites(payload).caracteres).toBeLessThanOrEqual(4000);
    expect(contarLimites(payload).caracteresEtiquetas).toBeLessThanOrEqual(4000);
}

beforeEach(() => {
    for (const guildId of [G, OTRO]) {
        db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(guildId);
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(guildId);
    }
    db.prepare("DELETE FROM panel_sonidos").run();
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => jest.restoreAllMocks());

describe("búsqueda de sonidos en ⚙️ Opciones (#853)", () => {
    test("ignora mayúsculas y acentos y busca en el nombre y en la categoría", () => {
        const escayola = nuevo("Escayola");
        const silbato = nuevo("Silbato", { categoria: "Deportes" });
        nuevo("Escayola de fuera", { guildId: OTRO });
        const miembro = { roles: { cache: new Set() } };

        expect(buscar.normalizar("ESCÁYOLA")).toBe("escayola");
        expect(buscar.buscar(G, miembro, "esc").resultados.map((s) => s.id)).toEqual([escayola]);
        expect(buscar.buscar(G, miembro, "ESCÁYOLA").resultados.map((s) => s.id)).toEqual([escayola]);
        expect(buscar.buscar(G, miembro, "DEPÓRT").resultados.map((s) => s.id)).toEqual([silbato]);
        expect(buscar.buscar(G, miembro, "   ")).toEqual({ total: 0, resultados: [] });
    });

    test("solo salen los sonidos que quien busca puede usar por roles", () => {
        const libre = nuevo("Escayola");
        const privado = nuevo("Escayola secreta");
        ajustes.fijarRoles(privado, ["r1"]);
        const sinRol = { roles: { cache: new Set() } };
        const conRol = { roles: { cache: new Set(["r1"]) } };

        expect(buscar.buscar(G, sinRol, "escayola").resultados.map((s) => s.id)).toEqual([libre]);
        expect(buscar.buscar(G, conRol, "escayola").resultados.map((s) => s.id)).toEqual([libre, privado]);
    });

    test("con más de 15 coincidencias muestra 15, tres filas y avisa de que afine", () => {
        for (let i = 0; i < 17; i++) nuevo(`Campana ${String(i).padStart(2, "0")}`);
        const miembro = { roles: { cache: new Set() } };
        expect(buscar.buscar(G, miembro, "campana").total).toBe(17);

        const p = buscar.pantallaResultados(G, miembro, "campana");
        esperarV2(p, 24);
        expect(textos(p)[0]).toContain("Hay 17 coincidencias");
        expect(textos(p)[0]).toContain("Afina la búsqueda");
        const resultados = botones(p).filter((b) => b.custom_id.startsWith("snd_op_buscar_play_"));
        expect(resultados).toHaveLength(15);
        expect(resultados.every((b) => b.label.startsWith("🔊 "))).toBe(true);
        expect(headers(p)).toEqual([5, 5, 5, 2]);
        expect(ids(p)).toEqual(expect.arrayContaining(["snd_op_buscar", "snd_op_volver"]));
    });

    test("sin coincidencias lo dice y deja buscar otra vez y volver", () => {
        nuevo("Escayola");
        const miembro = { roles: { cache: new Set() } };
        const p = buscar.pantallaResultados(G, miembro, "zzz");
        esperarV2(p, 5);
        expect(p.attachments).toEqual([]);
        expect(textos(p)[0]).toContain("No hay coincidencias");
        expect(ids(p)).toEqual(["snd_op_buscar", "snd_op_volver"]);
        expect(botones(p).find((b) => b.custom_id === "snd_op_volver").style).toBe(ButtonStyle.Primary);
    });

    test("el peor caso con 15 nombres de 32 caracteres y consulta larga cumple los límites V2", () => {
        for (let i = 0; i < 15; i++) nuevo(`${String(i).padStart(2, "0")}-${"ñ".repeat(29)}`);
        const miembro = { roles: { cache: new Set() } };
        const p = buscar.pantallaResultados(G, miembro, "ñ".repeat(20));
        esperarV2(p, 24);
        expect(contarLimites(p).caracteres).toBeLessThanOrEqual(4000);
        expect(contarLimites(p).caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });
});

describe("acciones de Buscar sonido (#853)", () => {
    test("el menú tiene el botón Buscar sonido y abre el modal snd_modal_buscar", async () => {
        const menu = pantallaMenu(
            G,
            { vista: {} },
            {
                ajustes: { categorias: () => [] },
                presencia: { actual: () => null },
                sonidos: { volumenGeneral: () => 1 },
            },
        );
        expect(ids(menu)).toContain("snd_op_buscar");
        expect(botones(menu).find((b) => b.custom_id === "snd_op_buscar").label).toBe("🔍 Buscar sonido");

        const i = interaccion("snd_op_buscar");
        await enrutador.manejar({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const m = i.showModal.mock.calls[0][0].toJSON();
        expect(m.custom_id).toBe("snd_modal_buscar");
        expect(m.title.length).toBeLessThanOrEqual(45);
        const campo = m.components.flatMap((c) => (c.component?.custom_id === "consulta" ? [c] : []))[0];
        expect(campo.label.length).toBeLessThanOrEqual(45);
        expect(campo.component).toMatchObject({ required: true, max_length: 40 });
    });

    test("al enviar el modal busca, edita con solo FLAG_V2 y permite buscar otra vez", async () => {
        const escayola = nuevo("Escayola");
        const i = interaccion("snd_modal_buscar", { campos: { consulta: "ESCÁYOLA" } });
        await enrutador.manejar({}, i);
        expect(i.deferUpdate).toHaveBeenCalled();
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload.attachments).toEqual([]);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(textos(payload)[0]).toContain("ESCÁYOLA");
        expect(ids(payload)).toEqual(expect.arrayContaining([`snd_op_buscar_play_${escayola}`, "snd_op_buscar", "snd_op_volver"]));
        expect(ids(payload)).not.toContain("snd_play_1");

        const otra = interaccion("snd_modal_buscar", { campos: { consulta: "nada" } });
        await enrutador.manejar({}, otra);
        expect(textos(otra.editReply.mock.calls[0][0])[0]).toContain("No hay coincidencias");
        expect(ids(otra.editReply.mock.calls[0][0])).toContain("snd_op_buscar");
    });

    test("pulsar un resultado desde la pantalla privada suena sin depender del panel registrado", async () => {
        const id = nuevo("Bocina");
        registro.olvidar("c1");
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const reproducir = jest.fn(async (guildId, canal, sonido, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const premiarSonido = jest.fn();
        const i = interaccion(`snd_op_buscar_play_${id}`, { voz: "voz-1" });
        await enrutador.manejar({}, i, {
            sonidos: { obtener: sonidos.obtener, reproducir },
            sonando: { anunciar },
            premiarSonido,
        });
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.followUp).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(reproducir).toHaveBeenCalledWith(
            G,
            { id: "voz-1" },
            expect.objectContaining({ id, nombre: "Bocina" }),
            expect.objectContaining({ userId: "u1" }),
        );
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: id, nombre: "Bocina", quien: "Ana" });
        expect(premiarSonido).toHaveBeenCalledWith(i, { autorId: "a" });
        expect(fin).toHaveBeenCalled();
    });

    test("un resultado restringido pulsado a mano avisa en privado y no suena", async () => {
        const id = nuevo("Privado");
        ajustes.fijarRoles(id, ["r1"]);
        const i = interaccion(`snd_op_buscar_play_${id}`);
        await enrutador.manejar({}, i);
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/🔒 Ese sonido es solo para <@&r1>/),
            flags: EFIMERO,
        });
        expect(i.deferUpdate).not.toHaveBeenCalled();
    });

    test("un resultado borrado o de otro servidor avisa en privado y no suena", async () => {
        const id = nuevo("De otro", { guildId: OTRO });
        for (const cual of [id, 999999]) {
            const i = interaccion(`snd_op_buscar_play_${cual}`);
            const pedir = jest.fn();
            await enrutador.manejar({}, i, { pedirSonido: pedir });
            expect(i.reply.mock.calls[0][0]).toMatchObject({ content: "Ese sonido ya no existe.", flags: EFIMERO });
            expect(pedir).not.toHaveBeenCalled();
        }
    });

    test("sin servidor o con un id desconocido de la búsqueda responde panel antiguo", async () => {
        const sinGuild = interaccion("snd_op_buscar", { guildId: null });
        await enrutador.manejar({}, sinGuild);
        expect(sinGuild.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });

        const raro = interaccion("snd_op_buscar_raro");
        await enrutador.manejar({}, raro);
        expect(raro.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });
    });
});
