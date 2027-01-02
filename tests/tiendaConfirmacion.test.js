// Confirmación de compra y compra realizada con la ficha dibujada del objeto (#1319): tipo, rareza y nombre en la
// imagen, precio, stock y efectivo antes de confirmar, botón Sacar del banco de vuelta con su imagen, doble clic sin
// doble cobro (también con el dibujo diferido), otra persona, objeto agotado/borrado/cambiado de precio, sin saldo,
// rol que falla, mensajes ya publicados, cancelar sin adjunto colgando, fallo del dibujo o de Discord al editar y
// límites de Components V2 con textos largos.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const tienda = require("../src/systems/tienda");
const comando = require("../src/commands/economia/tienda");
const extras = require("../src/perfil/tiendaExtras");
const dineroBotones = require("../src/perfil/dinero");
const dibujo = require("../src/paneles/tiendaDibujo");
const paneles = require("../src/paneles/tienda");
const { metaDe, nombreDeImagen, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-confirmacion-1319";
let n = 0;

guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);

const miembro = (id, extra = {}) => ({
    id,
    displayName: id,
    user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map(), add: jest.fn(async () => {}) },
    permissions: { has: () => false },
    ...extra,
});

const guild = (extra = {}) => ({
    id: G,
    name: "Bosque Encantado",
    members: { cache: new Map(), fetch: async (id) => miembro(id) },
    roles: { cache: new Map() },
    channels: { fetch: async () => null },
    ...extra,
});

const usuario = (efectivo = 5000, banco = 0) => {
    const id = `conf-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ?, negro = 0 WHERE userId = ?").run(efectivo, banco, id);
    return id;
};

const objeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, imagen, rolId) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(
            nombre,
            extra.descripcion ?? "Una descripción",
            extra.tipo ?? "arma",
            extra.categoria ?? "armas",
            extra.rareza ?? "raro",
            extra.imagen ?? null,
            extra.rolId ?? null,
        ).lastInsertRowid;

const aLaVenta = (objetoId, precio = 100, extra = {}) =>
    db
        .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento, oferta_inicio, oferta_fin) VALUES (?, ?, ?, ?, ?, ?)")
        .run(objetoId, precio, extra.stock ?? null, extra.descuento ?? 0, extra.oferta_inicio ?? null, extra.oferta_fin ?? null)
        .lastInsertRowid;

const cantidad = (userId, objetoId) =>
    db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ? AND itemId = ?").get(userId, objetoId).n;

const mensajeV2 = (userId, extra = {}) => ({
    id: `msg-${++n}`,
    flags: FLAG_V2,
    interaction: { user: { id: userId } },
    components: [],
    attachments: [],
    ...extra,
});

const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    guild: guild(),
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    member: miembro(userId),
    message: mensajeV2(userId),
    values: [],
    fields: { getTextInputValue: () => "" },
    isButton: () => true,
    isFromMessage: () => true,
    reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
    update: jest.fn(async () => {}),
    deferReply: jest.fn(async () => ({ interaction: { responseMessageId: `resp-${++n}` } })),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => ({ id: `resp-${++n}` })),
    followUp: jest.fn(async () => ({ id: `fu-${++n}` })),
    showModal: jest.fn(async () => {}),
    ...extra,
});

const comprobarV2 = (payload, nombre, { edicion = true } = {}) => {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
    }
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    expect({ nombre, suma: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, suma: true });
    return payload;
};

beforeEach(() => {
    db.prepare("DELETE FROM tienda_deseos").run();
    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto"));
});

afterEach(() => jest.restoreAllMocks());

beforeEach(sinAnimacionTienda);

test("la confirmación enseña la ficha dibujada del objeto con precio, stock, efectivo y política", () => {
    const u = usuario(12500, 1000);
    const obj = objeto("Espada del Alba", {
        descripcion: "Acero forjado en el bosque.",
        tipo: "arma",
        rareza: "raro",
    });
    const tiendaId = aLaVenta(obj, 1200, { stock: 4 });
    const item = tienda.itemTienda(tiendaId);
    const payload = comprobarV2(
        paneles.buildConfirmacion(item, 12500, { buy_cooldown_sec: 5, daily_limit: 10 }, u),
        "confirmación normal",
        { edicion: false },
    );
    expect(metaDe(payload)).toMatchObject({
        tipo: "imagen",
        prefijo: "tienda-objeto",
        datos: { tipo: "arma", rareza: "raro", nombre: "Espada del Alba" },
    });
    const t = texto(payload);
    expect(t).toContain("## ¿Confirmar compra?");
    expect(t).toContain("**Espada del Alba**");
    expect(t).toContain("Acero forjado en el bosque.");
    expect(t).toContain("💰 Precio: **1200 🪙**");
    expect(t).toContain("📦 Stock: 4");
    expect(t).toContain("💵 Tu efectivo: **12.500 🪙**");
    expect(t).not.toContain("no te llega");
    expect(t).toContain("Política: cooldown **5s** · límite diario **10**");
    expect(ids(payload)).toEqual(expect.arrayContaining([`tienda_comprar_${tiendaId}`, "tienda_cancelar", `mercado_deseo_${tiendaId}`]));
    expect(ids(payload)).not.toContain(`dinero_sacar_tienda_confirmar_${tiendaId}`);
    expect(botones(payload).find((b) => b.custom_id === `tienda_comprar_${tiendaId}`)).toMatchObject({ style: 3 });
});

test("la confirmación conserva la imagen del catálogo como miniatura y no la pierde", () => {
    const u = usuario(12500);
    const obj = objeto("Espada con imagen", { imagen: "https://ejemplo.test/espada.png" });
    const tiendaId = aLaVenta(obj, 100);
    const payload = paneles.buildConfirmacion(tienda.itemTienda(tiendaId), 12500, {}, u);
    expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).toContain("https://ejemplo.test/espada.png");
    expect(payload.files).toBeUndefined();
});

test("sin saldo enseña «Sacar del banco» y, tras sacar, vuelve a la confirmación con su imagen", async () => {
    const u = usuario(100, 5000);
    const obj = objeto("Espada cara", { tipo: "arma", rareza: "raro" });
    const tiendaId = aLaVenta(obj, 500, { stock: 2 });
    const item = tienda.itemTienda(tiendaId);
    const sinSaldo = comprobarV2(paneles.buildConfirmacion(item, 100, {}, u), "sin saldo", { edicion: false });
    expect(texto(sinSaldo)).toContain("💵 Tu efectivo: **100 🪙** (no te llega: saca del banco)");
    expect(ids(sinSaldo)).toContain(`dinero_sacar_tienda_confirmar_${tiendaId}`);

    // Sin banco no sale el botón de sacar.
    const pobre = usuario(100, 0);
    const sinBanco = paneles.buildConfirmacion(item, 100, {}, pobre);
    expect(ids(sinBanco)).not.toContain(`dinero_sacar_tienda_confirmar_${tiendaId}`);

    // Comprar sin saldo avisa y no cobra ni entrega.
    const comprar = interaccion(u, `tienda_comprar_${tiendaId}`);
    await comando.handleButton(null, comprar);
    expect(dinero.efectivo(u)).toBe(100);
    expect(cantidad(u, obj)).toBe(0);
    expect(texto(comprobarV2(comprar.editReply.mock.calls[0][0], "compra sin saldo"))).toMatch(/No te llega el efectivo/);

    // Sacar del banco desde el botón de la confirmación repinta la confirmación con la ficha dibujada.
    const modal = interaccion(u, `dinero_modal_sacar_tienda_confirmar_${tiendaId}`, {
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "1000" },
    });
    await dineroBotones.handleModal(null, modal);
    expect(modal.deferUpdate).toHaveBeenCalledTimes(1);
    expect(modal.update).not.toHaveBeenCalled();
    const vuelta = comprobarV2(modal.editReply.mock.calls[0][0], "confirmación tras sacar");
    expect(texto(vuelta)).toContain("## ¿Confirmar compra?");
    expect(texto(vuelta)).toContain("**Espada cara**");
    expect(texto(vuelta)).toContain("💵 Tu efectivo: **1100 🪙**");
    expect(ids(vuelta)).not.toContain(`dinero_sacar_tienda_confirmar_${tiendaId}`);
    expect(vuelta.files).toHaveLength(1);
    expect(vuelta.files[0].name).toMatch(/^tienda-objeto-/);
    expect(dinero.cuenta(u)).toMatchObject({ efectivo: 1100, banco: 4000 });
});

test("abrir la confirmación responde antes de dibujar, cae sin imagen si falla y quita el adjunto anterior", async () => {
    const u = usuario();
    const obj = objeto("Espada dibujada", { tipo: "arma", rareza: "raro" });
    const tiendaId = aLaVenta(obj, 100);
    const orden = [];
    let fallar = false;
    dibujo.renderizarObjeto.mockImplementation(async () => {
        orden.push("dibujo");
        if (fallar) throw new Error("resvg roto");
        return Buffer.from("png-objeto");
    });
    const viejoAdjunto = {
        id: "adj-conf",
        filename: "tienda-objeto-anterior.png",
    };
    for (const [nombre, debeFallar] of [
        ["con imagen", false],
        ["sin imagen", true],
    ]) {
        orden.length = 0;
        fallar = debeFallar;
        limpiarCachesImagen();
        const i = interaccion(u, `tienda_confirmar_${tiendaId}`, {
            message: mensajeV2(u, { attachments: [viejoAdjunto] }),
        });
        i.deferUpdate.mockImplementation(async () => {
            orden.push("deferUpdate");
        });
        i.editReply.mockImplementation(async () => {
            orden.push("editReply");
            return { id: "resp" };
        });
        await comando.handleButton(null, i);
        expect({ nombre, orden }).toEqual({ nombre, orden: ["deferUpdate", "dibujo", "editReply"] });
        expect({ nombre, update: i.update.mock.calls.length }).toEqual({ nombre, update: 0 });
        const payload = comprobarV2(i.editReply.mock.calls[0][0], nombre);
        expect(payload.attachments).toEqual([]);
        expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).not.toContain(viejoAdjunto.filename);
        if (debeFallar) {
            expect(payload.files).toBeUndefined();
            expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).not.toContain('"type":12');
            expect(texto(payload)).toContain("## ¿Confirmar compra?");
        } else {
            expect(payload.files).toHaveLength(1);
            expect(payload.files[0].name).toMatch(/^tienda-objeto-/);
        }
        expect(texto(payload)).toContain("Espada dibujada");
    }
});

test("la compra realizada enseña la ficha dibujada, el precio, el rol y los botones de después de comprar", async () => {
    const u = usuario(1000);
    const obj = objeto("Poción roja", { tipo: "consumible", rareza: "común", descripcion: "Cura heridas." });
    const tiendaId = aLaVenta(obj, 20, { stock: 3 });
    const i = interaccion(u, `tienda_comprar_${tiendaId}`);
    await comando.handleButton(null, i);
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i.update).not.toHaveBeenCalled();
    const payload = comprobarV2(i.editReply.mock.calls[0][0], "compra realizada");
    expect(dibujo.renderizarObjeto).toHaveBeenCalledWith({ tipo: "consumible", rareza: "común", nombre: "Poción roja" });
    const t = texto(payload);
    expect(t).toContain("## ✅ ¡Compra realizada!");
    expect(t).toContain("Has comprado **Poción roja** por **20 🪙**.");
    expect(t).toContain("💵 Efectivo: **980 🪙**");
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].name).toMatch(/^tienda-objeto-/);
    expect(ids(payload)).toEqual(["tienda_volver_1", "tienda_inv_1", `tienda_usar_${obj}_1`]);
    expect(dinero.efectivo(u)).toBe(980);
    expect(cantidad(u, obj)).toBe(1);
    expect(tienda.itemTienda(tiendaId).stock).toBe(2);
});

test("la compra realizada reutiliza la ficha que ya estaba en el mensaje de confirmación", async () => {
    const u = usuario(1000);
    const obj = objeto("Espada reutilizada", { tipo: "arma", rareza: "épico" });
    const tiendaId = aLaVenta(obj, 100);
    const item = tienda.itemTienda(tiendaId);
    const nombre = nombreDeImagen("tienda-objeto", { tipo: item.tipo, rareza: item.rareza, nombre: item.nombre });
    const i = interaccion(u, `tienda_comprar_${tiendaId}`, {
        message: mensajeV2(u, { attachments: [{ id: "adj-obj", filename: nombre }] }),
    });
    await comando.handleButton(null, i);
    expect(dibujo.renderizarObjeto).not.toHaveBeenCalled();
    const payload = comprobarV2(i.editReply.mock.calls[0][0], "compra reutilizando ficha");
    expect(payload.files).toBeUndefined();
    expect(payload.attachments).toEqual([{ id: "adj-obj", filename: nombre }]);
    expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).toContain(`attachment://${nombre}`);
    expect(texto(payload)).toContain("¡Compra realizada!");
});

test("pulsar dos veces seguidas Confirmar compra no cobra ni entrega dos veces, también mientras se dibuja", async () => {
    const u = usuario(1000);
    const obj = objeto("Objeto con dibujo lento", { tipo: "arma", rareza: "legendario" });
    const tiendaId = aLaVenta(obj, 250, { stock: 1 });
    let resolver;
    let avisarDibujo;
    const dibujoPendiente = new Promise((r) => {
        resolver = r;
    });
    const empezado = new Promise((r) => {
        avisarDibujo = r;
    });
    dibujo.renderizarObjeto.mockImplementation(() => {
        avisarDibujo();
        return dibujoPendiente;
    });

    const i1 = interaccion(u, `tienda_comprar_${tiendaId}`);
    const primera = comando.handleButton(null, i1);
    await empezado;
    expect(dinero.efectivo(u)).toBe(750);
    const i2 = interaccion(u, `tienda_comprar_${tiendaId}`);
    await comando.handleButton(null, i2);
    expect(texto(i2.update.mock.calls[0][0])).toContain("Ya estás procesando");
    expect(dinero.efectivo(u)).toBe(750);
    resolver(Buffer.from("png-objeto"));
    await primera;
    expect(texto(i1.editReply.mock.calls[0][0])).toContain("¡Compra realizada!");
    expect(dinero.efectivo(u)).toBe(750);
    expect(cantidad(u, obj)).toBe(1);
    expect(tienda.itemTienda(tiendaId).stock).toBe(0);
    expect(i2.editReply).not.toHaveBeenCalled();
});

test("otra persona no puede usar los botones de la confirmación ni provoca el dibujo", async () => {
    const duena = usuario(1000);
    const otra = usuario(1000);
    const obj = objeto("Espada ajena", { tipo: "arma", rareza: "raro" });
    const tiendaId = aLaVenta(obj, 200, { stock: 1 });
    dibujo.renderizarObjeto.mockClear();
    const casos = [
        [`tienda_confirmar_${tiendaId}`, (i) => comando.handleButton(null, i)],
        [`tienda_comprar_${tiendaId}`, (i) => comando.handleButton(null, i)],
        [`mercado_deseo_${tiendaId}`, (i) => extras.handleButton(null, i)],
        ["tienda_cancelar", (i) => comando.handleButton(null, i)],
    ];
    for (const [customId, lanzar] of casos) {
        const i = interaccion(otra, customId, {
            message: mensajeV2(duena, { id: `msg-ajeno-${++n}` }),
        });
        await lanzar(i);
        expect({
            customId,
            update: i.update.mock.calls.length,
            defer: i.deferUpdate.mock.calls.length,
            edit: i.editReply.mock.calls.length,
        }).toEqual({ customId, update: 0, defer: 0, edit: 0 });
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    }
    expect(dibujo.renderizarObjeto).not.toHaveBeenCalled();
    expect(dinero.efectivo(duena)).toBe(1000);
    expect(cantidad(duena, obj)).toBe(0);
});

test("si el objeto se agota, se borra o cambia de precio entre pintar y confirmar", async () => {
    const u = usuario(1000);
    const objAgota = objeto("Espada que se agota");
    const idAgota = aLaVenta(objAgota, 100, { stock: 1 });
    const objBorra = objeto("Espada que se borra");
    const idBorra = aLaVenta(objBorra, 100, { stock: 1 });
    const objPrecio = objeto("Espada que sube");
    const idPrecio = aLaVenta(objPrecio, 100);
    // Pintar las tres confirmaciones antes de que cambien.
    for (const id of [idAgota, idBorra, idPrecio]) paneles.buildConfirmacion(tienda.itemTienda(id), 1000, {}, u);

    db.prepare("UPDATE tienda SET stock = 0 WHERE id = ?").run(idAgota);
    const agotado = interaccion(u, `tienda_comprar_${idAgota}`, {
        message: mensajeV2(u, { attachments: [{ id: "adj", filename: "ficha.png" }] }),
    });
    await comando.handleButton(null, agotado);
    const payloadAgotado = comprobarV2(agotado.editReply.mock.calls[0][0], "agotado al confirmar");
    expect(texto(payloadAgotado)).toMatch(/agotado/);
    expect(payloadAgotado.attachments).toEqual([]);
    expect(dinero.efectivo(u)).toBe(1000);
    expect(cantidad(u, objAgota)).toBe(0);

    db.prepare("DELETE FROM tienda WHERE id = ?").run(idBorra);
    const borrado = interaccion(u, `tienda_comprar_${idBorra}`);
    await comando.handleButton(null, borrado);
    const payloadBorrado = comprobarV2(borrado.editReply.mock.calls[0][0], "borrado al confirmar");
    expect(texto(payloadBorrado)).toContain("❌ Objeto no encontrado.");
    expect(dinero.efectivo(u)).toBe(1000);
    expect(cantidad(u, objBorra)).toBe(0);

    db.prepare("UPDATE tienda SET precio = 250 WHERE id = ?").run(idPrecio);
    const sube = interaccion(u, `tienda_comprar_${idPrecio}`);
    await comando.handleButton(null, sube);
    const payloadSube = comprobarV2(sube.editReply.mock.calls[0][0], "precio cambiado");
    expect(texto(payloadSube)).toContain("¡Compra realizada!");
    expect(texto(payloadSube)).toContain("por **250 🪙**");
    expect(texto(payloadSube)).toContain("💵 Efectivo: **750 🪙**");
    expect(dinero.efectivo(u)).toBe(750);
    expect(cantidad(u, objPrecio)).toBe(1);
});

test("si falla el rol de un objeto de tipo rol, la compra cobrada se sigue enseñando con el aviso", async () => {
    const u = usuario(1000);
    const obj = objeto("Rol misterioso", { tipo: "rol", rareza: "legendario", rolId: "R-1319" });
    const tiendaId = aLaVenta(obj, 300);
    const g = guild();
    g.roles.cache.set("R-1319", { id: "R-1319", name: "Rol Misterioso" });
    const member = miembro(u, {
        roles: {
            cache: new Map(),
            add: jest.fn(async () => {
                throw new Error("Missing Permissions");
            }),
        },
    });
    const i = interaccion(u, `tienda_comprar_${tiendaId}`, { guild: g, member });
    await comando.handleButton(null, i);
    const payload = comprobarV2(i.editReply.mock.calls[0][0], "rol que falla");
    expect(texto(payload)).toContain("¡Compra realizada!");
    expect(texto(payload)).toContain("⚠️ No se pudo asignar el rol (permisos insuficientes).");
    expect(payload.files).toHaveLength(1);
    expect(dinero.efectivo(u)).toBe(700);
    expect(cantidad(u, obj)).toBe(1);
});

test("los botones de una confirmación publicada antes del cambio la convierten al pulsarlos", async () => {
    const u = usuario(1000);
    const obj = objeto("Espada antigua", { tipo: "arma", rareza: "raro" });
    const tiendaId = aLaVenta(obj, 200, { stock: 2 });
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "confirmación antigua",
        embeds: [{ data: { title: "¿Confirmar compra?", description: "en embed" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-viejo", filename: "antiguo.png" }],
    };

    const deseo = interaccion(u, `mercado_deseo_${tiendaId}`, { message: viejo });
    await extras.handleButton(null, deseo);
    expect(deseo.deferUpdate).toHaveBeenCalledTimes(1);
    expect(deseo.update).not.toHaveBeenCalled();
    const confirmacion = comprobarV2(deseo.editReply.mock.calls[0][0], "deseo desde mensaje viejo");
    expect(confirmacion.content).toBeNull();
    expect(confirmacion.embeds).toEqual([]);
    expect(texto(confirmacion)).toContain("## ¿Confirmar compra?");
    expect(botones(confirmacion).map((b) => b.label)).toContain("⭐ Siguiendo (quitar)");
    expect(confirmacion.files[0].name).toMatch(/^tienda-objeto-/);
    expect(JSON.stringify(confirmacion.components.map((c) => c.toJSON()))).not.toContain("antiguo.png");

    const comprar = interaccion(u, `tienda_comprar_${tiendaId}`, { message: viejo });
    await comando.handleButton(null, comprar);
    expect(comprar.deferUpdate).toHaveBeenCalledTimes(1);
    const compra = comprobarV2(comprar.editReply.mock.calls[0][0], "compra desde mensaje viejo");
    expect(compra.content).toBeNull();
    expect(compra.embeds).toEqual([]);
    expect(texto(compra)).toContain("## ✅ ¡Compra realizada!");
    expect(compra.files[0].name).toMatch(/^tienda-objeto-/);
    expect(JSON.stringify(compra.components.map((c) => c.toJSON()))).not.toContain("antiguo.png");
    expect(dinero.efectivo(u)).toBe(800);
});

test("cancelar vuelve al catálogo sin dejar colgando el adjunto de la confirmación", async () => {
    const u = usuario();
    const obj = objeto("Espada cancelada");
    aLaVenta(obj, 100);
    jest.spyOn(dibujo, "renderizarCabecera").mockRejectedValue(new Error("resvg roto"));
    const confirmacion = paneles.buildConfirmacion(
        tienda.itemsTienda().find((i) => i.id === obj),
        5000,
        {},
        u,
    );
    const nombreFicha = nombreDeImagen(metaDe(confirmacion).prefijo, metaDe(confirmacion).datos);
    const i = interaccion(u, "tienda_cancelar", {
        message: mensajeV2(u, { attachments: [{ id: "adj-ficha", filename: nombreFicha }] }),
    });
    await comando.handleButton(null, i);
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i.update).not.toHaveBeenCalled();
    const catalogo = comprobarV2(i.editReply.mock.calls[0][0], "cancelar a catálogo sin dibujo");
    expect(catalogo.attachments).toEqual([]);
    expect(catalogo.files).toBeUndefined();
    expect(texto(catalogo)).toContain("### 🛒 Catálogo\n-# Sección abierta");
    expect(JSON.stringify(catalogo.components.map((c) => c.toJSON()))).not.toContain(nombreFicha);
});

test("si falla el dibujo o Discord al editar, la compra cobrada se sigue enseñando y no se repite", async () => {
    // Falla el dibujo de la compra realizada: sale sin imagen pero con la compra.
    const u = usuario(1000);
    const obj = objeto("Objeto sin dibujo al comprar");
    const idSinDibujo = aLaVenta(obj, 100, { stock: 1 });
    dibujo.renderizarObjeto.mockRejectedValueOnce(new Error("resvg roto"));
    const sinDibujo = interaccion(u, `tienda_comprar_${idSinDibujo}`);
    await comando.handleButton(null, sinDibujo);
    const payload = comprobarV2(sinDibujo.editReply.mock.calls[0][0], "compra sin dibujo");
    expect(payload.files).toBeUndefined();
    expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).not.toContain('"type":12');
    expect(texto(payload)).toContain("## ✅ ¡Compra realizada!");
    expect(dinero.efectivo(u)).toBe(900);
    expect(cantidad(u, obj)).toBe(1);

    // Discord rechaza editar el mensaje: la compra se abre en un privado y no se cobra dos veces.
    const obj2 = objeto("Objeto con edición rota");
    const tiendaId = aLaVenta(obj2, 100, { stock: 1 });
    const rechaza = jest.fn(async () => {
        throw new Error("Discord no deja editar");
    });
    const i = interaccion(u, `tienda_comprar_${tiendaId}`, { editReply: rechaza });
    await comando.handleButton(null, i);
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i.editReply).toHaveBeenCalledTimes(1);
    expect(i.followUp).toHaveBeenCalledTimes(1);
    const privado = comprobarV2(i.followUp.mock.calls[0][0], "compra en privado", { edicion: false });
    expect(texto(privado)).toContain("## ✅ ¡Compra realizada!");
    expect(dinero.efectivo(u)).toBe(800);
    expect(cantidad(u, obj2)).toBe(1);
    // Volver a pulsar ya no cobra ni entrega otra vez (el objeto está agotado).
    const repetida = interaccion(u, `tienda_comprar_${tiendaId}`);
    await comando.handleButton(null, repetida);
    expect(dinero.efectivo(u)).toBe(800);
    expect(cantidad(u, obj2)).toBe(1);
});

test("la confirmación y la compra realizada con textos largos caben en 40 componentes y 4.000 caracteres", () => {
    const LARGO = "Nombre larguísimo de objeto de la tienda con muchas palabras ".repeat(4);
    const DESC = "Descripción muy larga con detalles, condiciones y adornos para llenar el texto. ".repeat(20);
    const u = usuario(1, 5000);
    const obj = objeto(LARGO, { descripcion: DESC, tipo: "arma", rareza: "legendario" });
    const tiendaId = aLaVenta(obj, 123456, { stock: 5 });
    const item = tienda.itemTienda(tiendaId);
    const confirmacion = comprobarV2(
        paneles.buildConfirmacion(item, 1, { buy_cooldown_sec: 60, daily_limit: 10 }, u),
        "confirmación larga",
        { edicion: false },
    );
    expect(ids(confirmacion)).toContain(`dinero_sacar_tienda_confirmar_${tiendaId}`);
    const compra = comprobarV2(
        paneles.buildCompraRealizada({ ...item, id: obj, tipo: "consumible" }, "\n🎭 Rol asignado automáticamente.".repeat(4), 123456),
        "compra larga",
        { edicion: false },
    );
    expect(contarLimites(confirmacion).componentes).toBeLessThanOrEqual(40);
    expect(contarLimites(compra).componentes).toBeLessThanOrEqual(40);
});
