// 🎬 Panel admin (#1363): Plex en Components V2. Portada con cabecera dibujada, datos del servidor y vínculos
// paginados; trofeos con contadores y acciones en filas; gordos, ranking, idiomas, anime y reseñas (selector
// paginado, confirmación con el texto entero y resultados con vuelta). Conserva ids de siempre, permisos, reglas y
// auditoría; los casos raros (sin vínculos, 100 vinculados, Tautulli caído, sin canales, trofeo o reseña ya borrados,
// 25 trofeos, doble pulsación) no rompen ni pasan los límites de Discord.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const plexHistorial = require("../src/systems/plexHistorial");
const tautulli = require("../src/services/tautulliClient");
const adminAudit = require("../src/systems/adminAudit");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
let relleno = 0;
const nuevoServidor = () => `g-admin-1363-${++n}`;

function servidor(guildId, nombres = {}) {
    const members = new Map(Object.entries(nombres).map(([id, nombre]) => [id, { displayName: nombre }]));
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: members, fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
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
        message: { id: "msg-1363", flags: FLAG_V2, attachments: [], components: [] },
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

async function selectMenu(customId, values, extra = {}) {
    const i = interaccion({ customId, values, ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
}

const siguiente = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;
const idsBotonesHome = [
    "paneladmin_plex_test",
    "paneladmin_plex_vinculos",
    "paneladmin_plex_canales",
    "paneladmin_plex_historial",
    "paneladmin_plex_trofeos",
    "paneladmin_plex_resenas",
    "paneladmin_plex_home",
    "paneladmin_home",
];

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
});

afterEach(() => jest.restoreAllMocks());

function resena(guildId, userId, { titulo = "Dune", anio = 2024, nota = 8, texto: cuerpo = "Buena", oculto = 0, spoilers = 0 } = {}) {
    const ahora = 1000 + ++relleno;
    db.prepare(
        `INSERT INTO plex_resenas (guildId, userId, clave, tipo, titulo, anio, nota, texto, spoilers, me_gusta, oculto, creado_en, actualizado_en)
         VALUES (?, ?, ?, 'movie', ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    ).run(guildId, userId, `peli:${titulo.toLowerCase()}|${anio}`, titulo, anio, nota, cuerpo, spoilers, oculto, ahora, ahora);
}

describe("portada de Plex", () => {
    test("sin vínculos ni canales: V2, una fila por cosa con su estado y su botón, y el texto de siempre", async () => {
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_plex_home", { guildId: g });
        const t = texto(p);
        expect(JSON.stringify(p)).toContain("attachment://");
        expect(t).toContain("Servidor Tautulli: no configurado");
        expect(t).toContain("Canal de novedades: desactivado");
        expect(t).toContain("📣 Ranking semanal: sin canal");
        expect(t).toContain("Canales donde se puede preguntar por Plex: todos (sin restricción)");
        expect(t).toContain("**Vinculados (0)**");
        expect(t).toContain("Nadie vinculado todavía.");
        expect(ids(p)).toEqual(expect.arrayContaining(idsBotonesHome));
        expect(botones(p).filter((b) => b.label === "Abrir ▸")).toHaveLength(4);
        expect(ids(p)).not.toContain("paneladmin_plex_link");
        expect(ids(p)).not.toContain("paneladmin_plex_ranking");
        expect(botones(p).some((b) => b.label === "▶")).toBe(false);
    });

    test("las subpantallas de Vínculos y Canales conservan sus ids de siempre y vuelven a Plex", async () => {
        const g = nuevoServidor();
        const vin = await cerrar("paneladmin_plex_vinculos", { guildId: g });
        expect(ids(vin)).toEqual(
            expect.arrayContaining([
                "paneladmin_plex_link",
                "paneladmin_plex_unlink",
                "paneladmin_plex_resync",
                "paneladmin_plex_vinculos",
                "paneladmin_plex_home",
            ]),
        );
        expect(texto(vin)).toContain("Nadie vinculado todavía.");
        expect(botones(vin).find((b) => b.custom_id === "paneladmin_plex_home").label).toBe("◀ Plex");

        const can = await cerrar("paneladmin_plex_canales", { guildId: g });
        expect(ids(can)).toEqual(
            expect.arrayContaining([
                "paneladmin_plex_novedades_channel",
                "paneladmin_plex_novedades_clear",
                "paneladmin_plex_ranking",
                "paneladmin_plex_channel_add",
                "paneladmin_plex_channel_remove",
                "paneladmin_plex_channel_clear",
                "paneladmin_plex_canales",
                "paneladmin_plex_home",
            ]),
        );
        expect(texto(can)).toContain("Canal de novedades: desactivado");
        expect(texto(can)).toContain("Canales donde se puede preguntar por Plex: todos (sin restricción)");
    });

    test("100 vinculados con nombres largos se paginan de 5 en 5 sin perder ninguno y una página fuera de rango se ajusta", async () => {
        const g = nuevoServidor();
        const nombres = [];
        for (let i = 0; i < 100; i++) {
            const nombre = (`Plex ${String(i).padStart(3, "0")} ` + "p".repeat(90)).slice(0, 100);
            plexLinks.setLink(g, String(300000000000000000n + BigInt(i)), String(i + 1), nombre);
            nombres.push(nombre);
        }
        const vistas = [];
        let id = "paneladmin_plex_vinculos";
        for (let pagina = 0; pagina < 40 && id; pagina++) {
            const p = await cerrar(id, { guildId: g });
            expect(filas(p).length).toBeLessThanOrEqual(5);
            vistas.push(p);
            id = siguiente(p);
        }
        expect(vistas.length).toBeGreaterThan(1);
        expect(texto(vistas[0])).toContain("**Vinculados (100)**");
        expect(texto(vistas[0])).not.toContain("### <@");
        const todo = vistas.map(texto).join("\n");
        for (const nombre of nombres) expect(todo).toContain(nombre);
        const fuera = await cerrar("paneladmin_plex_home_p_999", { guildId: g });
        expect(texto(fuera)).toContain(nombres[99]);
        await cerrar("paneladmin_plex_home_p_0", { guildId: g });
    });

    test("pulsar dos veces seguidas Refrescar no falla y la auditoría de una acción no se duplica al repetirla", async () => {
        const g = nuevoServidor();
        await cerrar("paneladmin_plex_home", { guildId: g });
        await cerrar("paneladmin_plex_home", { guildId: g });
        await cerrar("paneladmin_plex_novedades_clear", { guildId: g });
        await cerrar("paneladmin_plex_novedades_clear", { guildId: g });
        expect(auditoria(g, "plex.novedades.clear")).toBe(2);
    });

    test("sin permiso de admin no se abre ni se ejecuta nada", async () => {
        const g = nuevoServidor();
        for (const customId of [
            "paneladmin_plex_home",
            "paneladmin_plex_vinculos",
            "paneladmin_plex_canales",
            "paneladmin_plex_trofeos",
            "paneladmin_plex_resenas",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
        }
        const i = interaccion({ customId: "paneladmin_plex_anime_select", guildId: g, admin: false, values: ["3"] });
        await paneladmin.handleStringSelect(i.client, i);
        expect(ultimo(i.reply).content).toBe("No tienes permisos.");
        const m = interaccion({ customId: "paneladmin_plex_trofeo_modal", guildId: g, admin: false, fields: campos({}) });
        await paneladmin.handleModal(m.client, m);
        expect(ultimo(m.reply).content).toBe("No tienes permisos.");
    });
});

describe("acciones y resultados de la portada", () => {
    test("test de conexión, resincronizar e historial con Tautulli caído: título corto, detalle y vuelta a su pantalla", async () => {
        const g = nuevoServidor();
        jest.spyOn(tautulli, "testConnection").mockResolvedValueOnce({ ok: false, error: "ECONNREFUSED" });
        const test = await cerrar("paneladmin_plex_test", { guildId: g });
        expect(texto(test)).toContain("## ❌ No se pudo conectar con Tautulli");
        expect(texto(test)).toContain("ECONNREFUSED");
        expect(texto(test)).not.toContain("❌ No se pudo conectar con Tautulli: ECONNREFUSED");
        expect(botones(test).find((b) => b.custom_id === "paneladmin_plex_home")).toBeTruthy();

        jest.spyOn(tautulli, "getUsers").mockRejectedValueOnce(new Error("timeout"));
        const resync = await cerrar("paneladmin_plex_resync", { guildId: g });
        expect(texto(resync)).toContain("## ❌ No se pudo consultar Tautulli");
        expect(texto(resync)).toContain("timeout");
        expect(botones(resync).find((b) => b.custom_id === "paneladmin_plex_vinculos")).toBeTruthy();

        jest.spyOn(plexHistorial, "sincronizarYCalcular").mockRejectedValueOnce(new Error("Tautulli caído"));
        const hist = await cerrar("paneladmin_plex_historial", { guildId: g });
        expect(texto(hist)).toContain("## ❌ No se pudo sincronizar el historial");
        expect(texto(hist)).toContain("Tautulli caído");
        expect(botones(hist).find((b) => b.custom_id === "paneladmin_plex_home")).toBeTruthy();
    });

    test("test de conexión y resincronizar correctos mantienen el texto de siempre y la auditoría", async () => {
        const g = nuevoServidor();
        jest.spyOn(tautulli, "testConnection").mockResolvedValueOnce({ ok: true, userCount: 4 });
        expect(texto(await cerrar("paneladmin_plex_test", { guildId: g }))).toContain(
            "✅ Conexión con Tautulli correcta. 4 usuarios visibles.",
        );
        jest.spyOn(tautulli, "getUsers").mockResolvedValueOnce([{ user_id: 1, username: "ana" }]);
        plexLinks.setLink(g, "disc-1", "2", "ana");
        const r = await cerrar("paneladmin_plex_resync", { guildId: g });
        expect(texto(r)).toContain("🔄 Revisados 1 vínculos contra Tautulli (1 usuarios).");
        expect(texto(r)).toContain("✅ Actualizados: ana");
        expect(botones(r).find((b) => b.custom_id === "paneladmin_plex_vinculos")).toBeTruthy();
        expect(adminAudit.listRecent(g, 10)[0].action).toBe("plex.relink_all");
        expect(plexLinks.getLinkByDiscordId(g, "disc-1").tautulliUserId).toBe("1");
    });

    test("elegir canal de novedades, permitir canal y quitar la restricción guardan, auditan y vuelven a Plex", async () => {
        const g = nuevoServidor();
        const ch = await interaccion({
            customId: "paneladmin_plex_novedades_channel_select",
            guildId: g,
            values: ["123"],
        });
        await paneladmin.handleChannelSelect(ch.client, ch);
        expect(guildSettings.getSettings(g).plex.novedades_channel_id).toBe("123");
        comprobarV2(respuestaDe(ch), "canal novedades");
        expect(texto(respuestaDe(ch))).toContain("✅ Canal de novedades: <#123>");
        expect(botones(respuestaDe(ch)).find((b) => b.custom_id === "paneladmin_plex_canales")).toBeTruthy();

        const add = interaccion({ customId: "paneladmin_plex_channel_add_select", guildId: g, values: ["456"] });
        add.guild.channels.cache.set("456", { id: "456", name: "cine" });
        await paneladmin.handleChannelSelect(add.client, add);
        expect(texto(respuestaDe(add))).toContain("✅ Plex permitido en <#456>.");
        expect(botones(respuestaDe(add)).find((b) => b.custom_id === "paneladmin_plex_canales")).toBeTruthy();
        expect(tautulli.getAllowedChannels(g).map((c) => c.channelId)).toEqual(["456"]);

        const clear = await cerrar("paneladmin_plex_channel_clear", { guildId: g });
        expect(texto(clear)).toContain("✅ Sin restricción: se puede preguntar por Plex en cualquier canal.");
        expect(botones(clear).find((b) => b.custom_id === "paneladmin_plex_canales")).toBeTruthy();
        expect(tautulli.getAllowedChannels(g)).toEqual([]);
        expect(auditoria(g, "plex.channels.clear")).toBe(1);
    });

    test("desvincular, desactivar novedades y sincronizar desde Trofeos vuelven a su subpantalla", async () => {
        const g = nuevoServidor();
        const unlink = interaccion({ customId: "paneladmin_plex_unlink_select", guildId: g, values: ["disc-1"] });
        await paneladmin.handleUserSelect(unlink.client, unlink);
        comprobarV2(respuestaDe(unlink), "desvincular");
        expect(texto(respuestaDe(unlink))).toContain("✅ <@disc-1> desvinculado de Plex.");
        expect(botones(respuestaDe(unlink)).find((b) => b.custom_id === "paneladmin_plex_vinculos")).toBeTruthy();

        const clear = await cerrar("paneladmin_plex_novedades_clear", { guildId: g });
        expect(botones(clear).find((b) => b.custom_id === "paneladmin_plex_canales")).toBeTruthy();

        jest.spyOn(plexHistorial, "sincronizarYCalcular").mockRejectedValueOnce(new Error("caído"));
        const hist = await cerrar("paneladmin_plex_historial_trofeos", { guildId: g });
        expect(texto(hist)).toContain("## ❌ No se pudo sincronizar el historial");
        expect(botones(hist).find((b) => b.custom_id === "paneladmin_plex_trofeos")).toBeTruthy();
    });

    test("los modales de vincular, quitar canal, importación y trofeo nuevo dicen lo mismo y vuelven a su pantalla", async () => {
        const g = nuevoServidor();
        jest.spyOn(tautulli, "getUsers").mockResolvedValue([{ user_id: 42, username: "Ana_Plex", friendly_name: "Ana" }]);
        const vinc = await modal("paneladmin_plex_link_modal_disc-9", { plex_username: "ana_plex" }, { guildId: g });
        comprobarV2(vinc.payload, "vincular");
        expect(texto(vinc.payload)).toContain("✅ <@disc-9> vinculado a **Ana_Plex**.");
        expect(botones(vinc.payload).find((b) => b.custom_id === "paneladmin_plex_vinculos")).toBeTruthy();
        expect(plexLinks.getLinkByDiscordId(g, "disc-9").tautulliUserId).toBe("42");

        const quitar = await modal("paneladmin_plex_channel_remove_modal", { canal: "456" }, { guildId: g });
        expect(texto(quitar.payload)).toContain("✅ Canal quitado de la lista de Plex.");
        expect(botones(quitar.payload).find((b) => b.custom_id === "paneladmin_plex_canales")).toBeTruthy();
        const sinCanal = await modal("paneladmin_plex_channel_remove_modal", {}, { guildId: g });
        expect(texto(sinCanal.payload)).toContain("Elige un canal.");

        const imp = await modal("paneladmin_plex_importacion_modal", { pct: "25" }, { guildId: g });
        expect(texto(imp.payload)).toContain("da ahora el **25 %** de las monedas");
        const impMal = await modal("paneladmin_plex_importacion_modal", { pct: "150" }, { guildId: g });
        expect(texto(impMal.payload)).toContain("❌ Tiene que ser un número de 0 a 100.");

        jest.spyOn(plexHistorial, "actualizarLogros").mockResolvedValue([]);
        const trofeo = await modal(
            "paneladmin_plex_trofeo_modal",
            { nombre: "Maratón", condicion: "peliculas 500", recompensa: "1500" },
            { guildId: g },
        );
        expect(texto(trofeo.payload)).toContain("✅ Trofeo **Maratón** creado");
        expect(texto(trofeo.payload)).toContain("Se calcula ya para los vinculados");
        expect(adminAudit.listRecent(g, 10).some((a) => a.action === "plex.trofeo.crear")).toBe(true);
    });

    test("los prompts de vincular, desvincular, novedades y canal siguen con sus mismos ids", async () => {
        const g = nuevoServidor();
        for (const [customId, selectId] of [
            ["paneladmin_plex_link", "paneladmin_plex_link_select"],
            ["paneladmin_plex_unlink", "paneladmin_plex_unlink_select"],
            ["paneladmin_plex_novedades_channel", "paneladmin_plex_novedades_channel_select"],
            ["paneladmin_plex_channel_add", "paneladmin_plex_channel_add_select"],
        ]) {
            const { payload } = await pulsar(customId, { guildId: g });
            const j = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
            expect(JSON.stringify(j)).toContain(selectId);
        }
    });
});

describe("trofeos, gordos, ranking, anime e idiomas", () => {
    test("🏆 Trofeos en V2 con sus contadores y acciones; 25 trofeos de admin paginados y el selector con 25 opciones", async () => {
        const g = nuevoServidor();
        for (let i = 0; i < 25; i++)
            plexTrofeos.crearAdmin(
                g,
                { nombre: `Trofeo administrado ${i}`, condicion: `genero:Ciencia ficción ${i + 1}`, recompensa: "5000" },
                ADMIN,
            );
        const p = await cerrar("paneladmin_plex_trofeos", { guildId: g });
        expect(JSON.stringify(p)).toContain("attachment://");
        expect(texto(p)).toContain("Trofeos de admin (25)");
        expect(texto(p)).toContain("Datos e importación");
        expect(texto(p)).toContain("Consultas");
        expect(texto(p)).toContain("• ");
        expect(texto(p)).not.toContain("### •");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_plex_trofeo_crear",
                "paneladmin_plex_trofeo_borrar",
                "paneladmin_plex_anime",
                "paneladmin_plex_historial_trofeos",
                "paneladmin_plex_importacion",
                "paneladmin_plex_gordos",
                "paneladmin_plex_idiomas",
                "paneladmin_plex_trofeos",
                "paneladmin_plex_home",
            ]),
        );
        expect(siguiente(p)).toBe("paneladmin_plex_trofeos_p_1");
        const paginas = [p];
        let id = siguiente(p);
        for (let i = 0; id && i < 20; i++) {
            const q = await cerrar(id, { guildId: g });
            paginas.push(q);
            id = siguiente(q);
        }
        expect(paginas.length).toBeGreaterThan(1);
        const todo = paginas.map(texto).join("\n");
        for (let i = 0; i < 25; i++) expect(todo).toContain(`Trofeo administrado ${i}`);
        const selector = await cerrar("paneladmin_plex_trofeo_borrar", { guildId: g });
        const opciones = selects(selector)[0].options;
        expect(opciones).toHaveLength(25);
        expect(ids(selector)).toContain("paneladmin_plex_trofeos");

        const idPrimero = opciones[0].value;
        const borrado = await selectMenu("paneladmin_plex_trofeo_borrar_select", [idPrimero], { guildId: g });
        comprobarV2(borrado.payload, "borrar trofeo");
        expect(texto(borrado.payload)).toContain("✅ Trofeo borrado.");
        expect(botones(borrado.payload).some((b) => b.custom_id === "paneladmin_plex_trofeos")).toBe(true);
        const otraVez = await selectMenu("paneladmin_plex_trofeo_borrar_select", [idPrimero], { guildId: g });
        expect(texto(otraVez.payload)).toContain("Ese trofeo ya no existía.");
    });

    test("trofeo borrado a la vez: el selector responde que ya no existía y no rompe", async () => {
        const g = nuevoServidor();
        const t = plexTrofeos.crearAdmin(g, { nombre: "Efímero", condicion: "horas 1", recompensa: "10" }, ADMIN);
        plexTrofeos.borrar(g, t.trofeo.id);
        const r = await selectMenu("paneladmin_plex_trofeo_borrar_select", [t.trofeo.id], { guildId: g });
        comprobarV2(r.payload, "trofeo borrado a la vez");
        expect(texto(r.payload)).toContain("Ese trofeo ya no existía.");
    });

    test("🎰 Gordos abre la pantalla V2 con sus tres selectores y elegir rol guarda, audita y repinta", async () => {
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_plex_gordos", { guildId: g });
        expect(texto(p)).toContain("🎰 Roles por 🎰 Gordos del Plex");
        const menus = filas(p)
            .flatMap((f) => f.components)
            .filter((c) => String(c.custom_id).startsWith("paneladmin_plex_gordos_rol_"));
        expect(menus.map((m) => m.custom_id)).toEqual([
            "paneladmin_plex_gordos_rol_1",
            "paneladmin_plex_gordos_rol_5",
            "paneladmin_plex_gordos_rol_10",
        ]);
        expect(botones(p).some((b) => b.custom_id === "paneladmin_plex_trofeos")).toBe(true);
        const i = interaccion({
            customId: "paneladmin_plex_gordos_rol_5",
            guildId: g,
            values: ["rol5"],
        });
        await paneladmin.handleRoleSelect(i.client, i);
        comprobarV2(respuestaDe(i), "rol de gordos");
        expect(guildSettings.getSettings(g).plex.rol_gordos_5).toBe("rol5");
        expect(texto(respuestaDe(i))).toContain("5 → <@&rol5>");
        expect(auditoria(g, "plex.gordos.rol")).toBe(1);
    });

    test("📣 Ranking en V2: vista previa, canal y publicar con vuelta; sin canal publicar está deshabilitado", async () => {
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_plex_ranking", { guildId: g });
        expect(texto(p)).toContain("El ranking de Plex se publica cada lunes a las 10:00 en **ningún canal**");
        expect(texto(p)).toContain("🍿 **Ranking semanal de Plex**");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_plex_ranking_publicar").disabled).toBe(true);
        expect(botones(p).some((b) => b.custom_id === "paneladmin_plex_canales")).toBe(true);
        expect(botones(p).some((b) => b.custom_id === "paneladmin_plex_home")).toBe(false);

        const sel = interaccion({ customId: "paneladmin_plex_ranking_canal_select", guildId: g, values: ["777"] });
        await paneladmin.handleChannelSelect(sel.client, sel);
        comprobarV2(respuestaDe(sel), "canal ranking");
        expect(guildSettings.getSettings(g).plex.ranking_canal).toBe("777");
        expect(texto(respuestaDe(sel))).toContain("en <#777>");
        expect(botones(respuestaDe(sel)).find((b) => b.custom_id === "paneladmin_plex_ranking_publicar").disabled).toBe(false);

        jest.spyOn(require("../src/systems/plexRankingSemanal"), "publicar").mockResolvedValueOnce({
            ok: true,
            semana: { lunes: "2026-09-28" },
        });
        const pub = await cerrar("paneladmin_plex_ranking_publicar", { guildId: g });
        expect(texto(pub)).toContain("✅ Ranking semanal publicado.");
        expect(botones(pub).some((b) => b.custom_id === "paneladmin_plex_canales")).toBe(true);
        jest.spyOn(require("../src/systems/plexRankingSemanal"), "publicar").mockResolvedValueOnce({
            ok: false,
            motivo: "No hay canal para el ranking semanal.",
            semana: { lunes: "2026-09-28" },
        });
        const mal = await cerrar("paneladmin_plex_ranking_publicar", { guildId: g });
        expect(texto(mal)).toContain("## ❌ No se pudo publicar el ranking semanal");
        expect(texto(mal)).toContain("No hay canal para el ranking semanal.");
    });

    test("🎌 Anime: el prompt de siempre y elegir bibliotecas devuelve el aviso en V2 con vuelta; Tautulli caído avisa", async () => {
        const g = nuevoServidor();
        jest.spyOn(tautulli, "getLibraries").mockResolvedValueOnce([
            { section_id: 1, section_name: "Películas", section_type: "movie", count: 900 },
            { section_id: 3, section_name: "Anime", section_type: "show", count: 40 },
        ]);
        const { payload } = await pulsar("paneladmin_plex_anime", { guildId: g });
        expect(JSON.stringify(payload)).toContain("paneladmin_plex_anime_select");
        const sel = await selectMenu("paneladmin_plex_anime_select", ["3"], { guildId: g });
        comprobarV2(sel.payload, "anime elegido");
        expect(texto(sel.payload)).toContain("✅ Cuentan como anime esa biblioteca.");
        expect(guildSettings.getSettings(g).plex.bibliotecas_anime).toBe("3");
        expect(botones(sel.payload).some((b) => b.custom_id === "paneladmin_plex_trofeos")).toBe(true);

        jest.spyOn(tautulli, "getLibraries").mockRejectedValueOnce(new Error("ECONNREFUSED"));
        const mal = await cerrar("paneladmin_plex_anime", { guildId: g });
        expect(texto(mal)).toContain("## ❌ No se pudo consultar Tautulli");
        expect(texto(mal)).toContain("ECONNREFUSED");
        expect(texto(mal)).not.toContain("❌ No se pudo consultar Tautulli: ECONNREFUSED");
    });

    test("🔍 Idiomas en V2: audio, subtítulos, raros y vuelta", async () => {
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_plex_idiomas", { guildId: g });
        expect(JSON.stringify(p)).toContain("attachment://");
        expect(texto(p)).toContain("De lo visto por los vinculados:");
        expect(texto(p)).toContain("🔊 Audio");
        expect(texto(p)).toContain("💬 Subtítulos");
        expect(texto(p)).toContain("❓ Nombres que no se reconocen (últimas 15)");
        expect(texto(p)).toContain("Si sale algo raro: plexIdiomas.codigoIdioma. El latino no cuenta como castellano.");
        expect(botones(p).some((b) => b.custom_id === "paneladmin_plex_trofeos")).toBe(true);
    });
});

describe("⭐ Reseñas", () => {
    test("pantalla V2 con contadores; activar y desactivar dos veces deja como estaba y audita cada pulsación", async () => {
        const g = nuevoServidor();
        resena(g, "ana", { titulo: "Dune", oculto: 0 });
        resena(g, "luis", { titulo: "Dune", oculto: 1 });
        const p = await cerrar("paneladmin_plex_resenas", { guildId: g });
        expect(texto(p)).toContain("Reseñas: **2** (1 ocultas)");
        expect(texto(p)).toContain("Avisos por DM: **desactivados**");
        expect(texto(p)).toContain("Feed de reseñas: **sin canal**");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_plex_resenas_canal_quitar").disabled).toBe(true);
        const uno = await cerrar("paneladmin_plex_resenas_toggle", { guildId: g });
        expect(texto(uno)).toContain("Avisos por DM: **activados**");
        const dos = await cerrar("paneladmin_plex_resenas_toggle", { guildId: g });
        expect(texto(dos)).toContain("Avisos por DM: **desactivados**");
        expect(guildSettings.getSettings(g).plex.resenas_activo).toBe(false);
        expect(auditoria(g, "plex.resenas.activo")).toBe(2);
    });

    test("tope diario y mínimo de votos: valores fuera de rango y válidos en V2 con vuelta", async () => {
        const g = nuevoServidor();
        const mal = await modal("paneladmin_plex_resenas_max_dia_modal", { cantidad: "25" }, { guildId: g });
        comprobarV2(mal.payload, "tope mal");
        expect(texto(mal.payload)).toContain("❌ Tope diario: un número entero de 1 a 20.");
        expect(botones(mal.payload).some((b) => b.custom_id === "paneladmin_plex_resenas")).toBe(true);
        expect(guildSettings.getSettings(g).plex.resenas_max_dia).not.toBe(25);

        const ok = await modal("paneladmin_plex_resenas_max_dia_modal", { cantidad: "3" }, { guildId: g });
        expect(texto(ok.payload)).toContain("✅ Tope diario: **3**.");
        expect(guildSettings.getSettings(g).plex.resenas_max_dia).toBe(3);
        expect(auditoria(g, "plex.resenas.max_dia")).toBe(1);
    });

    test("borrar una reseña: texto largo entero, confirmación con vuelta, borrado con auditoría y token que no vale dos veces", async () => {
        const g = nuevoServidor();
        const largo = "Una reseña larguísima. ".repeat(30).slice(0, 500);
        resena(g, "ana", { titulo: "Dune", anio: 2024, oculto: 1, spoilers: 1, texto: largo });
        const busca = await modal(
            "paneladmin_plex_resenas_borrar_modal",
            { titulo: "dune", anio: "" },
            {
                guildId: g,
                guild: servidor(g, { ana: "Ana" }),
            },
        );
        comprobarV2(busca.payload, "selector reseña");
        const token = selects(busca.payload)[0].options[0].value;
        expect(token).toMatch(/^[0-9a-f]{12}$/);
        expect(botones(busca.payload).some((b) => b.custom_id === "paneladmin_plex_resenas")).toBe(true);

        const elige = await selectMenu("paneladmin_plex_resenas_pick", [token], {
            guildId: g,
            guild: servidor(g, { ana: "Ana" }),
        });
        comprobarV2(elige.payload, "confirmar reseña");
        expect(texto(elige.payload)).toContain("¿Borrar la reseña de Ana?");
        expect(texto(elige.payload)).toContain(largo);
        expect(texto(elige.payload)).toContain("⚠️ spoilers");
        expect(ids(elige.payload)).toEqual(
            expect.arrayContaining([`paneladmin_plex_resenas_si_${token}`, "paneladmin_plex_resenas_no", "paneladmin_plex_resenas"]),
        );

        const borra = await cerrar(`paneladmin_plex_resenas_si_${token}`, { guildId: g });
        expect(texto(borra)).toContain("🗑️ Reseña borrada.");
        expect(db.prepare("SELECT COUNT(*) AS n FROM plex_resenas WHERE guildId = ?").get(g).n).toBe(0);
        expect(auditoria(g, "plex.resena_borrar")).toBe(1);
        expect(botones(borra).some((b) => b.custom_id === "paneladmin_plex_resenas")).toBe(true);

        const otraVez = await cerrar(`paneladmin_plex_resenas_si_${token}`, { guildId: g });
        expect(texto(otraVez)).toContain("Esa confirmación ha caducado.");
        expect(auditoria(g, "plex.resena_borrar")).toBe(1);
    });

    test("resina inexistente o caducada: elección caducada al azar, reseña borrada entre medias y cancelar", async () => {
        const g = nuevoServidor();
        const caducada = await selectMenu("paneladmin_plex_resenas_pick", ["000000000000"], { guildId: g });
        comprobarV2(caducada.payload, "elección caducada");
        expect(texto(caducada.payload)).toContain("Esa elección ha caducado");

        resena(g, "ana", { titulo: "Dune", anio: 2024, texto: "Otra" });
        const busca = await modal(
            "paneladmin_plex_resenas_borrar_modal",
            { titulo: "Dune", anio: "2024" },
            {
                guildId: g,
                guild: servidor(g, { ana: "Ana" }),
            },
        );
        const token = selects(busca.payload)[0].options[0].value;
        db.prepare("DELETE FROM plex_resenas WHERE guildId = ?").run(g);
        const yaNo = await selectMenu("paneladmin_plex_resenas_pick", [token], { guildId: g });
        expect(texto(yaNo.payload)).toContain("Esa reseña ya no existe.");
        expect(botones(yaNo.payload).some((b) => b.custom_id === "paneladmin_plex_resenas")).toBe(true);

        resena(g, "ana", { titulo: "Cancelable", anio: 2024 });
        const sinResenas = await modal("paneladmin_plex_resenas_borrar_modal", { titulo: "Noexiste", anio: "" }, { guildId: g });
        expect(texto(sinResenas.payload)).toContain("No hay reseñas de «Noexiste» en el servidor.");
        const malAnio = await modal("paneladmin_plex_resenas_borrar_modal", { titulo: "Cancelable", anio: "20" }, { guildId: g });
        expect(texto(malAnio.payload)).toContain("❌ El año tiene que ser de cuatro cifras");
        const cancel = await cerrar("paneladmin_plex_resenas_no", { guildId: g });
        expect(texto(cancel)).toContain("Cancelado.");
        expect(db.prepare("SELECT COUNT(*) AS n FROM plex_resenas WHERE guildId = ?").get(g).n).toBe(1);
    });

    test("con más de 25 reseñas del mismo título el selector se pagina sin perder ninguna", async () => {
        const g = nuevoServidor();
        const nombres = {};
        for (let i = 0; i < 27; i++) {
            const id = `u${String(i).padStart(2, "0")}`;
            nombres[id] = `Persona ${i}`;
            resena(g, id, { titulo: "Mismo Título", anio: 2024, texto: `Reseña ${i}` });
        }
        const primera = await modal(
            "paneladmin_plex_resenas_borrar_modal",
            { titulo: "Mismo Título", anio: "" },
            {
                guildId: g,
                guild: servidor(g, nombres),
            },
        );
        comprobarV2(primera.payload, "selector p1");
        expect(selects(primera.payload)[0].options).toHaveLength(25);
        const sig = siguiente(primera.payload);
        expect(sig).toMatch(/^paneladmin_plex_resenas_pickp_[0-9a-f]+_1$/);
        const { payload: segunda } = await pulsar(sig, { guildId: g, guild: servidor(g, nombres) });
        comprobarV2(segunda, "selector p2");
        const opciones2 = selects(segunda)[0].options;
        expect(opciones2).toHaveLength(2);
        const total = new Set([...selects(primera.payload)[0].options, ...opciones2].map((o) => o.value));
        expect(total.size).toBe(27);
        const sumaTexto = [...selects(primera.payload)[0].options, ...opciones2].reduce(
            (s, o) => s + o.label.length + String(o.description || "").length,
            0,
        );
        expect(sumaTexto).toBeLessThan(4000);
    });
});
