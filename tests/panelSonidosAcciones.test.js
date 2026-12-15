// 🎬 Acciones del panel nuevo (#858): roles, reproducción, azar, parar, página y categoría.
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const registro = require("../src/panelSonidos/registro");
const acciones = require("../src/panelSonidos/acciones");
const { PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-panel-acciones";
const EFIMERO = 64;

function nuevo(nombre, { categoria = null } = {}) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)")
        .run(G, nombre).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return sonidos.obtener(G, id);
}

function interaccion(extra = {}) {
    const permisos = extra.permisos ?? { has: () => false };
    return {
        guildId: G,
        channelId: "c1",
        customId: "snd_play_1",
        message: { id: "m1" },
        user: { id: "u1", username: "ana" },
        member: {
            displayName: "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []) },
            permissions: permisos,
        },
        memberPermissions: permisos,
        guild: { members: { me: { voice: { channelId: extra.canalBot ?? null } } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        ...extra.overrides,
    };
}

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM panel_sonidos").run();
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => jest.restoreAllMocks());

describe("acciones del panel nuevo (#858)", () => {
    test("un sonido con roles avisa en privado a quien no tiene el rol", async () => {
        const sonido = nuevo("Privado");
        ajustes.fijarRoles(sonido.id, ["r1"]);
        const i = interaccion();
        await acciones.pedirSonido(i, sonido);
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/🔒 Ese sonido es solo para <@&r1>/),
            flags: EFIMERO,
        });
        expect(i.deferUpdate).not.toHaveBeenCalled();
    });

    test("si suena bien no deja mensaje y anuncia el sonido con quién lo lanzó", async () => {
        const sonido = nuevo("Bocina");
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const reproducir = jest.fn(async (guildId, canal, s, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const i = interaccion();
        await acciones.pedirSonido(i, sonido, { sonidos: { reproducir }, sonando: { anunciar }, premiarSonido: jest.fn() });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.followUp).not.toHaveBeenCalled();
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: sonido.id, nombre: "Bocina", quien: "Ana" });
        expect(fin).toHaveBeenCalled();
    });

    test("si no se puede reproducir dice el motivo en privado", async () => {
        const sonido = nuevo("Roto");
        const reproducir = jest.fn(async () => ({ ok: false, motivo: "Entra en un canal de voz." }));
        const i = interaccion();
        await acciones.pedirSonido(i, sonido, { sonidos: { reproducir }, sonando: { anunciar: jest.fn() }, premiarSonido: jest.fn() });
        expect(i.followUp.mock.calls[0][0]).toMatchObject({ content: "❌ Entra en un canal de voz.", flags: EFIMERO });
    });

    test("el azar solo elige entre los que quien pulsa puede usar", async () => {
        const sonido = nuevo("Usable");
        const restringido = nuevo("No");
        ajustes.fijarRoles(restringido.id, ["r1"]);
        jest.spyOn(Math, "random").mockReturnValue(0);
        const pedir = jest.fn(async () => {});
        const i = interaccion();
        await acciones.sonidoAlAzar(i, {
            sonidos: { listar: () => [restringido, sonido] },
            pedirSonido: pedir,
            ajustes,
        });
        expect(pedir).toHaveBeenCalledWith(i, sonido, expect.any(Object));
    });

    test("sin sonidos usables avisa en privado", async () => {
        const i = interaccion();
        await acciones.sonidoAlAzar(i, { sonidos: { listar: () => [] }, ajustes });
        expect(i.reply.mock.calls[0][0]).toMatchObject({ content: "Todavía no hay sonidos para elegir.", flags: EFIMERO });
    });

    test("parar exige ser admin o estar en el canal del bot y avisa si no suena nada", async () => {
        const sinPermiso = interaccion({ voz: "otro", canalBot: "voz" });
        await acciones.pararSonidos(sinPermiso, { sonidos: { parar: jest.fn() } });
        expect(sinPermiso.reply.mock.calls[0][0]).toMatchObject({
            content: "Para parar los sonidos, entra en el canal de voz donde estoy.",
            flags: EFIMERO,
        });
        expect(sinPermiso.deferUpdate).not.toHaveBeenCalled();

        const vacio = interaccion({ admin: true, canalBot: "voz" });
        vacio.memberPermissions = { has: () => true };
        await acciones.pararSonidos(vacio, { sonidos: { parar: () => false } });
        expect(vacio.reply.mock.calls[0][0]).toMatchObject({ content: "No está sonando nada.", flags: EFIMERO });

        const conPermiso = interaccion({ voz: "voz", canalBot: "voz" });
        const parar = jest.fn(() => true);
        await acciones.pararSonidos(conPermiso, { sonidos: { parar } });
        expect(parar).toHaveBeenCalledWith(G);
        expect(conPermiso.deferUpdate).toHaveBeenCalled();
    });

    test("cambiar de página guarda la vista del registro y repinta con V2", async () => {
        for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`, { categoria: "memes" });
        registro.guardarVista("c1", { pagina: 0, categoria: "memes", orden: "nombre" });
        const i = interaccion({ customId: "snd_pag_1" });
        await acciones.cambiarPagina(i, 1);
        expect(registro.delCanal("c1").pagina).toBe(1);
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
    });

    test("cambiar de categoría vuelve a la página 0; una categoría borrada se trata como Todas", async () => {
        nuevo("Uno", { categoria: "memes" });
        registro.guardarVista("c1", { pagina: 1, categoria: "memes", orden: "nombre" });
        const i = interaccion({ customId: "snd_cat", values: ["ya-no-existe"] });
        await acciones.elegirCategoria(i, "ya-no-existe");
        expect(registro.delCanal("c1")).toMatchObject({ pagina: 0, categoria: "", orden: "nombre" });
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        const selector = payload.components[0].toJSON().components.find((c) => c.components?.[0]?.custom_id === "snd_cat");
        expect(selector.components[0].options.find((o) => o.value === "*").default).toBe(true);
    });

    test("una acción de un mensaje que no es el panel responde panel antiguo", async () => {
        db.prepare("DELETE FROM panel_sonidos").run();
        const i = interaccion();
        await acciones.cambiarPagina(i, 1);
        expect(i.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });
        expect(i.update).not.toHaveBeenCalled();
    });
});
