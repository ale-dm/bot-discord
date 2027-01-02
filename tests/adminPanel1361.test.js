// 🛒 Panel admin (#1361): ofertas temporales, precios y recompra, y códigos canjeables en Components V2 por filas,
// cada cosa con su estado y su botón. Conserva ids, permisos, formularios, validaciones, cobros, auditoría y el aviso a
// seguidores; cubre códigos caducado/agotado/desactivado, lista larga, fechas vacías en hora de Madrid, descuento 0,
// sin ofertas ni códigos, doble pulsación, datos y mensajes anteriores, y los límites reales de V2 (40/4.000).
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const dibujoTienda = require("../src/paneles/tiendaDibujo");
const deseos = require("../src/systems/tiendaDeseos");
const codigos = require("../src/systems/codigos");
const guildSettings = require("../src/systems/guildSettings");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const nuevoServidor = () => `g-admin-1361-${++n}`;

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
        getSelectedChannels: () => new Map(),
        getSelectedRoles: () => new Map(),
        getSelectedUsers: () => new Map(),
        getStringSelectValues: (id) => [valores[id] ?? ""],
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
        message: { id: "msg-1361", flags: FLAG_V2, attachments: [], components: [] },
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
    comprobarV2(payload, customId);
    return payload;
}

async function abrirModal(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    return ultimo(i.showModal);
}

async function formulario(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = respuestaDe(i);
    expect(payload).toBeDefined();
    comprobarV2(payload, customId);
    return payload;
}

const siguientePagina = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
const textoDe = (vistas) => vistas.map(texto).join("\n");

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

const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

const crearObjeto = (nombre, extra = {}) =>
    db
        .prepare(
            "INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, unico, rolId, efecto, imagen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run(
            nombre,
            extra.descripcion ?? "Una descripción cualquiera.",
            extra.tipo ?? "consumible",
            extra.categoria ?? "provisiones",
            extra.rareza ?? "común",
            extra.unico ?? 0,
            extra.rolId ?? null,
            extra.efecto ?? null,
            extra.imagen ?? null,
        ).lastInsertRowid;

const aLaVenta = (objetoId, precio = 100, extra = {}) =>
    db
        .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento, oferta_inicio, oferta_fin) VALUES (?, ?, ?, ?, ?, ?)")
        .run(objetoId, precio, extra.stock ?? null, extra.descuento ?? 0, extra.oferta_inicio ?? null, extra.oferta_fin ?? null)
        .lastInsertRowid;

const vender = (objetoId, tiendaId) =>
    db.prepare("UPDATE tienda SET stock = stock, descuento = 0, oferta_inicio = NULL, oferta_fin = NULL WHERE id = ?").run(tiendaId);

const crearCodigo = (codigo, extra = {}) => {
    const r = codigos.crear({
        codigo,
        monedas: extra.monedas ?? 100,
        objetoId: extra.objetoId ?? null,
        usosMax: extra.usosMax ?? 1,
        caduca: extra.caduca ?? null,
    });
    expect(r.ok).toBe(true);
    return r.codigo;
};

const limpiar = () => {
    for (const tabla of ["codigos_canjes", "codigos", "tienda_deseos", "mercado_ofertas", "inventario", "tienda", "objeto"])
        db.prepare(`DELETE FROM ${tabla}`).run();
};

beforeEach(() => {
    limpiar();
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    jest.spyOn(dibujoTienda, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("🏷️ Ofertas temporales por filas", () => {
    test("sin objetos a la venta avisa y deja volver al catálogo", async () => {
        const g = nuevoServidor();
        crearObjeto("Sin venta");
        const p = await pulsar("paneladmin_cat_oferta", { guildId: g });
        expect(texto(p)).not.toContain("Sección abierta");
        expect(texto(p)).toContain("No hay objetos a la venta. Pon alguno con 🏷️ A la venta.");
        expect(ids(p)).toContain("paneladmin_cat_home");
        expect(botones(p).some((b) => b.custom_id.startsWith("paneladmin_cat_oferta_obj_"))).toBe(false);
        expect(ids(p)).not.toContain("paneladmin_cat_oferta_modal");
    });

    test("lista oferta activa, programada, caducada y sin oferta, y cada fila abre el modal con su ID", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        const espada = crearObjeto("Espada del Alba", { tipo: "arma", rareza: "raro" });
        const escudo = crearObjeto("Escudo del robledal", { tipo: "armadura" });
        const pocion = crearObjeto("Poción roja");
        const mapa = crearObjeto("Mapa del bosque");
        crearObjeto("Sin venta");
        aLaVenta(espada, 1500, { stock: 4, descuento: 20, oferta_inicio: ahora - 60000, oferta_fin: ahora + 3600000 });
        aLaVenta(escudo, 800, { stock: 2, descuento: 10, oferta_inicio: ahora + 3600000, oferta_fin: ahora + 7200000 });
        aLaVenta(pocion, 20, { descuento: 15, oferta_inicio: ahora - 7200000, oferta_fin: ahora - 3600000 });
        aLaVenta(mapa, 300, { descuento: 0, oferta_inicio: ahora - 7200000, oferta_fin: ahora - 3600000 });

        const p = await pulsar("paneladmin_cat_oferta", { guildId: g });
        const t = texto(p);
        expect(t).toContain("Espada del Alba — 1500 🪙");
        expect(t).toContain("🏷️ Oferta -20 % → 1200 🪙");
        expect(t).toContain("🕒 Oferta programada -10 %");
        expect(t).toContain("⌛ Oferta caducada -15 %");
        expect(t).toContain("Mapa del bosque — 300 🪙");
        expect(t).toContain("Sin oferta");
        expect(t).not.toContain("Sin venta —");
        for (const obj of [espada, escudo, pocion, mapa]) {
            expect(ids(p)).toContain(`paneladmin_cat_oferta_obj_${obj}`);
        }
        expect(ids(p)).toContain("paneladmin_cat_home");

        const modal = await abrirModal(`paneladmin_cat_oferta_obj_${espada}`, { guildId: g });
        expect(modal.data.custom_id).toBe("paneladmin_cat_oferta_modal");
        const datos = JSON.stringify(modal.toJSON());
        for (const campo of ["id", "descuento", "inicio", "fin"]) expect(datos).toContain(`"custom_id":"${campo}"`);
        expect(datos).toContain(`"value":"${espada}"`);
        expect(datos).toContain("DD/MM/AAAA HH:MM, Madrid");
    });

    test("un objeto que quitó de la venta avisa con vuelta a su ficha al pulsar su oferta", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Retirado");
        const tiendaId = aLaVenta(id, 100);
        vender(id, tiendaId);
        db.prepare("DELETE FROM tienda WHERE id = ?").run(tiendaId);
        const p = await pulsar(`paneladmin_cat_oferta_obj_${id}`, { guildId: g });
        expect(texto(p)).toContain("❌ Ese objeto no está a la venta.");
        expect(ids(p)).toContain(`paneladmin_cat_ver_${id}`);
        expect(botones(p).find((b) => b.custom_id === `paneladmin_cat_ver_${id}`).label).toBe("◀ Ficha");
    });

    test("más de 6 objetos a la venta se reparten en páginas sin recortes", async () => {
        const g = nuevoServidor();
        const idsObjetos = [];
        for (let i = 0; i < 9; i++) {
            const id = crearObjeto(`Objeto de oferta ${i} ` + "x".repeat(40));
            aLaVenta(id, 100 + i, { stock: 1 });
            idsObjetos.push(id);
        }
        const vistas = await recorrer("paneladmin_cat_oferta", { guildId: g });
        expect(vistas.length).toBe(2);
        const todo = textoDe(vistas);
        expect(todo).toContain("Página 1/2");
        expect(todo).toContain("Página 2/2");
        const enlaces = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cat_oferta_obj_")),
        );
        expect(new Set(enlaces).size).toBe(9);
        for (const id of idsObjetos) expect(enlaces).toContain(`paneladmin_cat_oferta_obj_${id}`);
        const fuera = await pulsar("paneladmin_cat_ofertas_p_99", { guildId: g });
        expect(texto(fuera)).toContain("Página 2/2");
    });
});

describe("🏷️ Guardar oferta desde la ficha", () => {
    test("con fechas vacías guarda la oferta, avisa a seguidores y vuelve a la ficha", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Espada del Alba", { tipo: "arma", descripcion: "Acero forjado." });
        const tiendaId = aLaVenta(id, 1500, { stock: 4 });
        deseos.alternar("777777777777777777", tiendaId);
        const client = interaccion({ guildId: g }).client;
        const dms = [];
        client.users.fetch = async (uid) => ({ id: uid, send: async (p) => dms.push(p) });

        const p = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "25", inicio: "", fin: "" },
            { guildId: g, client },
        );
        expect(db.prepare("SELECT descuento, oferta_inicio, oferta_fin FROM tienda WHERE id = ?").get(tiendaId)).toEqual({
            descuento: 25,
            oferta_inicio: null,
            oferta_fin: null,
        });
        expect(auditoria(g, "tienda.oferta")).toBe(1);
        expect(dms.length).toBeGreaterThan(0);
        expect(texto(p)).toContain("🏷️ Oferta del **25 %**");
        expect(texto(p)).toContain("### ⚔️ Espada del Alba");
        expect(ids(p)).toContain(`paneladmin_cat_editar_${id}`);
        expect(botones(p).find((b) => b.label === "◀ Catálogo")).toBeDefined();
    });

    test("descuento 0 quita la oferta y vuelve a la ficha con el aviso", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Mapa");
        const tiendaId = aLaVenta(id, 300, { descuento: 30, oferta_inicio: null, oferta_fin: null });
        const p = await formulario("paneladmin_cat_oferta_modal", { id: String(id), descuento: "0", inicio: "", fin: "" }, { guildId: g });
        expect(db.prepare("SELECT descuento, oferta_inicio, oferta_fin FROM tienda WHERE id = ?").get(tiendaId)).toEqual({
            descuento: 0,
            oferta_inicio: null,
            oferta_fin: null,
        });
        expect(texto(p)).toContain("🏷️ Oferta de **Mapa** quitada.");
        expect(auditoria(g, "tienda.oferta")).toBe(1);
        expect(texto(p)).not.toContain("🏷️ Oferta -30 %");
    });

    test("las fechas se interpretan en hora de Madrid y una fecha inválida avisa sin guardar", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Poción roja");
        const tiendaId = aLaVenta(id, 20);
        const p = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "10", inicio: "15/01/2027 10:30", fin: "16/01/2027 12:00" },
            { guildId: g },
        );
        const fila = db.prepare("SELECT descuento, oferta_inicio, oferta_fin FROM tienda WHERE id = ?").get(tiendaId);
        expect(fila.descuento).toBe(10);
        expect(new Date(fila.oferta_inicio).toISOString()).toBe("2027-01-15T09:30:00.000Z");
        expect(new Date(fila.oferta_fin).toISOString()).toBe("2027-01-16T11:00:00.000Z");
        expect(texto(p)).toContain("🏷️ Oferta del **10 %**");

        const mal = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "10", inicio: "31/02/2027", fin: "" },
            { guildId: g },
        );
        expect(texto(mal)).toContain("Las fechas son DD/MM/AAAA o DD/MM/AAAA HH:MM, en hora de Madrid.");
        expect(ids(mal)).toContain(`paneladmin_cat_ver_${id}`);
        expect(auditoria(g, "tienda.oferta")).toBe(1);
        expect(db.prepare("SELECT oferta_inicio FROM tienda WHERE id = ?").get(tiendaId).oferta_inicio).toBe(fila.oferta_inicio);

        const invertida = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "10", inicio: "16/01/2027 12:00", fin: "15/01/2027 12:00" },
            { guildId: g },
        );
        expect(texto(invertida)).toContain("❌ El final tiene que ser posterior al inicio.");
        expect(auditoria(g, "tienda.oferta")).toBe(1);
    });

    test("un descuento fuera de 0-100 y un objeto que no está a la venta avisan con su vuelta", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Solo objeto");
        const mal = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "101", inicio: "", fin: "" },
            { guildId: g },
        );
        expect(texto(mal)).toContain("❌ Ese objeto no está a la venta.");
        expect(ids(mal)).toContain(`paneladmin_cat_ver_${id}`);
        aLaVenta(id, 100);
        const rango = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "101", inicio: "", fin: "" },
            { guildId: g },
        );
        expect(texto(rango)).toContain("El descuento es un entero entre 0 y 100.");
        expect(auditoria(g, "tienda.oferta")).toBe(0);
    });
});

describe("💱 Precios y recompra por filas", () => {
    test("cada ajuste sale en su fila con su estado y su botón que abre el modal con los valores", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "tienda.recompra_pct": 0,
            "tienda.subida_pct": 10,
            "tienda.recuperacion_pct": 2,
            "tienda.tope_pct": 25,
        });
        const p = await pulsar("paneladmin_cat_precios", { guildId: g });
        const t = texto(p);
        expect(t).toContain("💱 Recompra");
        expect(t).toContain("🚫 sin recompra (0 %)");
        expect(t).toContain("📈 Subida por compra");
        expect(t).toContain("**10 %** por compra · ✅ activa");
        expect(t).toContain("⏳ Bajada cada hora");
        expect(t).toContain("**2 %** del precio base cada hora");
        expect(t).toContain("🚧 Tope sobre el precio base");
        expect(t).toContain("**25 %** sobre el precio base");
        for (const clave of ["recompra", "subida", "recuperacion", "tope"]) {
            expect(ids(p)).toContain(`paneladmin_cat_precios_edit_${clave}`);
        }
        expect(ids(p)).toContain("paneladmin_cat_home");

        const modal = await abrirModal("paneladmin_cat_precios_edit_subida", { guildId: g });
        expect(modal.data.custom_id).toBe("paneladmin_cat_precios_modal");
        const datos = JSON.stringify(modal.toJSON());
        for (const campo of ["recompra", "subida", "recuperacion", "tope"]) expect(datos).toContain(`"custom_id":"${campo}"`);
        expect(datos).toContain('"value":"10"');
    });

    test("con subida 0 se ve como precio fijo y la recompra activa con su porcentaje", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, { "tienda.recompra_pct": 50, "tienda.subida_pct": 0 });
        const p = await pulsar("paneladmin_cat_precios", { guildId: g });
        expect(texto(p)).toContain("**50 %** del precio · ✅ activa");
        expect(texto(p)).toContain("📉 precio fijo (0 %)");
    });

    test("guardar actualiza los ajustes con auditoría y vuelve a precios con el aviso", async () => {
        const g = nuevoServidor();
        const p = await formulario(
            "paneladmin_cat_precios_modal",
            { recompra: "40", subida: "5", recuperacion: "1", tope: "150" },
            { guildId: g },
        );
        expect(guildSettings.getSettings(g).tienda).toMatchObject({
            recompra_pct: 40,
            subida_pct: 5,
            recuperacion_pct: 1,
            tope_pct: 150,
        });
        expect(auditoria(g, "tienda.precios")).toBe(1);
        expect(texto(p)).toContain("✅ Recompra 40 % · subida 5 % por compra (activa)");
        expect(texto(p)).toContain("**40 %** del precio · ✅ activa");
        expect(texto(p)).toContain("**150 %** sobre el precio base");
        expect(ids(p)).toContain("paneladmin_cat_home");
    });

    test("un valor fuera de rango avisa sin guardar ni auditar y deja volver", async () => {
        const g = nuevoServidor();
        const p = await formulario(
            "paneladmin_cat_precios_modal",
            { recompra: "40", subida: "-1", recuperacion: "1", tope: "150" },
            { guildId: g },
        );
        expect(texto(p)).toContain("❌ Los cuatro son números entre 0 y 1000.");
        expect(ids(p)).toContain("paneladmin_cat_home");
        expect(auditoria(g, "tienda.precios")).toBe(0);
        expect(guildSettings.getSettings(g).tienda.subida_pct).not.toBe(-1);
    });
});

describe("🎟️ Códigos canjeables por filas", () => {
    test("sin códigos avisa y deja crear, desactivar y volver", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cat_codigos", { guildId: g });
        expect(texto(p)).not.toContain("Sección abierta");
        expect(texto(p)).toContain("No hay códigos. Crea uno con ➕.");
        expect(ids(p)).toEqual(expect.arrayContaining(["paneladmin_cat_codigo_crear", "paneladmin_cat_codigo_off", "paneladmin_cat_home"]));
        expect(botones(p).some((b) => b.custom_id.startsWith("paneladmin_cat_codigo_off_"))).toBe(false);
    });

    test("muestra activo, caducado, agotado y desactivado con su botón deshabilitado cuando no vale", async () => {
        const g = nuevoServidor();
        const objetoId = crearObjeto("Amuleto de la suerte");
        crearCodigo("ACTIVO", { monedas: 100, usosMax: 5 });
        crearCodigo("CADUCADO", { monedas: 50, usosMax: 2, caduca: Date.now() + 3600000 });
        crearCodigo("AGOTADO", { monedas: 25, usosMax: 1 });
        const obj = crearCodigo("PREMIO", { monedas: 0, objetoId, usosMax: 3 });
        crearCodigo("APAGADO", { monedas: 10 });
        db.prepare("UPDATE codigos SET caduca = ? WHERE codigo = 'CADUCADO'").run(Date.now() - 1000);
        db.prepare("UPDATE codigos SET usos = usos_max WHERE codigo = 'AGOTADO'").run();
        codigos.desactivar("APAGADO");

        const p = await pulsar("paneladmin_cat_codigos", { guildId: g });
        const t = texto(p);
        expect(t).toContain("`ACTIVO` 🟢 activo");
        expect(t).toContain("`CADUCADO` ⌛ caducado");
        expect(t).toContain("`AGOTADO` 🔴 agotado");
        expect(t).toContain("`APAGADO` 🔴 desactivado");
        expect(t).toContain("`PREMIO` 🟢 activo");
        expect(t).toContain("Amuleto de la suerte");
        expect(t).toContain("0/5 usos");
        expect(t).toContain("Sin caducidad");
        expect(t).toContain("Caduca");
        expect(ids(p)).toContain(`paneladmin_cat_codigo_off_${obj}`);

        const porId = new Map(botones(p).map((b) => [b.custom_id, b]));
        expect(Boolean(porId.get("paneladmin_cat_codigo_off_ACTIVO").disabled)).toBe(false);
        expect(Boolean(porId.get("paneladmin_cat_codigo_off_CADUCADO").disabled)).toBe(true);
        expect(Boolean(porId.get("paneladmin_cat_codigo_off_AGOTADO").disabled)).toBe(true);
        expect(Boolean(porId.get("paneladmin_cat_codigo_off_APAGADO").disabled)).toBe(true);

        const modal = await abrirModal("paneladmin_cat_codigo_off_ACTIVO", { guildId: g });
        expect(modal.data.custom_id).toBe("paneladmin_cat_codigo_off_modal");
        const datos = JSON.stringify(modal.toJSON());
        expect(datos).toContain('"custom_id":"codigo"');
        expect(datos).toContain('"value":"ACTIVO"');

        const hecho = await formulario("paneladmin_cat_codigo_off_modal", { codigo: "ACTIVO" }, { guildId: g });
        expect(texto(hecho)).toContain("🚫 Código desactivado.");
        expect(db.prepare("SELECT activo FROM codigos WHERE codigo = 'ACTIVO'").get().activo).toBe(0);
        expect(texto(hecho)).toContain("`ACTIVO` 🔴 desactivado");
        expect(auditoria(g, "codigo.desactivar")).toBe(1);

        const otraVez = await formulario("paneladmin_cat_codigo_off_modal", { codigo: "ACTIVO" }, { guildId: g });
        expect(texto(otraVez)).toContain("❌ Ese código no existe o ya estaba desactivado.");
        expect(auditoria(g, "codigo.desactivar")).toBe(1);

        const viejo = await pulsar("paneladmin_cat_codigo_off_APAGADO", { guildId: g });
        expect(texto(viejo)).toContain("❌ Ese código no existe o ya estaba desactivado.");
        expect(ids(viejo)).toContain("paneladmin_cat_home");
    });

    test("crear código valida fechas en Madrid o vacías, guarda con auditoría y vuelve a códigos", async () => {
        const g = nuevoServidor();
        const objetoId = crearObjeto("Poción roja");
        const modal = await abrirModal("paneladmin_cat_codigo_crear", { guildId: g });
        expect(modal.data.custom_id).toBe("paneladmin_cat_codigo_crear_modal");
        const datos = JSON.stringify(modal.toJSON());
        for (const campo of ["codigo", "monedas", "objeto", "usos", "caduca"]) expect(datos).toContain(`"custom_id":"${campo}"`);

        const conFecha = await formulario(
            "paneladmin_cat_codigo_crear_modal",
            { codigo: "BIENVENIDA", monedas: "100", objeto: "", usos: "3", caduca: "15/01/2027 10:30" },
            { guildId: g },
        );
        const fila = db.prepare("SELECT * FROM codigos WHERE codigo = 'BIENVENIDA'").get();
        expect(fila).toMatchObject({ monedas: 100, objetoId: null, usos_max: 3, usos: 0 });
        expect(new Date(fila.caduca).toISOString()).toBe("2027-01-15T09:30:00.000Z");
        expect(auditoria(g, "codigo.crear")).toBe(1);
        expect(texto(conFecha)).toContain("✅ Código **BIENVENIDA** creado.");
        expect(texto(conFecha)).toContain("`BIENVENIDA` 🟢 activo");
        expect(ids(conFecha)).toContain("paneladmin_cat_codigo_crear");

        const sinFecha = await formulario(
            "paneladmin_cat_codigo_crear_modal",
            { codigo: "SINCADUCA", monedas: "0", objeto: String(objetoId), usos: "1", caduca: "" },
            { guildId: g },
        );
        const fila2 = db.prepare("SELECT * FROM codigos WHERE codigo = 'SINCADUCA'").get();
        expect(fila2).toMatchObject({ monedas: 0, objetoId, usos_max: 1, caduca: null });
        expect(auditoria(g, "codigo.crear")).toBe(2);
        expect(texto(sinFecha)).toContain("Poción roja");

        const mala = await formulario(
            "paneladmin_cat_codigo_crear_modal",
            { codigo: "MALA", monedas: "10", objeto: "", usos: "1", caduca: "31/02/2027" },
            { guildId: g },
        );
        expect(texto(mala)).toContain("La fecha es DD/MM/AAAA o DD/MM/AAAA HH:MM, en hora de Madrid.");
        expect(ids(mala)).toContain("paneladmin_cat_home");
        expect(auditoria(g, "codigo.crear")).toBe(2);
        expect(db.prepare("SELECT 1 FROM codigos WHERE codigo = 'MALA'").get()).toBeUndefined();
    });

    test("una lista larga de códigos se pagina entera sin recortes y cabe en 40/4.000", async () => {
        const g = nuevoServidor();
        const nombre = "Objeto de premio " + "p".repeat(80);
        const objetoId = crearObjeto(nombre);
        const creados = [];
        for (let i = 0; i < 30; i++) {
            const codigo = `L${String(i).padStart(4, "0")}`;
            crearCodigo(codigo, { monedas: 1000 + i, objetoId, usosMax: 20 });
            creados.push(codigo);
        }
        const vistas = await recorrer("paneladmin_cat_codigos", { guildId: g });
        expect(vistas.length).toBeGreaterThan(1);
        const todo = textoDe(vistas);
        for (const codigo of creados) expect(todo).toContain(`\`${codigo}\``);
        const botonesCodigo = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cat_codigo_off_L")),
        );
        expect(new Set(botonesCodigo).size).toBe(30);
        expect(vistas.length).toBeLessThan(60);
        const fuera = await pulsar("paneladmin_cat_codigos_p_99", { guildId: g });
        expect(texto(fuera)).toBe(texto(vistas.at(-1)));
    });
});

describe("🛒 Extras: ids de siempre, mensajes viejos, permisos y doble pulsación", () => {
    test("los botones y formularios de siempre siguen funcionando en V2", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Antiguo");
        aLaVenta(id, 100);
        crearCodigo("VIEJO", { monedas: 10 });
        for (const buttonId of [
            "paneladmin_cat_oferta",
            "paneladmin_cat_precios",
            "paneladmin_cat_codigos",
            "paneladmin_cat_codigos_p_0",
        ]) {
            const p = await pulsar(buttonId, { guildId: g });
            expect(texto(p)).not.toContain("Sección abierta");
            expect(ids(p)).toContain("paneladmin_cat_home");
        }
        const modalOferta = await abrirModal(`paneladmin_cat_oferta_obj_${id}`, { guildId: g });
        expect(modalOferta.data.custom_id).toBe("paneladmin_cat_oferta_modal");
        const modalCrear = await abrirModal("paneladmin_cat_codigo_crear", { guildId: g });
        expect(modalCrear.data.custom_id).toBe("paneladmin_cat_codigo_crear_modal");
        const modalOff = await abrirModal("paneladmin_cat_codigo_off", { guildId: g });
        expect(modalOff.data.custom_id).toBe("paneladmin_cat_codigo_off_modal");
        const guardado = await formulario(
            "paneladmin_cat_oferta_modal",
            { id: String(id), descuento: "15", inicio: "", fin: "" },
            { guildId: g },
        );
        expect(texto(guardado)).toContain("🏷️ Oferta del **15 %**");
        expect(db.prepare("SELECT descuento FROM tienda WHERE objetoId = ?").get(id).descuento).toBe(15);
    });

    test("un mensaje anterior al cambio con su botón global pasa a V2 y sigue funcionando", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Viejo");
        aLaVenta(id, 100);
        crearCodigo("ANTIGUO", { monedas: 5 });
        const viejo = { id: "msg-viejo-1361", flags: 0, content: "Panel antiguo", embeds: [{ data: { title: "Viejo" } }] };
        for (const customId of ["paneladmin_cat_oferta", "paneladmin_cat_precios", "paneladmin_cat_codigos"]) {
            const p = await pulsar(customId, { guildId: g, message: viejo });
            expect(texto(p)).not.toContain("Sección abierta");
            expect(ids(p)).toContain("paneladmin_cat_home");
        }
        const codigosViejos = await pulsar("paneladmin_cat_codigos_p_0", { guildId: g, message: viejo });
        expect(texto(codigosViejos)).toContain("`ANTIGUO`");
    });

    test("sin permiso de admin no se abre ni se ejecuta ninguna acción", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Protegido");
        aLaVenta(id, 100);
        crearCodigo("PROTEGIDO", { monedas: 10 });
        for (const customId of [
            "paneladmin_cat_oferta",
            "paneladmin_cat_precios",
            "paneladmin_cat_codigos",
            "paneladmin_cat_codigos_p_0",
            `paneladmin_cat_oferta_obj_${id}`,
            "paneladmin_cat_precios_edit_recompra",
            "paneladmin_cat_codigo_off_PROTEGIDO",
            "paneladmin_cat_codigo_crear",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.showModal).not.toHaveBeenCalled();
        }
        const modal = interaccion({
            customId: "paneladmin_cat_oferta_modal",
            guildId: g,
            admin: false,
            fields: campos({ id: String(id), descuento: "10", inicio: "", fin: "" }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        expect(db.prepare("SELECT descuento FROM tienda WHERE objetoId = ?").get(id).descuento).toBe(0);
        expect(auditoria(g, "tienda.oferta")).toBe(0);
    });

    test("pulsar dos veces seguidas pantallas o botones deja pantallas válidas y no audita de más", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Doble");
        aLaVenta(id, 100);
        crearCodigo("DOBLE", { monedas: 10 });
        for (const customId of ["paneladmin_cat_oferta", "paneladmin_cat_precios", "paneladmin_cat_codigos"]) {
            const a = await pulsar(customId, { guildId: g });
            const b = await pulsar(customId, { guildId: g });
            expect(texto(a)).toBe(texto(b));
        }
        const m1 = await abrirModal(`paneladmin_cat_oferta_obj_${id}`, { guildId: g });
        const m2 = await abrirModal(`paneladmin_cat_oferta_obj_${id}`, { guildId: g });
        expect(m1.data.custom_id).toBe(m2.data.custom_id);
        expect(auditoria(g, "tienda.oferta")).toBe(0);
        expect(auditoria(g, "codigo.desactivar")).toBe(0);
    });
});
