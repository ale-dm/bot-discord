// 🛡️ Panel admin (#1368): pase de batalla en Components V2 por filas. Conserva ids, permisos, reglas, auditoría y
// el flujo de topes, curva, objetos y canal; cubre pase desactivado, tope 0, objetos con nivel inexistente o borrado,
// categoría desconocida, pulsar dos veces, sin permiso de admin y mensajes anteriores al cambio.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const catalogo = require("../src/repositorios/catalogo");
const guildSettings = require("../src/systems/guildSettings");
const { CATEGORIAS } = require("../src/systems/pase/constantes");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas, titulo } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
const ID_CANAL = "123456789012345678";
let n = 0;
const nuevoServidor = () => `g-admin-1368-${++n}`;

function servidor(guildId) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(), fetch: async () => null },
        channels: { cache: new Map(), fetch: async () => null },
    };
}

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: () => "",
        getSelectedChannels: () => new Map(),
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
        message: { id: "msg-1368", flags: FLAG_V2, attachments: [], components: [] },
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
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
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
    const { payload, i } = await pulsar(customId, extra);
    comprobarV2(payload, customId);
    return { payload, i };
}

async function elegir(customId, values, extra = {}) {
    const i = interaccion({ customId, values, ...extra });
    await paneladmin.handleStringSelect(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    return { payload, i };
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

const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

const ultimoAudit = (guildId, action) =>
    JSON.parse(
        db.prepare("SELECT details FROM admin_audit WHERE guildId = ? AND action = ? ORDER BY id DESC LIMIT 1").get(guildId, action)
            .details,
    );

const objeto = (nombre) =>
    Number(
        db
            .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, unico, efecto) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .run(nombre, "Objeto de muestra.", "consumible", "provisiones", "común", 0, null).lastInsertRowid,
    );

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
});

afterEach(() => jest.restoreAllMocks());

describe("🛡️ Portada del pase", () => {
    test("V2 con una fila por cosa y su botón, canal en su selector y abajo solo Refrescar y Panel principal", async () => {
        const g = nuevoServidor();
        const candado = objeto("Candado");
        const trampa = objeto("Trampa");
        guildSettings.setManySettings(g, {
            "pase.tope_casino": 100,
            "pase.canal_nivel": ID_CANAL,
            "pase.objetos": JSON.stringify({ 5: candado, 10: trampa, 15: 999999 }),
        });
        const { payload: p } = await cerrar("paneladmin_pase_home", { guildId: g });
        const t = texto(p);
        expect(JSON.stringify(p)).toContain("attachment://");
        expect(t).toContain("🟢 Pase activo");
        expect(t).toContain("🎰 Casino: **100** XP/día (por defecto 260)");
        expect(t).toContain("💬 Mensajes: **120** XP/día");
        expect(t).toContain("280 el primero y 40 más cada vez");
        expect(t).toContain(`<#${ID_CANAL}>`);
        expect(t).toContain("5: Candado · 10: Trampa · 15: (objeto borrado)");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_pase_activo").label).toBe("⏸️ Desactivar");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_pase_topes").label).toBe("📊 Cambiar un tope");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_pase_curva").label).toBe("📈 XP por nivel");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_pase_objetos").label).toBe("🎒 Objetos");
        expect(ids(p)).toContain("paneladmin_pase_canal_select");
        expect(
            filas(p)
                .at(-1)
                .components.map((c) => c.label),
        ).toEqual(["🔄 Refrescar", "◀ Panel principal"]);
    });

    test("pase desactivado: lo dice claro, cambia el botón a Activar y tocar dos veces lo deja como estaba", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "pase.activo", false);
        const { payload: off } = await cerrar("paneladmin_pase_home", { guildId: g });
        expect(texto(off)).toContain("🔴 Pase desactivado");
        expect(texto(off)).toContain("Nadie suma XP y su sección no sale en /perfil.");
        expect(botones(off).find((b) => b.custom_id === "paneladmin_pase_activo").label).toBe("▶️ Activar");

        const { payload: on } = await cerrar("paneladmin_pase_activo", { guildId: g });
        expect(guildSettings.getSettings(g).pase.activo).toBe(true);
        expect(texto(on)).toContain("🟢 Pase activo");
        expect(botones(on).find((b) => b.custom_id === "paneladmin_pase_activo").label).toBe("⏸️ Desactivar");
        expect(ultimoAudit(g, "pase.activo")).toEqual({ activo: true });
        expect(auditoria(g, "pase.activo")).toBe(1);

        const { payload: otraVez } = await cerrar("paneladmin_pase_activo", { guildId: g });
        expect(guildSettings.getSettings(g).pase.activo).toBe(false);
        expect(texto(otraVez)).toContain("🔴 Pase desactivado");
        expect(auditoria(g, "pase.activo")).toBe(2);
    });

    test("tope 0 se ve como 0 y el formulario lo guarda, audita y devuelve el resultado en V2", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "pase.tope_mensaje", 0);
        const { payload: home } = await cerrar("paneladmin_pase_home", { guildId: g });
        expect(texto(home)).toContain("💬 Mensajes: **0** XP/día (por defecto 120)");

        const { payload } = await modal("paneladmin_pase_modal_tope_mensaje", { tope: "0" }, { guildId: g });
        comprobarV2(payload, "tope 0");
        expect(guildSettings.getSettings(g).pase.topes.mensaje).toBe(0);
        expect(titulo(payload)).toBe("✅ Tope guardado");
        expect(texto(payload)).toContain("Tope de 💬 Mensajes: 0 XP al día.");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_pase_home")).toBeTruthy();
        expect(ultimoAudit(g, "pase.tope")).toEqual({ categoria: "mensaje", valor: 0 });
        expect(auditoria(g, "pase.tope")).toBe(1);
    });
});

describe("📊 Topes, curva y objetos", () => {
    test("cambiar un tope abre el prompt V2 de categoría y el desplegable lleva al formulario", async () => {
        const g = nuevoServidor();
        const { payload: prompt, i } = await cerrar("paneladmin_pase_topes", { guildId: g });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(titulo(prompt)).toBe("📊 Cambiar un tope diario");
        const menu = selects(prompt).find((s) => s.custom_id === "paneladmin_pase_tope_sel");
        expect(menu.options.map((o) => o.value)).toEqual(Object.keys(CATEGORIAS));
        expect(botones(prompt).find((b) => b.custom_id === "paneladmin_pase_home")).toBeTruthy();

        const sel = interaccion({ customId: "paneladmin_pase_tope_sel", guildId: g, values: ["mensaje"] });
        await paneladmin.handleStringSelect(sel.client, sel);
        expect(sel.showModal).toHaveBeenCalledTimes(1);
        expect(ultimo(sel.showModal).toJSON().custom_id).toBe("paneladmin_pase_modal_tope_mensaje");
    });

    test("categoría desconocida en el desplegable o en un formulario antiguo avisa en V2 con vuelta a Pase", async () => {
        const g = nuevoServidor();
        const { payload } = await elegir("paneladmin_pase_tope_sel", ["inventada"], { guildId: g });
        comprobarV2(payload, "categoría desconocida");
        expect(titulo(payload)).toBe("❌ Esa categoría no existe");
        expect(texto(payload)).toContain("Elige una de las categorías de la lista.");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_pase_home")).toBeTruthy();

        const { payload: old } = await modal("paneladmin_pase_modal_tope_inventada", { tope: "10" }, { guildId: g });
        comprobarV2(old, "categoría desconocida en formulario");
        expect(titulo(old)).toBe("❌ Esa categoría no existe");
        expect(auditoria(g, "pase.tope")).toBe(0);
    });

    test("tope inválido avisa con título corto y detalle, sin cambiar el ajuste ni auditar", async () => {
        const g = nuevoServidor();
        for (const malo of ["", "-3", "abc", "1.5", "100001"]) {
            const { payload } = await modal("paneladmin_pase_modal_tope_casino", { tope: malo }, { guildId: g });
            comprobarV2(payload, `tope inválido ${malo}`);
            expect(titulo(payload)).toBe("❌ Tope no válido");
            expect(texto(payload)).toContain("El tope es un número entero de 0 a 100000.");
            expect(botones(payload).find((b) => b.custom_id === "paneladmin_pase_home")).toBeTruthy();
        }
        expect(guildSettings.getSettings(g).pase.topes.casino).toBe(260);
        expect(auditoria(g, "pase.tope")).toBe(0);
    });

    test("la curva se abre con sus valores actuales, guarda con auditoría y rechaza fuera de rango", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "pase.xp_nivel_base", 300);
        const abrir = interaccion({ customId: "paneladmin_pase_curva", guildId: g });
        await paneladmin.handleButton(abrir.client, abrir);
        const modalAbierto = ultimo(abrir.showModal);
        expect(modalAbierto.toJSON().custom_id).toBe("paneladmin_pase_modal_curva");
        expect(modalAbierto.toJSON().components[0].components[0].value).toBe("300");

        const { payload } = await modal("paneladmin_pase_modal_curva", { base: "200", paso: "10" }, { guildId: g });
        comprobarV2(payload, "curva");
        expect(guildSettings.getSettings(g).pase).toMatchObject({ xp_nivel_base: 200, xp_nivel_paso: 10 });
        expect(titulo(payload)).toBe("✅ Curva guardada");
        expect(texto(payload)).toContain("Cada nivel cuesta 200 XP el primero y 10 más cada vez.");
        expect(ultimoAudit(g, "pase.curva")).toEqual({ base: 200, paso: 10 });
        expect(auditoria(g, "pase.curva")).toBe(1);

        const { payload: home } = await cerrar("paneladmin_pase_home", { guildId: g });
        expect(texto(home)).toContain("200 el primero y 10 más cada vez (por defecto 280 y 40)");

        for (const valores of [
            { base: "0", paso: "10" },
            { base: "200", paso: "1001" },
            { base: "abc", paso: "10" },
        ]) {
            const mal = await modal("paneladmin_pase_modal_curva", valores, { guildId: g });
            comprobarV2(mal.payload, "curva inválida");
            expect(titulo(mal.payload)).toBe("❌ Curva no válida");
            expect(texto(mal.payload)).toContain("La XP del primer nivel va de 1 a 10000");
        }
        expect(guildSettings.getSettings(g).pase.xp_nivel_base).toBe(200);
        expect(auditoria(g, "pase.curva")).toBe(1);
    });

    test("objetos por nivel: guarda, vacía, y rechaza nivel inexistente, objeto desconocido o formato malo", async () => {
        const g = nuevoServidor();
        const candado = objeto("Candado raro");
        const escudo = objeto("Escudo");
        const { payload } = await modal(
            "paneladmin_pase_modal_objetos",
            { objetos: `5: ${catalogo.objetoPorId(candado).nombre.toLowerCase()}, 10:Escudo` },
            { guildId: g },
        );
        comprobarV2(payload, "objetos");
        expect(JSON.parse(guildSettings.getSettings(g).pase.objetos)).toEqual({ 5: candado, 10: escudo });
        expect(titulo(payload)).toBe("✅ Objetos guardados");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_pase_home")).toBeTruthy();
        expect(ultimoAudit(g, "pase.objetos")).toEqual({ objetos: { 5: candado, 10: escudo } });
        const { payload: home } = await cerrar("paneladmin_pase_home", { guildId: g });
        expect(texto(home)).toContain("5: Candado raro · 10: Escudo");

        const nivel = await modal("paneladmin_pase_modal_objetos", { objetos: "21:Escudo" }, { guildId: g });
        comprobarV2(nivel.payload, "nivel inexistente");
        expect(titulo(nivel.payload)).toBe("❌ Objetos no válidos");
        expect(texto(nivel.payload)).toContain("El nivel 21 no existe: del 1 al 20.");
        const nombre = await modal("paneladmin_pase_modal_objetos", { objetos: "5:No existe" }, { guildId: g });
        expect(titulo(nombre.payload)).toBe("❌ Objetos no válidos");
        expect(texto(nombre.payload)).toContain("No hay ningún objeto que se llame «No existe»");
        const formato = await modal("paneladmin_pase_modal_objetos", { objetos: "cinco" }, { guildId: g });
        expect(titulo(formato.payload)).toBe("❌ Objetos no válidos");
        expect(texto(formato.payload)).toContain("no tiene el formato nivel:objeto");
        expect(JSON.parse(guildSettings.getSettings(g).pase.objetos)).toEqual({ 5: candado, 10: escudo });

        const vacio = await modal("paneladmin_pase_modal_objetos", { objetos: "" }, { guildId: g });
        comprobarV2(vacio.payload, "objetos vacío");
        expect(guildSettings.getSettings(g).pase.objetos).toBe("");
        const { payload: sinObjetos } = await cerrar("paneladmin_pase_home", { guildId: g });
        expect(texto(sinObjetos)).toContain("🎒 Objetos por nivel");
        expect(texto(sinObjetos)).toContain("ninguno");
    });
});

describe("📢 Canal de anuncios, ids anteriores, doble pulsación y permisos", () => {
    test("elegir canal guarda, audita y repinta en V2; quitarlo lo deja sin anuncios", async () => {
        const g = nuevoServidor();
        const { payload: conCanal } = await seleccionarCanal("paneladmin_pase_canal_select", [ID_CANAL], { guildId: g });
        comprobarV2(conCanal, "canal elegido");
        expect(guildSettings.getSettings(g).pase.canal_nivel).toBe(ID_CANAL);
        expect(texto(conCanal)).toContain(`<#${ID_CANAL}>`);
        expect(ultimoAudit(g, "pase.canal")).toEqual({ canalId: ID_CANAL });
        expect(auditoria(g, "pase.canal")).toBe(1);

        const { payload: sinCanal } = await seleccionarCanal("paneladmin_pase_canal_select", [], { guildId: g });
        comprobarV2(sinCanal, "canal quitado");
        expect(guildSettings.getSettings(g).pase.canal_nivel).toBe("");
        expect(texto(sinCanal)).toContain("no se anuncian");
        expect(ultimoAudit(g, "pase.canal")).toEqual({ canalId: "" });
        expect(auditoria(g, "pase.canal")).toBe(2);

        expect(
            await require("../src/adminPanel/pase").handlePaseChannelSelect(
                interaccion({ guildId: g, customId: "paneladmin_pase_canal_select_otro", values: [ID_CANAL] }),
            ),
        ).toBe(false);
    });

    test("los ids de antes y un mensaje anterior en embed siguen funcionando y pasan a V2", async () => {
        const g = nuevoServidor();
        const candado = objeto("Candado");
        guildSettings.setManySettings(g, {
            "pase.tope_casino": 100,
            "pase.canal_nivel": ID_CANAL,
            "pase.objetos": JSON.stringify({ 5: candado }),
        });
        const viejo = { id: "msg-viejo-1368", flags: 0, content: "Panel antiguo", embeds: [{ data: { title: "Viejo" } }], attachments: [] };
        for (const customId of ["paneladmin_pase_home", "paneladmin_pase_activo", "paneladmin_pase_topes"]) {
            const { payload } = await cerrar(customId, { guildId: g, message: viejo });
            expect(payload.content ?? null).toBeNull();
            expect(payload.embeds ?? []).toEqual([]);
        }
        const sel = interaccion({ customId: "paneladmin_pase_tope_sel", guildId: g, values: ["mensaje"] });
        await paneladmin.handleStringSelect(sel.client, sel);
        expect(sel.showModal).toHaveBeenCalledTimes(1);
        expect(ultimo(sel.showModal).toJSON().custom_id).toBe("paneladmin_pase_modal_tope_mensaje");
        const tope = await modal("paneladmin_pase_modal_tope_mensaje", { tope: "40" }, { guildId: g });
        comprobarV2(tope.payload, "modal tope anterior");
        expect(guildSettings.getSettings(g).pase.topes.mensaje).toBe(40);
        const canal = await seleccionarCanal("paneladmin_pase_canal_select", [ID_CANAL], { guildId: g });
        comprobarV2(canal.payload, "select canal anterior");
        expect(canal.i.deferUpdate).toHaveBeenCalled();
    });

    test("pulsar dos veces seguidas deja pantallas V2 válidas", async () => {
        const g = nuevoServidor();
        const homeA = await cerrar("paneladmin_pase_home", { guildId: g });
        const homeB = await cerrar("paneladmin_pase_home", { guildId: g });
        expect(texto(homeA.payload)).toBe(texto(homeB.payload));
        await cerrar("paneladmin_pase_topes", { guildId: g });
        await cerrar("paneladmin_pase_topes", { guildId: g });
        const uno = await modal("paneladmin_pase_modal_tope_casino", { tope: "260" }, { guildId: g });
        const dos = await modal("paneladmin_pase_modal_tope_casino", { tope: "260" }, { guildId: g });
        expect(titulo(uno.payload)).toBe("✅ Tope guardado");
        expect(titulo(dos.payload)).toBe("✅ Tope guardado");
        expect(auditoria(g, "pase.tope")).toBe(2);
    });

    test("sin permiso de admin no se abre ni se ejecuta nada", async () => {
        const g = nuevoServidor();
        guildSettings.setSetting(g, "pase.canal_nivel", ID_CANAL);
        for (const customId of [
            "paneladmin_pase_home",
            "paneladmin_pase_activo",
            "paneladmin_pase_topes",
            "paneladmin_pase_curva",
            "paneladmin_pase_objetos",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
        for (const [customId, values] of [
            ["paneladmin_pase_canal_select", [ID_CANAL]],
            ["paneladmin_pase_tope_sel", ["mensaje"]],
        ]) {
            const i = interaccion({ customId, values, guildId: g, admin: false });
            if (customId.includes("canal")) await paneladmin.handleChannelSelect(i.client, i);
            else await paneladmin.handleStringSelect(i.client, i);
            expect(ultimo(i.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
        }
        for (const customId of ["paneladmin_pase_modal_tope_mensaje", "paneladmin_pase_modal_curva", "paneladmin_pase_modal_objetos"]) {
            const m = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleModal(m.client, m);
            expect(ultimo(m.reply)).toEqual({ content: "No tienes permisos.", flags: EPHEMERAL });
        }
        expect(guildSettings.getSettings(g).pase.activo).toBe(true);
        expect(guildSettings.getSettings(g).pase.canal_nivel).toBe(ID_CANAL);
        expect(guildSettings.getSettings(g).pase.topes.mensaje).toBe(120);
        expect(auditoria(g, "pase.activo")).toBe(0);
        expect(auditoria(g, "pase.canal")).toBe(0);
        expect(auditoria(g, "pase.tope")).toBe(0);
    });
});
