// 📈🎰🛒🔐🏅 Panel admin (#1356): Cripto, Casino, Tienda, ACL y Logros en Components V2 por filas de ajustes, cada
// apartado con su botón, pausa de Cripto clara, ACL y categorías desactivadas paginadas sin pérdidas, mismos ids,
// formularios, permisos y auditoría, y límites reales de V2 (40 componentes y 4.000 caracteres con etiquetas).
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { ajustarTexto } = require("../src/paneles/perfilDibujo/texto");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1356-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

function servidor(guildId) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
}

function interaccion({ guildId = nuevoServidor(), admin = true, guild, ...extra } = {}) {
    const permisos = admin ? PERMISOS : { has: () => false };
    return {
        customId: "",
        guildId,
        guild: guild || servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: permisos,
        member: { permissions: permisos },
        client: { user: { displayAvatarURL: () => null }, slashCommands: new Map(), guilds: { cache: new Map() } },
        message: { id: "msg-1356", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...extra,
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    if (payload.attachments !== undefined) expect(payload.attachments).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) if (sel.options) expect(sel.options.length).toBeLessThanOrEqual(25);
}

const respuestaDe = (i) => ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    return payload;
}

const siguientePagina = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

async function recorrer(primerId, extra = {}) {
    const vistas = [];
    let id = primerId;
    for (let p = 0; p < 60 && id; p++) {
        const payload = await pulsar(id, extra);
        vistas.push(payload);
        id = siguientePagina(payload);
    }
    return vistas;
}

const textoDe = (vistas) => vistas.map(texto).join("\n");
const filasAuditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("📈 Cripto por filas", () => {
    test("sin ajustes enseña los valores por defecto con filas y sus botones", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cfg_cripto", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("Mercado abierto");
        expect(texto(p)).toContain("**Abierto**");
        expect(texto(p)).toContain("1 %");
        expect(texto(p)).toContain("100 – 500000");
        expect(texto(p)).toContain("sin tope");
        expect(texto(p)).toContain("solo DM");
        expect(texto(p)).toContain("Pool de liquidez: reservas fijas en el código");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_cripto_pausa",
                "paneladmin_cfg_cripto_market",
                "paneladmin_cfg_cripto_limits",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
        expect(botones(p).find((b) => b.custom_id === "paneladmin_cfg_cripto_pausa").label).toContain("Pausar mercado");
        for (const id of ["paneladmin_cfg_cripto_market", "paneladmin_cfg_cripto_limits"]) {
            expect(botones(p).find((b) => b.custom_id === id).label).toBe("✏️ Editar");
        }
    });

    test("en pausa se ve claro y pulsar dos veces seguidas lo deja como estaba auditando las dos", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "cripto.pausa", true);
        const p = await pulsar("paneladmin_cfg_cripto", { guildId: g });
        expect(texto(p)).toContain("Mercado en pausa");
        expect(texto(p)).toContain("En pausa");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_cfg_cripto_pausa").label).toContain("Reanudar mercado");

        const reanudado = await pulsar("paneladmin_cfg_cripto_pausa", { guildId: g });
        expect(texto(reanudado)).toContain("Mercado abierto");
        expect(guildSettings.getSettings(g).cripto.pausa).toBe(false);
        const pausado = await pulsar("paneladmin_cfg_cripto_pausa", { guildId: g });
        expect(texto(pausado)).toContain("Mercado en pausa");
        expect(guildSettings.getSettings(g).cripto.pausa).toBe(true);
        expect(filasAuditoria(g, "settings.cripto.reanudar")).toBe(1);
        expect(filasAuditoria(g, "settings.cripto.pausar")).toBe(1);
    });

    test("con canal e impacto configurados los enseña", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, { "cripto.max_impacto_pct": 9, "cripto.eventos_canal": "555555555555555555" });
        const p = await pulsar("paneladmin_cfg_cripto", { guildId: g });
        expect(texto(p)).toContain("**9 %**");
        expect(texto(p)).toContain("<#555555555555555555>");
    });
});

describe("🎰 Casino por filas", () => {
    test("sin ajustes enseña los valores por defecto y las cuatro filas con su botón", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cfg_casino", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("Apuesta: **10 – 100000**");
        expect(texto(p)).toContain("Límite diario: **∞**");
        expect(texto(p)).toContain("Blackjack **100 %**");
        expect(texto(p)).toContain("Ruleta: **general**");
        expect(texto(p)).toContain("Ruleta: **global**");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_casino_limits",
                "paneladmin_cfg_casino_rtp",
                "paneladmin_cfg_casino_topes",
                "paneladmin_cfg_casino_esperas",
                "paneladmin_cfg_home",
                "paneladmin_home",
            ]),
        );
    });

    test("RTP con decimales y topes/cooldowns por juego se enseñan tal cual y caben en V2", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "casino.rtp_blackjack": 97.5,
            "casino.rtp_tragaperras": 95.25,
            "casino.max_bet_ruleta": 2000,
            "casino.cooldown_sec_ppt": 20,
            "casino.min_bet": 25,
            "casino.max_bet": 4000,
            "casino.daily_limit": 10,
        });
        const p = await pulsar("paneladmin_cfg_casino", { guildId: g });
        expect(texto(p)).toContain("Blackjack **97.5 %**");
        expect(texto(p)).toContain("Tragaperras **95.25 %**");
        expect(texto(p)).toContain("Apuesta: **25 – 4000**");
        expect(texto(p)).toContain("Límite diario: **10**");
        expect(texto(p)).toContain("Ruleta: **2000**");
        expect(texto(p)).toContain("PPT: **20s**");
    });
});

describe("🛒 Tienda por filas", () => {
    test("sin ajustes sale activa con sus valores por defecto y su botón de editar", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cfg_tienda", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("**Activa**");
        expect(texto(p)).toContain("0s");
        expect(texto(p)).toContain("**∞**");
        expect(texto(p)).toContain("No configurado");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_cfg_tienda_edit", "paneladmin_cfg_home", "paneladmin_home"]));
        expect(botones(p).find((b) => b.custom_id === "paneladmin_cfg_tienda_edit").label).toBe("✏️ Editar tienda");
    });

    test("desactivada se ve claro con cooldown, límite y canal", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "tienda.enabled": false,
            "tienda.buy_cooldown_sec": 30,
            "tienda.daily_limit": 5,
            "tienda.notif_channel_id": "111111111111111111",
        });
        const p = await pulsar("paneladmin_cfg_tienda", { guildId: g });
        expect(texto(p)).toContain("Tienda desactivada");
        expect(texto(p)).toContain("**Desactivada**");
        expect(texto(p)).toContain("30s");
        expect(texto(p)).toContain("**5**");
        expect(texto(p)).toContain("<#111111111111111111>");
    });
});

describe("🔐 ACL por filas", () => {
    test("sin reglas avisa y deja la fila para editar", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cfg_acl", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("Sin reglas personalizadas. Todo permitido por defecto.");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_cfg_acl_edit", "paneladmin_cfg_home", "paneladmin_home"]));
        expect(botones(p).some((b) => b.label === "▶")).toBe(false);
    });

    test("más de 10 reglas se paginan por filas, se ven todas y una página fuera de rango se ajusta", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 25; i++) {
            guildSettings.setCommandAcl(g, `cmd${String(i).padStart(3, "0")}`, {
                enabled: i % 2 === 0,
                allowedChannels: i % 3 ? ["100000000000000001", "100000000000000002"] : [],
                allowedRoles: i % 2 ? ["200000000000000001"] : [],
            });
        }
        const vistas = await recorrer("paneladmin_cfg_acl", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        const comandos = new Set([...todo.matchAll(/cmd(\d{3})/g)].map((m) => m[1]));
        expect(comandos.size).toBe(25);
        expect(todo).toContain("**Habilitado**");
        expect(todo).toContain("**Desactivado**");
        expect(todo).toContain("todos los canales");
        expect(todo).toContain("1 rol");

        const fuera = await pulsar("paneladmin_cfg_acl_p_99", { guildId: g });
        expect(texto(fuera)).toContain("cmd024");
        const dosVeces = await pulsar("paneladmin_cfg_acl_p_1", { guildId: g });
        expect(texto(dosVeces)).toContain("Página 2/");
        const otra = await pulsar("paneladmin_cfg_acl_p_1", { guildId: g });
        expect(texto(otra)).toContain("Página 2/");
    });

    test("100 reglas con nombres largos se paginan sin pasar de 40 componentes ni 4.000 caracteres", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 100; i++) {
            guildSettings.setCommandAcl(g, `comando-largo-${String(i).padStart(3, "0")}-${"x".repeat(60)}`, {
                enabled: i % 2 === 0,
                allowedChannels: ["100000000000000001", "100000000000000002", "100000000000000003"],
                allowedRoles: ["200000000000000001"],
            });
        }
        const vistas = await recorrer("paneladmin_cfg_acl", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        const nombres = new Set([...todo.matchAll(/comando-largo-(\d{3})/g)].map((m) => m[1]));
        expect(nombres.size).toBe(100);
    });
});

describe("🏅 Logros por filas", () => {
    test("sin categorías avisa de que no hay ninguna y conserva su botón de editar", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cfg_logros", { guildId: g });
        expect(p.files).toHaveLength(1);
        expect(texto(p)).toContain("**Activo**");
        expect(texto(p)).toContain("**x1**");
        expect(texto(p)).toContain("No configurado");
        expect(texto(p)).toContain("Categorías desactivadas: **ninguna**");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_cfg_logros_edit", "paneladmin_cfg_home", "paneladmin_home"]));
        expect(botones(p).some((b) => b.label === "▶")).toBe(false);
    });

    test("categorías desactivadas largas se paginan sin perder ninguna", async () => {
        const g = nuevoServidor();
        const categorias = Array.from({ length: 160 }, () => "categoria-muy-larga").join(",");
        guildSettings.setSetting(g, "logros.disabled_categories", categorias);
        const vistas = await recorrer("paneladmin_cfg_logros", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        expect((todo.match(/categoria-muy-larga/g) || []).length).toBe(160);
        expect(todo).toContain("Categorías desactivadas (160)");

        const fuera = await pulsar("paneladmin_cfg_logros_p_99", { guildId: g });
        expect(texto(fuera)).toContain("categoria-muy-larga");
        expect(texto(fuera)).toContain(`Página ${vistas.length}/${vistas.length}`);
    });

    test("una categoría larguísima se parte en páginas sin perder caracteres", async () => {
        const g = nuevoServidor();
        const larga = "a".repeat(2500) + "b".repeat(2500);
        guildSettings.setSetting(g, "logros.disabled_categories", larga);
        const vistas = await recorrer("paneladmin_cfg_logros", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        expect(todo).toContain("a".repeat(100));
        expect(todo).toContain("b".repeat(100));
        expect(todo).not.toContain("…");
    });
});

describe("permisos, cabeceras y casos comunes", () => {
    test("sin permiso de admin no abre ninguna ni pausa el mercado", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "cripto.pausa", false);
        for (const id of [
            "paneladmin_cfg_cripto",
            "paneladmin_cfg_casino",
            "paneladmin_cfg_tienda",
            "paneladmin_cfg_acl",
            "paneladmin_cfg_acl_p_0",
            "paneladmin_cfg_logros",
            "paneladmin_cfg_logros_p_0",
            "paneladmin_cfg_cripto_pausa",
        ]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
        expect(guildSettings.getSettings(g).cripto.pausa).toBe(false);
        expect(filasAuditoria(g, "settings.cripto.pausar")).toBe(0);
        expect(filasAuditoria(g, "settings.cripto.reanudar")).toBe(0);
    });

    test("las cabeceras dibujadas de las cinco pantallas llevan su subtítulo entero", async () => {
        const vistos = [];
        dibujoAdmin.renderizarCabecera.mockImplementation(async (datos) => {
            vistos.push(datos);
            return Buffer.from("png-falso");
        });
        const g = nuevoServidor();
        for (const id of [
            "paneladmin_cfg_cripto",
            "paneladmin_cfg_casino",
            "paneladmin_cfg_tienda",
            "paneladmin_cfg_acl",
            "paneladmin_cfg_logros",
        ]) {
            await pulsar(id, { guildId: g });
        }
        expect(vistos).toHaveLength(5);
        for (const datos of vistos) {
            const ajustado = ajustarTexto(datos.detalle, { maxAncho: 430, max: 19, min: 14 });
            expect({ detalle: datos.detalle, texto: ajustado.texto }).toEqual({ detalle: datos.detalle, texto: datos.detalle });
            expect(datos.detalle).not.toContain("…");
        }
        expect(vistos.map((v) => v.detalle)).toEqual([
            "Mercado, comisiones y límites de TTCL",
            "Límites, RTP y reglas por juego",
            "Estado, cooldown, límite y avisos",
            "Permisos por canal y rol",
            "Estado, recompensas y categorías",
        ]);
    });

    test("si falla el dibujo sale sin imagen pero con todas las filas y botones", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const p = await pulsar("paneladmin_cfg_tienda", { guildId: nuevoServidor() });
        expect(p.files).toBeUndefined();
        expect(texto(p)).toContain("## 🛒 Tienda");
        expect(ids(p)).toContain("paneladmin_cfg_tienda_edit");
    });
});
