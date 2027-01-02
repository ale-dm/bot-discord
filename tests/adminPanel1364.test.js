// 🍿 Panel admin (#1364): Seerr en Components V2. Portada con una fila por ajuste (estado y botón), subpantalla de
// canales, prompt, resultados y errores con título corto, detalle y vuelta; modales intactos, mismos ids, permisos,
// reglas y auditoría. Casos raros: Seerr sin configurar, límite 0, sin canales, test fallido, Seerr que no responde,
// doble pulsación y muchos canales paginados.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const seerrClient = require("../src/services/seerrClient");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
const ID_CANAL = "123456789012345678";
let n = 0;
const nuevoServidor = () => `g-admin-1364-${++n}`;

function servidor(guildId, canales = {}) {
    const cache = new Map(Object.entries(canales).map(([id, c]) => [id, { id, ...c }]));
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache, fetch: async () => null },
    };
}

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: (id) => valores[id] ?? "",
        getSelectedChannels: () => (valores.canal ? new Map([[valores.canal, {}]]) : new Map()),
        getSelectedRoles: () => new Map(),
        getSelectedUsers: () => new Map(),
        getStringSelectValues: () => null,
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
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
            users: { fetch: async () => ({ send: async () => {} }) },
        },
        message: { id: "msg-1364", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: campos({}),
        values: [],
        ...extra,
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];
const respuestaDe = (i) => ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply);

function comprobarV2(payload, nombre = "") {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, efimero: payload.flags & EPHEMERAL }).toEqual({ nombre, efimero: 0 });
    expect({ nombre, content: payload.content ?? null }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds ?? [] }).toEqual({ nombre, embeds: [] });
    if (payload.attachments !== undefined) expect({ nombre, adjuntos: payload.attachments }).toEqual({ nombre, adjuntos: [] });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({
        nombre,
        caracteres: true,
    });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) if (sel.options) expect(sel.options.length).toBeLessThanOrEqual(25);
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
}

async function cerrar(customId, extra = {}) {
    const { payload } = await pulsar(customId, extra);
    comprobarV2(payload, customId);
    return payload;
}

async function modal(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
}

async function seleccionarCanal(customId, values, extra = {}) {
    const i = interaccion({ customId, values, ...extra });
    await paneladmin.handleChannelSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
}

const siguiente = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

function servidorConfigurado() {
    const g = nuevoServidor();
    guildSettings.setManySettings(g, {
        "seerr.url": "https://seerr.local",
        "seerr.api_key": "clave-de-muestra",
        "seerr.daily_request_limit": 5,
    });
    return g;
}

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
});

afterEach(() => jest.restoreAllMocks());

describe("portada de Seerr", () => {
    test("V2 con una fila por ajuste y su botón, atribución y abajo solo Refrescar y Panel principal", async () => {
        const g = servidorConfigurado();
        guildSettings.setSetting(g, "plex.novedades_channel_id", "999888777666555444");
        seerrClient.addAllowedChannel(g, "222", "dos");
        seerrClient.addAllowedChannel(g, "111", "uno");

        const p = await cerrar("paneladmin_seerr_home", { guildId: g });
        const t = texto(p);
        expect(JSON.stringify(p)).toContain("attachment://");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_test").label).toBe("🔌 Test conexión");
        expect(t).toContain("Servidor Seerr: https://seerr.local · ✅ configurado");
        expect(t).toContain("Límite de peticiones por IA y por persona: 5/día");
        expect(t).toContain("Canales donde se puede pedir/buscar contenido: <#222>, <#111>");
        expect(t).toContain('Avisar cuando llega lo pedido ("ya está en Plex"): sí, mencionando a quien lo pidió en <#999888777666555444>');
        expect(t).toContain("La atribución de quién pide qué se resuelve automáticamente");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_seerr_test",
                "paneladmin_seerr_limit",
                "paneladmin_seerr_avisos",
                "paneladmin_seerr_canales",
                "paneladmin_seerr_home",
                "paneladmin_home",
            ]),
        );
        expect(botones(p).filter((b) => b.label === "Abrir ▸")).toHaveLength(1);
        expect(filas(p)).toHaveLength(1);
        expect(filas(p)[0].components.map((c) => c.label)).toEqual(["🔄 Refrescar", "◀ Panel principal"]);
    });

    test("sin configurar ni canales: lo dice claro y el test explica qué falta", async () => {
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_seerr_home", { guildId: g });
        expect(texto(p)).toContain("Servidor Seerr: no configurado");
        expect(texto(p)).toContain("Canales donde se puede pedir/buscar contenido: todos (sin restricción)");
        expect(texto(p)).toContain('Avisar cuando llega lo pedido ("ya está en Plex"): sí, por DM (no hay canal de novedades de Plex)');

        jest.spyOn(seerrClient, "testConnection").mockResolvedValueOnce({
            ok: false,
            error: "Seerr no está configurado (falta SEERR_URL/SEERR_API_KEY).",
        });
        const test = await cerrar("paneladmin_seerr_test", { guildId: g });
        expect(texto(test)).toContain("## ❌ No se pudo conectar con Seerr");
        expect(texto(test)).toContain("Seerr no está configurado (falta SEERR_URL/SEERR_API_KEY).");
        expect(texto(test)).not.toContain("❌ No se pudo conectar con Seerr: Seerr no está configurado");
        expect(botones(test).find((b) => b.custom_id === "paneladmin_seerr_home")).toBeTruthy();
    });

    test("límite 0 se ve como sin límite y el formulario lo guarda, audita y vuelve en V2", async () => {
        const g = servidorConfigurado();
        guildSettings.setSetting(g, "seerr.daily_request_limit", 0);
        const p = await cerrar("paneladmin_seerr_home", { guildId: g });
        expect(texto(p)).toContain("Límite de peticiones por IA y por persona: 0 (sin límite)");

        const cien = await modal("paneladmin_seerr_limit_modal", { limit: " 0 " }, { guildId: g });
        comprobarV2(cien.payload, "límite 0");
        expect(guildSettings.getSettings(g).seerr.daily_request_limit).toBe(0);
        expect(texto(cien.payload)).toContain("## ✅ Límite diario guardado");
        expect(texto(cien.payload)).toContain("Límite diario de peticiones IA: sin límite.");
        expect(botones(cien.payload).find((b) => b.custom_id === "paneladmin_seerr_home")).toBeTruthy();
        expect(auditoria(g, "seerr.limit.set")).toBe(1);

        const siete = await modal("paneladmin_seerr_limit_modal", { limit: " 7 " }, { guildId: g });
        expect(guildSettings.getSettings(g).seerr.daily_request_limit).toBe(7);
        expect(texto(siete.payload)).toContain("Límite diario de peticiones IA: 7.");
        expect(
            JSON.parse(
                db
                    .prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = ? ORDER BY id DESC LIMIT 1")
                    .get(g, "seerr.limit.set").details,
            ),
        ).toEqual({ limit: 7 });
    });

    test.each([
        ["abc", "no es un número"],
        ["-1", "es negativo"],
        ["Infinity", "no es finito"],
        ["2.5", "no es un entero"],
    ])("límite inválido («%s»: %s) avisa en V2 con vuelta y no cambia el ajuste", async (valor) => {
        const g = servidorConfigurado();
        const { payload } = await modal("paneladmin_seerr_limit_modal", { limit: valor }, { guildId: g });
        comprobarV2(payload, "límite inválido");
        expect(texto(payload)).toContain("## ❌ Límite no válido");
        expect(texto(payload)).toContain("Pon un número entero, 0 o más.");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_seerr_home")).toBeTruthy();
        expect(guildSettings.getSettings(g).seerr.daily_request_limit).toBe(5);
        expect(auditoria(g, "seerr.limit.set")).toBe(0);
    });
});

describe("test de conexión y avisos", () => {
    test("test correcto: título corto, versión en el detalle y vuelta a Seerr", async () => {
        const g = servidorConfigurado();
        const prueba = jest.spyOn(seerrClient, "testConnection").mockResolvedValueOnce({ ok: true, version: "2.1.0" });
        const { payload, i } = await pulsar("paneladmin_seerr_test", { guildId: g });
        comprobarV2(payload, "test correcto");
        expect(prueba).toHaveBeenCalledWith(g);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(texto(payload)).toContain("## ✅ Conexión con Seerr correcta");
        expect(texto(payload)).toContain("Versión **2.1.0**.");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_seerr_home")).toBeTruthy();
    });

    test("test fallido y Seerr que no responde: título corto y el motivo en el detalle", async () => {
        const g = servidorConfigurado();
        jest.spyOn(seerrClient, "testConnection").mockResolvedValueOnce({ ok: false, error: "ECONNREFUSED" });
        const fallido = await cerrar("paneladmin_seerr_test", { guildId: g });
        expect(texto(fallido)).toContain("## ❌ No se pudo conectar con Seerr");
        expect(texto(fallido)).toContain("ECONNREFUSED");
        expect(texto(fallido)).not.toContain("❌ No se pudo conectar con Seerr: ECONNREFUSED");

        jest.spyOn(seerrClient, "testConnection").mockResolvedValueOnce({ ok: false, error: "timeout of 10000ms exceeded" });
        const sinRespuesta = await cerrar("paneladmin_seerr_test", { guildId: g });
        expect(texto(sinRespuesta)).toContain("## ❌ No se pudo conectar con Seerr");
        expect(texto(sinRespuesta)).toContain("timeout of 10000ms exceeded");

        jest.spyOn(seerrClient, "testConnection").mockRejectedValueOnce(new Error("socket hang up"));
        const excepcion = await cerrar("paneladmin_seerr_test", { guildId: g });
        expect(texto(excepcion)).toContain("## ❌ No se pudo conectar con Seerr");
        expect(texto(excepcion)).toContain("socket hang up");
    });

    test("los avisos se alternan dos veces seguidas, auditan cada pulsación y repintan la portada", async () => {
        const g = servidorConfigurado();
        expect(guildSettings.getSettings(g).seerr.avisar_disponible).toBe(true);

        const apagar = await cerrar("paneladmin_seerr_avisos", { guildId: g });
        expect(guildSettings.getSettings(g).seerr.avisar_disponible).toBe(false);
        expect(texto(apagar)).toContain('Avisar cuando llega lo pedido ("ya está en Plex"): no');
        expect(botones(apagar).find((b) => b.custom_id === "paneladmin_seerr_avisos").label).toBe("🔔 Avisar al llegar");
        expect(auditoria(g, "seerr.avisos")).toBe(1);

        const encender = await cerrar("paneladmin_seerr_avisos", { guildId: g });
        expect(guildSettings.getSettings(g).seerr.avisar_disponible).toBe(true);
        expect(botones(encender).find((b) => b.custom_id === "paneladmin_seerr_avisos").label).toBe("🔕 No avisar al llegar");
        expect(auditoria(g, "seerr.avisos")).toBe(2);
    });
});

describe("canales de Seerr", () => {
    test("sin canales: estado claro, Permitir activo y Quitar / Sin restricción deshabilitados", async () => {
        const g = servidorConfigurado();
        const p = await cerrar("paneladmin_seerr_canales", { guildId: g });
        expect(JSON.stringify(p)).toContain("attachment://");
        expect(texto(p)).toContain("Canales donde se puede pedir/buscar contenido: todos (sin restricción)");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_channel_add").disabled).toBe(false);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_channel_remove").disabled).toBe(true);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_channel_clear").disabled).toBe(true);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_home")).toBeTruthy();
    });

    test("con canales: se listan, Permitir abre el prompt en V2 y elegir el canal guarda, audita y vuelve a Canales", async () => {
        const g = servidorConfigurado();
        seerrClient.addAllowedChannel(g, "222", "dos");
        seerrClient.addAllowedChannel(g, "111", "uno");
        const p = await cerrar("paneladmin_seerr_canales", { guildId: g });
        expect(texto(p)).toContain("Canales donde se puede pedir/buscar contenido: <#222>, <#111>");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_channel_remove").disabled).toBe(false);
        expect(botones(p).find((b) => b.custom_id === "paneladmin_seerr_channel_clear").disabled).toBe(false);

        const prompt = await cerrar("paneladmin_seerr_channel_add", { guildId: g });
        expect(ids(prompt)).toContain("paneladmin_seerr_channel_add_select");
        expect(botones(prompt).find((b) => b.custom_id === "paneladmin_seerr_canales")).toBeTruthy();

        const guild = servidor(g, { [ID_CANAL]: { name: "peticiones" } });
        const { payload } = await seleccionarCanal("paneladmin_seerr_channel_add_select", [ID_CANAL], { guildId: g, guild });
        comprobarV2(payload, "canal permitido");
        expect(seerrClient.getAllowedChannels(g).map((c) => c.channelId)).toEqual(["222", ID_CANAL, "111"]);
        expect(texto(payload)).toContain("## ✅ Seerr permitido");
        expect(texto(payload)).toContain(`Se puede pedir/buscar en <#${ID_CANAL}>.`);
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_seerr_canales")).toBeTruthy();
        expect(auditoria(g, "seerr.channels.add")).toBe(1);
    });

    test("si el canal no está en caché lo añade sin nombre", async () => {
        const g = servidorConfigurado();
        await seleccionarCanal("paneladmin_seerr_channel_add_select", [ID_CANAL], { guildId: g });
        expect(seerrClient.getAllowedChannels(g)).toEqual([{ channelId: ID_CANAL, channelName: null }]);
    });

    test("quitar canal: sin elegir avisa; con canal lo quita, audita y vuelve a Canales", async () => {
        const g = servidorConfigurado();
        seerrClient.addAllowedChannel(g, ID_CANAL, "x");
        const sinCanal = await modal("paneladmin_seerr_channel_remove_modal", {}, { guildId: g });
        comprobarV2(sinCanal.payload, "sin canal");
        expect(texto(sinCanal.payload)).toContain("Elige un canal.");
        expect(botones(sinCanal.payload).find((b) => b.custom_id === "paneladmin_seerr_canales")).toBeTruthy();
        expect(seerrClient.getAllowedChannels(g)).toHaveLength(1);

        const { payload } = await modal("paneladmin_seerr_channel_remove_modal", { canal: ID_CANAL }, { guildId: g });
        comprobarV2(payload, "canal quitado");
        expect(seerrClient.getAllowedChannels(g)).toEqual([]);
        expect(texto(payload)).toContain("## ✅ Canal quitado");
        expect(texto(payload)).toContain(`Se ha quitado <#${ID_CANAL}> de la lista de Seerr.`);
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_seerr_canales")).toBeTruthy();
        expect(
            JSON.parse(
                db
                    .prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = ? ORDER BY id DESC LIMIT 1")
                    .get(g, "seerr.channels.remove").details,
            ),
        ).toEqual({ channelId: ID_CANAL });
    });

    test("sin restricción vacía la lista, audita y vuelve a Canales; pulsarlo dos veces no rompe", async () => {
        const g = servidorConfigurado();
        seerrClient.addAllowedChannel(g, "111", "uno");
        const primera = await cerrar("paneladmin_seerr_channel_clear", { guildId: g });
        expect(texto(primera)).toContain("## ✅ Sin restricción");
        expect(texto(primera)).toContain("Se puede pedir/buscar en Seerr en cualquier canal.");
        expect(botones(primera).find((b) => b.custom_id === "paneladmin_seerr_canales")).toBeTruthy();
        expect(seerrClient.getAllowedChannels(g)).toEqual([]);
        expect(auditoria(g, "seerr.channels.clear")).toBe(1);

        await cerrar("paneladmin_seerr_channel_clear", { guildId: g });
        expect(auditoria(g, "seerr.channels.clear")).toBe(2);
    });
});

describe("modales, ids anteriores y permisos", () => {
    test("los modales de límite y quitar canal conservan sus ids y campos", async () => {
        const g = servidorConfigurado();
        const i = interaccion({ customId: "paneladmin_seerr_limit", guildId: g });
        await paneladmin.handleButton(i.client, i);
        const modalLimite = ultimo(i.showModal);
        expect(modalLimite.data.custom_id).toBe("paneladmin_seerr_limit_modal");
        expect(modalLimite.components[0].components[0].data.custom_id).toBe("limit");

        const j = interaccion({ customId: "paneladmin_seerr_channel_remove", guildId: g });
        await paneladmin.handleButton(j.client, j);
        const modalCanal = ultimo(j.showModal);
        expect(modalCanal.data.custom_id).toBe("paneladmin_seerr_channel_remove_modal");
        expect(modalCanal.toJSON().components[0].component.custom_id).toBe("channel_id");
    });

    test("los ids de mensajes ya abiertos siguen funcionando en V2", async () => {
        const g = servidorConfigurado();
        seerrClient.addAllowedChannel(g, "111", "uno");
        await cerrar("paneladmin_seerr_home_p_2", { guildId: g });
        await cerrar("paneladmin_seerr_home", { guildId: g });
        await cerrar("paneladmin_seerr_canales", { guildId: g });
        expect(
            await require("../src/adminPanel/seerr").handleSeerrButton(interaccion({ guildId: g, customId: "paneladmin_otra_cosa" })),
        ).toBe(false);
        expect(
            await require("../src/adminPanel/seerr").handleSeerrChannelSelect(interaccion({ guildId: g, customId: "otro", values: [] })),
        ).toBe(false);
        expect(
            await require("../src/adminPanel/seerr").handleSeerrModal(interaccion({ guildId: g, customId: "paneladmin_otro_modal" })),
        ).toBe(false);
    });

    test("sin permiso de admin no se abre ni se ejecuta nada", async () => {
        const g = servidorConfigurado();
        seerrClient.addAllowedChannel(g, "111", "uno");
        for (const customId of [
            "paneladmin_seerr_home",
            "paneladmin_seerr_canales",
            "paneladmin_seerr_test",
            "paneladmin_seerr_limit",
            "paneladmin_seerr_avisos",
            "paneladmin_seerr_channel_add",
            "paneladmin_seerr_channel_remove",
            "paneladmin_seerr_channel_clear",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
        }
        const sel = await seleccionarCanal("paneladmin_seerr_channel_add_select", [ID_CANAL], { guildId: g, admin: false });
        expect(ultimo(sel.i.reply).content).toBe("No tienes permisos.");
        const m = await modal("paneladmin_seerr_limit_modal", { limit: "1" }, { guildId: g, admin: false });
        expect(ultimo(m.i.reply).content).toBe("No tienes permisos.");
        expect(seerrClient.getAllowedChannels(g)).toHaveLength(1);
        expect(guildSettings.getSettings(g).seerr.daily_request_limit).toBe(5);
        expect(auditoria(g, "seerr.channels.add")).toBe(0);
        expect(auditoria(g, "seerr.channels.clear")).toBe(0);
    });

    test("pulsar dos veces seguidas Refrescar no falla", async () => {
        const g = servidorConfigurado();
        await cerrar("paneladmin_seerr_home", { guildId: g });
        await cerrar("paneladmin_seerr_home", { guildId: g });
        expect(auditoria(g, "seerr.avisos")).toBe(0);
    });
});

describe("muchos canales", () => {
    test("100 canales: la portada resume y Canales se pagina sin perder ninguno dentro de los límites de V2", async () => {
        const g = servidorConfigurado();
        const canales = [];
        for (let i = 0; i < 100; i++) {
            const id = String(300000000000000000n + BigInt(i));
            canales.push({ channelId: id, channelName: `canal-${String(i).padStart(3, "0")}` });
            seerrClient.addAllowedChannel(g, id, canales[i].channelName);
        }
        const home = await cerrar("paneladmin_seerr_home", { guildId: g });
        expect(texto(home)).toContain("abre Canales para verlos");
        expect(texto(home)).toContain("… y ");

        const paginas = [];
        let id = "paneladmin_seerr_canales";
        for (let i = 0; i < 60 && id; i++) {
            const p = await cerrar(id, { guildId: g });
            expect(filas(p).length).toBeLessThanOrEqual(5);
            paginas.push(p);
            id = siguiente(p);
        }
        expect(paginas.length).toBeGreaterThan(1);
        const todo = paginas.map(texto).join("\n");
        for (const idCanal of canales.map((c) => c.channelId)) expect(todo).toContain(`<#${idCanal}>`);
        const fuera = await cerrar("paneladmin_seerr_canales_p_999", { guildId: g });
        expect(texto(fuera)).toContain(`<#${canales[99].channelId}>`);
    });
});
