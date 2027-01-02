// 📊 Panel admin (#1359): Estadísticas del servidor con el diseño nuevo en Components V2 (cabecera dibujada,
// gráfica grande, resumen por secciones y selectores de métrica y periodo en filas), conservando ids, permisos,
// caché de 5 minutos y auditoría de apertura. Cubre métrica sin datos, 90 días, fallo de gráfica o cabecera, doble
// pulsación, selectores de mensajes anteriores y límites reales de V2.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const adminAudit = require("../src/systems/adminAudit");
const estadisticas = require("../src/systems/estadisticas");
const usoComandos = require("../src/systems/usoComandos");
const panel = require("../src/adminPanel/estadisticas");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, children } = require("./helpers/v2");

// Sábado 24/10/2026 a las 12:00 en Madrid.
const AHORA = Date.parse("2026-10-24T10:00:00.000Z");
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
const PATRON_CABECERA = /^paneladmin-estadisticas-[a-f0-9]{12}\.png$/;

let n = 0;
const nuevoServidor = () => `g-admin-1359-${++n}`;

function servidor(guildId, nombre = "Bosque Encantado") {
    return {
        id: guildId,
        name: nombre,
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
}

function interaccion({ guildId = nuevoServidor(), admin = true, guild, message, client, ...extra } = {}) {
    const permisos = admin ? PERMISOS : { has: () => false };
    return {
        customId: "",
        guildId,
        guild: guild === undefined ? servidor(guildId) : guild,
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: permisos,
        member: { permissions: permisos },
        client: client || {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map([
                ["paneladmin", {}],
                ["tts", {}],
                ["plex", {}],
            ]),
            guilds: { cache: new Map() },
        },
        message: message || { id: "msg-1359", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        values: [],
        ...extra,
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload, nombre = "") {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: payload.flags & EPHEMERAL }).toEqual({ nombre, efimero: 0 });
    expect({ nombre, content: payload.content ?? null }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds ?? [] }).toEqual({ nombre, embeds: [] });
    expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({
        nombre,
        caracteres: true,
    });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const sel of selects(payload)) if (sel.options) expect(sel.options.length).toBeLessThanOrEqual(25);
}

const galerias = (payload) =>
    children(payload)
        .filter((c) => c.type === 12)
        .map((c) => c.items?.[0]?.media?.url);
const nombresFiles = (payload) => (payload.files || []).map((f) => f.name);
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = ultimo(i.editReply);
    expect(payload).toBeDefined();
    comprobarV2(payload, customId);
    return payload;
}

beforeEach(() => {
    db.prepare("DELETE FROM estadisticas_diarias").run();
    db.prepare("DELETE FROM comandos_uso").run();
    db.prepare("DELETE FROM admin_audit WHERE guildId LIKE 'g-admin-1359-%'").run();
    panel._vaciarCache();
    limpiarCachesImagen();
    panel.opciones.render = jest.fn(() => Buffer.from("png-falso"));
    panel.opciones.ahora = () => AHORA;
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("cabecera-falsa"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

afterAll(() => {
    panel.opciones.render = null;
    panel.opciones.ahora = () => Date.now();
    panel._vaciarCache();
});

describe("📊 Estadísticas con el diseño nuevo", () => {
    test("la pantalla lleva cabecera dibujada, gráfica grande, resumen por secciones y selectores en filas", async () => {
        const g = nuevoServidor();
        estadisticas.contar(g, "mensajes", 12, AHORA);
        const p = await pulsar("paneladmin_stats_home", { guildId: g });
        expect(texto(p)).toContain("## 📊 💬 Mensajes · 7 días");
        expect(texto(p)).toContain("### 📈 Resumen");
        expect(texto(p)).toContain("**Total:** 12 mensajes");
        expect(texto(p)).toContain("**Media diaria:**");
        expect(texto(p)).toContain("**Mejor día:** 24/10 (12)");
        expect(texto(p)).toContain("**Variación:**");
        const urls = galerias(p);
        expect(urls).toContain("attachment://estadisticas.png");
        expect(urls.some((u) => u.startsWith("attachment://paneladmin-estadisticas-"))).toBe(true);
        expect(nombresFiles(p)[0]).toBe("estadisticas.png");
        expect(nombresFiles(p).some((nom) => PATRON_CABECERA.test(nom))).toBe(true);
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_stats_metrica_7",
                "paneladmin_stats_ver_mensajes_7",
                "paneladmin_stats_ver_mensajes_30",
                "paneladmin_stats_ver_mensajes_90",
                "paneladmin_stats_actualizar_mensajes_7",
                "paneladmin_cfg_home",
            ]),
        );
        const select = selects(p).find((s) => s.custom_id === "paneladmin_stats_metrica_7");
        expect(select.options.map((o) => o.value)).toEqual(Object.keys(estadisticas.METRICAS));
        expect(select.options.find((o) => o.value === "mensajes").default).toBe(true);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_stats_ver_mensajes_7").disabled).toBe(true);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_stats_ver_mensajes_30").disabled).toBe(false);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_stats_actualizar_mensajes_7").disabled).toBe(true);
        expect(adminAudit.listRecent(g, 5).map((a) => a.action)).toContain("consulta.estadisticas");
    });

    test("una métrica sin datos avisa en el resumen y deja la pantalla válida", async () => {
        const p = await pulsar("paneladmin_stats_ver_economia_30", { guildId: nuevoServidor() });
        expect(texto(p)).toContain("## 📊 💰 Economía neta · 30 días");
        expect(texto(p)).toContain("**Total:** 0 monedas");
        expect(texto(p)).toContain("Sin datos en este periodo.");
        expect(texto(p)).toContain("de todo el bot");
        expect(galerias(p)).toContain("attachment://estadisticas.png");
    });

    test("90 días con comandos, nombres largos y PNG grande siguen dentro de 40 componentes y 4.000 caracteres", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 6; i++) estadisticas.contar(g, "mensajes", 5 + i, AHORA - i * 24 * 60 * 60 * 1000);
        usoComandos.registrar(g, "tts", true, AHORA);
        panel.opciones.render = jest.fn(() => Buffer.alloc(200000, 1));
        const comandos = new Map(Array.from({ length: 120 }, (_, i) => [`comando${i}-${"x".repeat(25)}`, {}]));
        const client = { slashCommands: comandos, guilds: { cache: new Map() } };
        const guild = servidor(g, `Servidor ${"muy largo ".repeat(20)}`);
        const p = await pulsar("paneladmin_stats_ver_comandos_90", { guildId: g, guild, client });
        expect(texto(p)).toContain("## 📊 ⌨️ Comandos · 90 días");
        expect(texto(p)).toContain("### ⌨️ Más usados");
        expect(texto(p)).toContain("### 👻 Sin usar (120)");
        expect(texto(p)).not.toContain("**Más usados:**");
        expect(texto(p)).not.toContain("**Sin usar");
        expect(texto(p)).toContain("1. `/tts` · 1");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_stats_ver_comandos_90").disabled).toBe(true);
        expect(p.files.find((f) => f.name === "estadisticas.png").attachment.length).toBe(200000);
    });

    test("si falla el dibujo de la gráfica se ve igual la cabecera y el resumen en texto", async () => {
        panel.opciones.render = jest.fn(() => {
            throw new Error("resvg caído");
        });
        const p = await pulsar("paneladmin_stats_home", { guildId: nuevoServidor() });
        expect(texto(p)).toContain("## 📊 💬 Mensajes · 7 días");
        expect(texto(p)).toContain("### 📈 Resumen");
        expect(texto(p)).toContain("**Total:** 0 mensajes");
        expect(galerias(p).some((u) => u === "attachment://estadisticas.png")).toBe(false);
        expect(galerias(p).some((u) => u.startsWith("attachment://paneladmin-estadisticas-"))).toBe(true);
        expect(nombresFiles(p).some((nom) => PATRON_CABECERA.test(nom))).toBe(true);
        expect(nombresFiles(p)).not.toContain("estadisticas.png");
    });

    test("si falla el dibujo de la cabecera se ve igual la gráfica y el resumen en texto", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg caído"));
        const p = await pulsar("paneladmin_stats_home", { guildId: nuevoServidor() });
        expect(texto(p)).toContain("## 📊 💬 Mensajes · 7 días");
        expect(texto(p)).toContain("**Total:** 0 mensajes");
        expect(texto(p)).toContain("-# Bosque Encantado");
        expect(galerias(p)).toEqual(["attachment://estadisticas.png"]);
        expect(nombresFiles(p)).toEqual(["estadisticas.png"]);
    });

    test("pulsar dos veces seguidas el mismo rango deja dos pantallas válidas y no redibuja la gráfica", async () => {
        const g = nuevoServidor();
        estadisticas.contar(g, "mensajes", 4, AHORA);
        const a = await pulsar("paneladmin_stats_ver_mensajes_30", { guildId: g });
        const b = await pulsar("paneladmin_stats_ver_mensajes_30", { guildId: g });
        expect(texto(a)).toContain("## 📊 💬 Mensajes · 30 días");
        expect(texto(b)).toContain("## 📊 💬 Mensajes · 30 días");
        expect(panel.opciones.render).toHaveBeenCalledTimes(1);
        expect(auditoria(g, "consulta.estadisticas")).toBe(0);
    });

    test("solo audita abrir la pantalla, no cambiar de rango ni de métrica", async () => {
        const g = nuevoServidor();
        await pulsar("paneladmin_stats_home", { guildId: g });
        await pulsar("paneladmin_stats_ver_mensajes_30", { guildId: g });
        const sel = interaccion({ customId: "paneladmin_stats_metrica_30", values: ["plex"], guildId: g });
        await paneladmin.handleStringSelect(sel.client, sel);
        comprobarV2(ultimo(sel.editReply), "select");
        expect(auditoria(g, "consulta.estadisticas")).toBe(1);
    });

    test("los botones y desplegables de un mensaje anterior al cambio siguen funcionando en V2", async () => {
        const g = nuevoServidor();
        estadisticas.contar(g, "mensajes", 5, AHORA);
        const viejo = { id: "msg-viejo-1359", flags: 0, content: "Panel antiguo", embeds: [{ data: { title: "Viejo" } }] };
        const sel = interaccion({
            customId: "paneladmin_stats_metrica_7",
            values: ["xp"],
            guildId: g,
            message: viejo,
        });
        await paneladmin.handleStringSelect(sel.client, sel);
        const pSel = ultimo(sel.editReply);
        comprobarV2(pSel, "select antiguo");
        expect(texto(pSel)).toContain("## 📊 ⭐ XP · 7 días");
        const rango = interaccion({
            customId: "paneladmin_stats_ver_mensajes_90",
            guildId: g,
            message: viejo,
        });
        await paneladmin.handleButton(rango.client, rango);
        const pRango = ultimo(rango.editReply);
        comprobarV2(pRango, "botón antiguo");
        expect(texto(pRango)).toContain("## 📊 💬 Mensajes · 90 días");
    });

    test("sin permiso de admin no se abre ni se calcula la pantalla nueva", async () => {
        const i = interaccion({ customId: "paneladmin_stats_home", admin: false });
        await paneladmin.handleButton(i.client, i);
        expect(i.reply).toHaveBeenCalledWith(expect.objectContaining({ content: "No tienes permisos." }));
        expect(panel.opciones.render).not.toHaveBeenCalled();
        expect(dibujoAdmin.renderizarCabecera).not.toHaveBeenCalled();
    });
});
