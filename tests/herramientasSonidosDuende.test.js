// #673: el Duende pone sonidos del panel pidiéndolos por chat o voz («pon Escayola»). Búsqueda aproximada,
// solo sonidos usables, roles, silencio, presencia y lo mismo que hace el botón del panel al sonar.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const { DUENDE_SONIDOS_TOOL_DECLARATIONS, DUENDE_SONIDOS_EXECUTORS: h } = require("../src/services/duende/herramientas/sonidos");
const { DUENDE_TOOL_EXECUTORS } = require("../src/services/duende/herramientas");
const { construirDeclaracionesHerramientas } = require("../src/services/duende/liveVoz/declaraciones");

const G = "g-sonidos-duende";
const canal = { id: "voz-1", name: "Sala" };
const member = (extra = {}) => ({
    id: "u1",
    displayName: "Ana",
    roles: { cache: new Set(extra.roles ?? []) },
    voice: { channel: extra.canal === undefined ? canal : extra.canal },
});
const ctx = (extra = {}) => ({
    guildId: G,
    userId: "u1",
    channelId: "texto-1",
    member: member(extra),
    guild: { id: G, members: { cache: new Map(), me: {} } },
    ...extra,
});
const sonido = (id, nombre, extra = {}) => ({
    id,
    guildId: G,
    nombre,
    archivo: `${id}.mp3`,
    creado_por: "admin",
    ...extra,
});

function crearDeps({ lista = [], accesos = {}, presencia = null, reproducir } = {}) {
    const fin = jest.fn();
    const anunciar = jest.fn(() => fin);
    const reproducirFn =
        reproducir ||
        jest.fn(async (guildId, canalVoz, sonidoPedido, deps) => {
            deps.alEmpezar?.({});
            return { ok: true };
        });
    const premiar = jest.fn(async () => []);
    const procesar = jest.fn(async () => {});
    const d = {
        sonidos: { listar: jest.fn(() => lista), reproducir: reproducirFn },
        ajustes: { puedeUsar: jest.fn((id) => accesos[id] || { ok: true, roles: [] }) },
        presencia: { actual: jest.fn(() => presencia) },
        sonando: { anunciar },
        xpSonidos: { premiar },
        procesarResultadoXp: procesar,
    };
    return { d, reproducir: reproducirFn, anunciar, fin, premiar, procesar };
}

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    guildSettings.setManySettings(G, { "sonidos.apagado": false, "sonidos.silencio_desde": "", "sonidos.silencio_hasta": "" });
});

afterEach(() => jest.restoreAllMocks());

describe("declaración y vías", () => {
    test("poner_sonido está declarada para el chat y para la voz, y avisa de no obedecer a un mensaje citado", () => {
        const declaracion = DUENDE_SONIDOS_TOOL_DECLARATIONS.find((x) => x.name === "poner_sonido");
        expect(declaracion).toBeTruthy();
        expect(declaracion.description).toMatch(/mensaje citado/);
        expect(typeof DUENDE_TOOL_EXECUTORS.poner_sonido).toBe("function");
        expect(construirDeclaracionesHerramientas(G, "texto-1").some((x) => x.name === "poner_sonido")).toBe(true);
    });
});

describe("buscar y elegir el sonido", () => {
    test("encuentra el nombre exacto aunque cambien mayúsculas y tildes", async () => {
        const escayola = sonido(1, "Escáyola");
        const { d, reproducir } = crearDeps({ lista: [escayola] });
        const r = await h.poner_sonido({ nombre: "escayola" }, ctx(), d);
        expect(r).toEqual({ ok: true, sonido: "Escáyola" });
        expect(reproducir).toHaveBeenCalledWith(G, canal, escayola, expect.objectContaining({ userId: "u1" }));
    });

    test("acepta una errata leve en el nombre", async () => {
        const escayola = sonido(1, "Escayola");
        const { d, reproducir } = crearDeps({ lista: [escayola] });
        expect(await h.poner_sonido({ nombre: "escaiola" }, ctx(), d)).toEqual({ ok: true, sonido: "Escayola" });
        expect(reproducir).toHaveBeenCalledWith(G, canal, escayola, expect.any(Object));
    });

    test("una coincidencia exacta gana aunque haya otro sonido parecido", async () => {
        const exacto = sonido(1, "Bocina");
        const parecido = sonido(2, "Bocina larga");
        const { d, reproducir } = crearDeps({ lista: [parecido, exacto] });
        expect(await h.poner_sonido({ nombre: "Bocina" }, ctx(), d)).toEqual({ ok: true, sonido: "Bocina" });
        expect(reproducir).toHaveBeenCalledWith(G, canal, exacto, expect.any(Object));
    });

    test("con varios parecidos devuelve las opciones y no elige ninguno", async () => {
        const uno = sonido(1, "Bocina");
        const dos = sonido(2, "Bocina larga");
        const { d, reproducir } = crearDeps({ lista: [uno, dos] });
        const r = await h.poner_sonido({ nombre: "bocin" }, ctx(), d);
        expect(r.error).toMatch(/varios sonidos parecidos/);
        expect(r.opciones).toEqual(["Bocina", "Bocina larga"]);
        expect(reproducir).not.toHaveBeenCalled();
    });

    test("si no hay ninguno lo dice y sugiere solo los que esa persona puede usar", async () => {
        const libre = sonido(1, "Escayola");
        const restringido = sonido(2, "Secreta");
        const { d, reproducir } = crearDeps({
            lista: [libre, restringido],
            accesos: { 2: { ok: false, roles: ["rol-1"] } },
        });
        const r = await h.poner_sonido({ nombre: "inesistente" }, ctx(), d);
        expect(r.error).toMatch(/No hay ningún sonido parecido a «inesistente»/);
        expect(r.sugerencias).toEqual(["Escayola"]);
        expect(r.sugerencias).not.toContain("Secreta");
        expect(reproducir).not.toHaveBeenCalled();
    });
});

describe("permisos, silencio y canal de voz", () => {
    test("sin permiso para el sonido lo dice con el nombre del rol y sin mención, y no reproduce", async () => {
        const secreto = sonido(1, "Secreta");
        const { d, reproducir } = crearDeps({
            lista: [secreto],
            accesos: { 1: { ok: false, roles: ["rol-1"] } },
        });
        const c = ctx({
            guild: {
                id: G,
                members: { cache: new Map(), me: {} },
                roles: { cache: new Map([["rol-1", { id: "rol-1", name: "VIP" }]]) },
            },
        });
        const r = await h.poner_sonido({ nombre: "Secreta" }, c, d);
        expect(r.error).toBe("Ese sonido es solo para VIP.");
        expect(r.error).not.toContain("<@");
        expect(d.ajustes.puedeUsar).toHaveBeenCalledWith(1, c.member);
        expect(reproducir).not.toHaveBeenCalled();
    });

    test("sin permiso y sin saber el nombre del rol, usa un texto genérico sin menciones", async () => {
        const secreto = sonido(1, "Secreta");
        const { d, reproducir } = crearDeps({
            lista: [secreto],
            accesos: { 1: { ok: false, roles: ["rol-1"] } },
        });
        const r = await h.poner_sonido({ nombre: "Secreta" }, ctx(), d);
        expect(r.error).toBe("No tienes permiso para usar ese sonido.");
        expect(r.error).not.toContain("<@");
        expect(reproducir).not.toHaveBeenCalled();
    });

    test("respeta el interruptor de sonidos apagados del servidor al reproducir", async () => {
        db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Silencio', '1.mp3', 'a', 0)").run(G);
        guildSettings.setSetting(G, "sonidos.apagado", true);
        // Sin dobles: el ejecutor real pasa por systems/sonidos y comprueba el silencio antes de tocar voz.
        const r = await DUENDE_TOOL_EXECUTORS.poner_sonido({ nombre: "Silencio" }, ctx());
        expect(r.error).toBe("🌙 Los sonidos están apagados.");
    });

    test("respeta el horario de silencio del servidor al reproducir", async () => {
        db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Silencio', '1.mp3', 'a', 0)").run(G);
        guildSettings.setManySettings(G, { "sonidos.silencio_desde": "00:00", "sonidos.silencio_hasta": "08:00" });
        jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 0, 15, 0, 30)); // 01:30 en Madrid
        // Sin dobles: el ejecutor real pasa por systems/sonidos y comprueba el silencio antes de tocar voz.
        const r = await DUENDE_TOOL_EXECUTORS.poner_sonido({ nombre: "Silencio" }, ctx());
        expect(r.error).toBe("🌙 Los sonidos están en silencio hasta las 08:00.");
    });

    test("si quien lo pide no está en un canal de voz, se lo dice y no reproduce", async () => {
        const escayola = sonido(1, "Escayola");
        const { d, reproducir } = crearDeps({ lista: [escayola], presencia: null });
        const r = await h.poner_sonido({ nombre: "Escayola" }, ctx({ canal: null }), d);
        expect(r.error).toMatch(/Entra en un canal de voz/);
        expect(reproducir).not.toHaveBeenCalled();
    });

    test("si el bot ya está en voz (presencia o guardia), suena ahí aunque quien pide no esté en un canal", async () => {
        const escayola = sonido(1, "Escayola");
        const { d, reproducir } = crearDeps({ lista: [escayola], presencia: { canalId: "voz-bot" } });
        const r = await h.poner_sonido({ nombre: "Escayola" }, ctx({ canal: null }), d);
        expect(r).toEqual({ ok: true, sonido: "Escayola" });
        expect(reproducir).toHaveBeenCalledWith(G, null, escayola, expect.objectContaining({ userId: "u1" }));
    });

    test("si el bot no puede reproducirlo devuelve el motivo de sistemas/sonidos", async () => {
        const escayola = sonido(1, "Escayola");
        const { d, anunciar } = crearDeps({
            lista: [escayola],
            reproducir: jest.fn(async () => ({ ok: false, motivo: "Estoy en otra conversación de voz en este servidor." })),
        });
        const r = await h.poner_sonido({ nombre: "Escayola" }, ctx(), d);
        expect(r.error).toBe("Estoy en otra conversación de voz en este servidor.");
        expect(anunciar).not.toHaveBeenCalled();
    });

    test("en la conversación gratis por turnos pide reproducir en su propia conexión; fuera de ella no", async () => {
        const escayola = sonido(1, "Escayola");
        const propia = crearDeps({ lista: [escayola] });
        await h.poner_sonido({ nombre: "Escayola" }, { ...ctx(), conversacionGratis: true }, propia.d);
        expect(propia.reproducir.mock.calls[0][3]).toEqual(expect.objectContaining({ conversacionPropia: true }));

        const normal = crearDeps({ lista: [escayola] });
        await h.poner_sonido({ nombre: "Escayola" }, ctx(), normal.d);
        expect(normal.reproducir.mock.calls[0][3].conversacionPropia).toBeUndefined();
    });

    test("en la tertulia no adivina quién habla y no pone sonidos", async () => {
        const escayola = sonido(1, "Escayola");
        const { d, reproducir } = crearDeps({ lista: [escayola] });
        const r = await h.poner_sonido({ nombre: "Escayola" }, { ...ctx(), tertulia: true }, d);
        expect(r.error).toMatch(/tertulia/);
        expect(reproducir).not.toHaveBeenCalled();
    });
});

describe("como un botón del panel", () => {
    test("anuncia el sonido con quién lo lanza, pasa el userId y da la XP del sonido", async () => {
        const escayola = sonido(1, "Escayola");
        const { d, reproducir, anunciar, fin, premiar } = crearDeps({ lista: [escayola] });
        const c = ctx();
        const r = await h.poner_sonido({ nombre: "Escayola" }, c, d);
        expect(r).toEqual({ ok: true, sonido: "Escayola" });
        expect(reproducir).toHaveBeenCalledWith(G, canal, escayola, expect.objectContaining({ userId: "u1" }));
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: 1, nombre: "Escayola", quien: "Ana" });
        expect(premiar).toHaveBeenCalledWith(c.guild, c.member, { autorId: "admin" });
        await new Promise((resolve) => setImmediate(resolve));
        expect(fin).toHaveBeenCalledTimes(1);
    });
});
