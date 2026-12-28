// #674: el Duende entra y sale del canal de voz pidiéndolo («ven al canal» y «vete»). Mismas reglas que /voz,
// sin tocar guardias ni conversaciones/sonidos/tts en marcha, y cerrando limpio la conexión temporal de /escuchar.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const presencia = require("../src/systems/presencia");
const conectarVoz = require("../src/systems/conectarVoz");
const conversacionVoz = require("../src/systems/conversacionVoz");
const { DUENDE_VOZ_TOOL_DECLARATIONS, DUENDE_VOZ_EXECUTORS: h } = require("../src/services/duende/herramientas/voz");
const { DUENDE_TOOL_EXECUTORS } = require("../src/services/duende/herramientas");
const { construirDeclaracionesHerramientas } = require("../src/services/duende/liveVoz/declaraciones");

const G = "g-voz-duende";
const canal = { id: "v1", name: "Sala" };
const miembro = ({ canalVoz = canal, ...extra } = {}) => ({
    id: "u1",
    displayName: "Ana",
    voice: { channel: canalVoz },
    roles: { cache: new Map() },
    permissions: { has: () => false },
    ...extra,
});
const ctx = (extra = {}) => ({
    guildId: G,
    userId: "u1",
    channelId: "texto-1",
    channel: { send: jest.fn(async () => {}) },
    member: miembro(extra),
    guild: { id: G, members: { me: { voice: { channelId: null } } }, channels: { cache: new Map() } },
    ...extra,
});

function crearDeps({ estado = null, ocupado = {}, conexion = null, entrar } = {}) {
    const api = {
        actual: jest.fn(() => estado),
        avisoGuardia: presencia.avisoGuardia,
        desconectar: jest.fn(() => true),
    };
    const oc = { ocupado: jest.fn((guildId, nombre) => Boolean(ocupado[nombre])) };
    const getConnection = jest.fn(() => conexion);
    const avisarDeSalida = jest.fn(() => jest.fn());
    const entrarFn = entrar || jest.fn(async () => ({ ok: true, canal: "Sala", expira: Date.now() + 30 * 60 * 1000 }));
    const d = {
        presencia: api,
        conectarVoz: { ...conectarVoz, entrar: entrarFn },
        ocupacion: oc,
        getConnection,
        avisarDeSalida,
    };
    return { d, api, oc, getConnection, entrar: entrarFn, avisarDeSalida };
}

beforeEach(() => {
    conversacionVoz._reiniciar();
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
});

afterEach(() => {
    conversacionVoz._reiniciar();
    jest.restoreAllMocks();
});

describe("declaración y vías", () => {
    test("las dos herramientas están declaradas para chat y voz, avisan de las citas y de «vete» en broma", () => {
        const venir = DUENDE_VOZ_TOOL_DECLARATIONS.find((x) => x.name === "venir_al_canal");
        const salir = DUENDE_VOZ_TOOL_DECLARATIONS.find((x) => x.name === "salir_del_canal");
        expect(venir).toBeTruthy();
        expect(salir).toBeTruthy();
        expect(venir.description).toMatch(/mensaje citado/);
        expect(salir.description).toMatch(/mensaje citado/);
        expect(salir.description).toMatch(/vete a paseo/);
        expect(salir.description).toMatch(/guardia/);
        expect(typeof DUENDE_TOOL_EXECUTORS.venir_al_canal).toBe("function");
        expect(typeof DUENDE_TOOL_EXECUTORS.salir_del_canal).toBe("function");
        const declaraciones = construirDeclaracionesHerramientas(G, "texto-1");
        expect(declaraciones.some((x) => x.name === "venir_al_canal")).toBe(true);
        expect(declaraciones.some((x) => x.name === "salir_del_canal")).toBe(true);
    });
});

describe("«ven al canal» (venir_al_canal)", () => {
    test("sin estar en un canal de voz lo dice y no entra", async () => {
        const { d, entrar } = crearDeps();
        const r = await h.venir_al_canal({}, ctx({ member: miembro({ canalVoz: null }) }), d);
        expect(r.error).toMatch(/Entra en un canal de voz/);
        expect(entrar).not.toHaveBeenCalled();
    });

    test("entra al canal de quien lo pide con los 30 minutos de /voz y su aviso de salida", async () => {
        const { d, entrar, avisarDeSalida } = crearDeps();
        const c = ctx();
        const r = await h.venir_al_canal({}, c, d);
        expect(r).toEqual({ ok: true, canal: "Sala", minutos: 30 });
        expect(entrar).toHaveBeenCalledWith(canal, expect.objectContaining({ minutos: 30, alAvisar: expect.any(Function) }));
        expect(avisarDeSalida).toHaveBeenCalledWith(c.channel);
        expect(entrar.mock.calls[0][1].permitirConversacionPropia).toBe(false);
    });

    test("en la conversación gratis por turnos pide entrar permitiendo su propia ocupación", async () => {
        const { d, entrar } = crearDeps();
        const r = await h.venir_al_canal({}, { ...ctx(), conversacionGratis: true }, d);
        expect(r).toEqual({ ok: true, canal: "Sala", minutos: 30 });
        expect(entrar).toHaveBeenCalledWith(canal, expect.objectContaining({ permitirConversacionPropia: true }));
    });

    test("si ya está en ese canal no vuelve a entrar", async () => {
        const { d, entrar } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" } });
        const r = await h.venir_al_canal({}, ctx(), d);
        expect(r).toMatchObject({ ok: true, ya: true, canal: "Sala" });
        expect(entrar).not.toHaveBeenCalled();
    });

    test("si el bot está en ese canal solo por una conexión temporal (sin presencia), crea la estancia de 30 minutos", async () => {
        const { d, entrar } = crearDeps();
        const c = ctx({ guild: { id: G, members: { me: { voice: { channelId: "v1" } } }, channels: { cache: new Map() } } });
        const r = await h.venir_al_canal({}, c, d);
        expect(r).toEqual({ ok: true, canal: "Sala", minutos: 30 });
        expect(entrar).toHaveBeenCalledWith(canal, expect.objectContaining({ minutos: 30, alAvisar: expect.any(Function) }));
    });

    test("con una guardia activa no la mueve ni entra", async () => {
        const { d, entrar } = crearDeps({
            estado: { canalId: "g1", canalNombre: "Guardia", guardia: { porUserId: "otra", desde: 1 } },
        });
        const r = await h.venir_al_canal({}, ctx(), d);
        expect(r.error).toMatch(/de guardia en \*\*Guardia\*\*/);
        expect(r.error).not.toContain("<@");
        expect(entrar).not.toHaveBeenCalled();
    });

    test("en la tertulia no adivina quién habla y no entra", async () => {
        const { d, entrar } = crearDeps();
        const r = await h.venir_al_canal({}, { ...ctx(), tertulia: true }, d);
        expect(r.error).toMatch(/tertulia/);
        expect(entrar).not.toHaveBeenCalled();
    });

    test("respeta el ACL de /voz", async () => {
        guildSettings.setCommandAcl(G, "voz", { enabled: false });
        const { d, entrar } = crearDeps();
        const r = await h.venir_al_canal({}, ctx(), d);
        expect(r.error).toMatch(/deshabilitado/);
        expect(entrar).not.toHaveBeenCalled();
    });
});

describe("«vete» (salir_del_canal)", () => {
    test("si el bot no está en ningún canal lo dice sin romper nada", async () => {
        const { d, api, getConnection } = crearDeps();
        const r = await h.salir_del_canal({}, ctx(), d);
        expect(r.error).toMatch(/no estoy en ningún canal de voz/);
        expect(api.desconectar).not.toHaveBeenCalled();
        expect(getConnection).toHaveBeenCalledWith(G);
    });

    test("no toca una guardia de otra persona y explica por qué", async () => {
        const estado = { canalId: "g1", canalNombre: "Guardia", guardia: { porUserId: "otra", desde: 1 } };
        const { d, api, getConnection } = crearDeps({ estado });
        const c = ctx();
        const r = await h.salir_del_canal({}, c, d);
        expect(r.error).toMatch(/de guardia en \*\*Guardia\*\*/);
        expect(r.error).toMatch(/Solo quien la puso o un admin/);
        expect(r.error).not.toContain("<@");
        expect(api.desconectar).not.toHaveBeenCalled();
        expect(getConnection).not.toHaveBeenCalled();
        expect(c.vozDesconectada).toBeUndefined();
    });

    test("saca la presencia normal de /voz aunque la pusiera otra persona, como haría /voz", async () => {
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" } });
        const c = ctx();
        const r = await h.salir_del_canal({}, c, d);
        expect(r).toEqual({ ok: true, canal: "Sala" });
        expect(api.desconectar).toHaveBeenCalledWith(G);
        expect(c.vozDesconectada).toBe(true);
    });

    test("no corta una conversación en directo, un sonido o un /tts en marcha", async () => {
        for (const nombre of ["conversacion", "sonidos", "tts"]) {
            const conexion = { destroy: jest.fn() };
            const estado = { canalId: "v1", canalNombre: "Sala" };
            const { d, api } = crearDeps({ estado, ocupado: { [nombre]: true }, conexion });
            const c = ctx();
            const r = await h.salir_del_canal({}, c, d);
            expect(r.error).toBeTruthy();
            expect(api.desconectar).not.toHaveBeenCalled();
            expect(conexion.destroy).not.toHaveBeenCalled();
            expect(c.vozDesconectada).toBeUndefined();
        }
    });

    test("sin presencia, cierra la conexión temporal de /escuchar (y marca la voz como desconectada)", async () => {
        const conexion = { destroy: jest.fn() };
        const { d, api } = crearDeps({ conexion });
        const c = ctx();
        const r = await h.salir_del_canal({}, c, d);
        expect(r).toEqual({ ok: true });
        expect(conexion.destroy).toHaveBeenCalledTimes(1);
        expect(api.desconectar).not.toHaveBeenCalled();
        expect(c.vozDesconectada).toBe(true);
    });

    test("en la conversación gratis por turnos «vete» sale y la cuelga sin chocar con su propia ocupación", async () => {
        conversacionVoz.registrar(G, { modo: "gratis", canalId: "v1", abiertaPor: "u1", escuchaA: "u1" });
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" }, ocupado: { conversacion: true } });
        const c = ctx({ conversacionGratis: true });
        const r = await h.salir_del_canal({}, c, d);
        expect(r).toEqual({ ok: true, canal: "Sala" });
        expect(api.desconectar).toHaveBeenCalledWith(G);
        expect(c.vozDesconectada).toBe(true);
    });

    test("en la conversación gratis, la persona a la que escucha puede pedir por voz que cuelgue aunque no la abriera", async () => {
        conversacionVoz.registrar(G, { modo: "gratis", canalId: "v1", abiertaPor: "otra", escuchaA: "u1" });
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" }, ocupado: { conversacion: true } });
        const c = ctx({ conversacionGratis: true });
        const r = await h.salir_del_canal({}, c, d);
        expect(r).toEqual({ ok: true, canal: "Sala" });
        expect(api.desconectar).toHaveBeenCalledWith(G);
        expect(c.vozDesconectada).toBe(true);
    });

    test("en la conversación gratis, otra persona que no la abrió ni es a quien escucha no puede colgarla", async () => {
        conversacionVoz.registrar(G, { modo: "gratis", canalId: "v1", abiertaPor: "ana", escuchaA: "bea" });
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" }, ocupado: { conversacion: true } });
        const c = ctx({ conversacionGratis: true });
        const r = await h.salir_del_canal({}, c, d);
        expect(r.error).toMatch(/Solo quien abrió la conversación o un admin/);
        expect(api.desconectar).not.toHaveBeenCalled();
        expect(c.vozDesconectada).toBeUndefined();
    });

    test("en la conversación gratis, un admin puede colgarla pidiendo «vete» aunque no la abriera", async () => {
        conversacionVoz.registrar(G, { modo: "gratis", canalId: "v1", abiertaPor: "ana", escuchaA: "bea" });
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" }, ocupado: { conversacion: true } });
        const admin = ctx({
            conversacionGratis: true,
            member: miembro({ permissions: { has: (p) => p === "Administrator" } }),
        });
        const r = await h.salir_del_canal({}, admin, d);
        expect(r).toEqual({ ok: true, canal: "Sala" });
        expect(api.desconectar).toHaveBeenCalledWith(G);
        expect(admin.vozDesconectada).toBe(true);
    });

    test("la flag de conversación gratis no abre salir a una conversación en directo", async () => {
        conversacionVoz.registrar(G, { modo: "directo", canalId: "v1" });
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" }, ocupado: { conversacion: true } });
        const c = ctx({ conversacionGratis: true });
        const r = await h.salir_del_canal({}, c, d);
        expect(r.error).toMatch(/conversación de voz en marcha/);
        expect(api.desconectar).not.toHaveBeenCalled();
        expect(c.vozDesconectada).toBeUndefined();
    });

    test("si el ACL de /voz lo bloquea, no saca al bot", async () => {
        guildSettings.setCommandAcl(G, "voz", { enabled: true, allowedRoles: ["rol-vip"] });
        const { d, api, getConnection } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" } });
        const r = await h.salir_del_canal({}, ctx(), d);
        expect(r.error).toMatch(/roles permitidos/);
        expect(api.desconectar).not.toHaveBeenCalled();
        expect(getConnection).not.toHaveBeenCalled();
    });

    test("en la tertulia no adivina quién habla y no sale", async () => {
        const { d, api } = crearDeps({ estado: { canalId: "v1", canalNombre: "Sala" } });
        const r = await h.salir_del_canal({}, { ...ctx(), tertulia: true }, d);
        expect(r.error).toMatch(/tertulia/);
        expect(api.desconectar).not.toHaveBeenCalled();
    });
});
