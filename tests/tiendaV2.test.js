// /tienda en Components V2 (#1312): todas las pantallas y transiciones salen en V2, los mensajes antiguos en embed
// pasan al formato nuevo (o a un mensaje privado si Discord no deja editarlos) y pulsar dos veces no cobra ni entrega dos veces.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const tienda = require("../src/systems/tienda");
const deseos = require("../src/systems/tiendaDeseos");
const comando = require("../src/commands/economia/tienda");
const extras = require("../src/perfil/tiendaExtras");
const dibujo = require("../src/paneles/tiendaDibujo");
const dineroVolver = require("../src/perfil/dineroVolver");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-v2";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);
guildSettings.setSetting(G, "tienda.recompra_pct", 50);
afterEach(() => jest.restoreAllMocks());

const nuevoUsuario = (efectivo = 5000) => {
    const id = `tv2-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const nuevoObjeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, efecto) VALUES (?, ?, ?, ?, ?, ?)")
        .run(
            nombre,
            extra.descripcion ?? "Una descripción",
            extra.tipo ?? "coleccionable",
            extra.categoria ?? null,
            extra.rareza ?? null,
            extra.efecto ?? null,
        ).lastInsertRowid;
const aLaVenta = (objetoId, precio = 100, stock = null) =>
    db.prepare("INSERT INTO tienda (objetoId, precio, stock) VALUES (?, ?, ?)").run(objetoId, precio, stock).lastInsertRowid;
const dar = (userId, objetoId) =>
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(userId, objetoId);
const cantidadInventario = (userId, objetoId) =>
    db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ? AND itemId = ?").get(userId, objetoId).n;

const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    member: { permissions: { has: () => false }, roles: { cache: new Map() } },
    guild: {
        id: G,
        roles: { cache: new Map() },
        channels: { fetch: async () => null },
        members: { fetch: async (id) => ({ id, user: { id, username: id, bot: false } }) },
    },
    // Un mensaje publicado antes del cambio, en embed clásico.
    message: {
        id: `msg-${++n}`,
        content: "",
        embeds: [{ data: { title: "Panel antiguo de la tienda", description: "en embed" } }],
        interaction: { user: { id: userId } },
    },
    isButton: () => true,
    values: [],
    fields: { getTextInputValue: () => "" },
    reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
    update: jest.fn(async () => {}),
    showModal: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => {}),
    followUp: jest.fn(async () => ({ id: `fu-${++n}` })),
    ...extra,
});

const comprobarV2 = (payload, { edicion = false } = {}) => {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.allowedMentions).toEqual({ parse: [] });
    if (edicion) {
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
    } else {
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
    }
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
};

beforeEach(sinAnimacionTienda);

test("/tienda responde en público con el panel en Components V2", async () => {
    const u = nuevoUsuario();
    const obj = nuevoObjeto("Anillo de prueba");
    aLaVenta(obj, 150);
    const i = interaccion(u, "tienda", { isButton: () => false });
    await comando.run(null, i);
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    comprobarV2(payload);
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(texto(payload)).toContain("## 🛒 Tienda del Servidor");
    expect(ids(payload)).toEqual(expect.arrayContaining(["tienda_volver_1", "tienda_inv_1_tab", "historial_ver_1"]));
});

test("todas las pantallas de la tienda se ven en V2 al pulsar un mensaje publicado antes", async () => {
    const u = nuevoUsuario();
    const obj = nuevoObjeto("Objeto de pantallas");
    const tiendaId = aLaVenta(obj, 200);
    dar(u, obj);
    deseos.alternar(u, tiendaId);
    dinero.apuntar(u, "tienda", "Compra en tienda: Objeto de pantallas", -200);
    const otro = nuevoUsuario();
    const objMercado = nuevoObjeto("Offer mercado");
    dar(otro, objMercado);
    db.prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, 300, ?, ?)").run(
        otro,
        objMercado,
        Date.now(),
        Date.now() + 3600000,
    );

    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-de-prueba"));
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto-de-prueba"));
    const botones = [
        `tienda_confirmar_${tiendaId}`,
        "tienda_volver_1",
        "tienda_inv_1",
        "historial_ver_1",
        "mercado_ver_1",
        "mercado_mias",
        "mercado_deseos",
        "mercado_gestionar",
    ];
    for (const customId of botones) {
        const i = interaccion(u, customId);
        await comando.handleButton(null, i).catch(() => {});
        if (i.update.mock.calls.length === 0 && i.editReply.mock.calls.length === 0) await extras.handleButton(null, i);
        const conImagen =
            customId === "tienda_volver_1" ||
            customId === "tienda_inv_1" ||
            customId === "mercado_ver_1" ||
            customId === `tienda_confirmar_${tiendaId}`;
        expect({ id: customId, update: i.update.mock.calls.length, editReply: i.editReply.mock.calls.length }).toEqual({
            id: customId,
            update: conImagen ? 0 : 1,
            editReply: conImagen ? 1 : 0,
        });
        comprobarV2(conImagen ? i.editReply.mock.calls[0][0] : i.update.mock.calls[0][0], { edicion: true });
        expect(i.reply).not.toHaveBeenCalled();
    }

    const selFiltro = interaccion(u, "tienda_filtro_categoria_inventario", { values: ["__todas__"] });
    await comando.handleSelect(null, selFiltro);
    expect(selFiltro.deferUpdate).toHaveBeenCalledTimes(1);
    comprobarV2(selFiltro.editReply.mock.calls[0][0], { edicion: true });

    const selObjeto = interaccion(u, "mercado_gestion_sel", { values: [String(obj)] });
    await extras.handleSelect(null, selObjeto);
    comprobarV2(selObjeto.update.mock.calls[0][0], { edicion: true });

    const modalBuscar = interaccion(u, "tienda_modal_buscar_catalogo", {
        fields: { getTextInputValue: () => "objeto" },
        isFromMessage: () => true,
    });
    await comando.handleModal(null, modalBuscar);
    expect(modalBuscar.update).not.toHaveBeenCalled();
    expect(modalBuscar.deferUpdate).toHaveBeenCalledTimes(1);
    comprobarV2(modalBuscar.editReply.mock.calls[0][0], { edicion: true });

    const modalPrecio = interaccion(u, "mercado_modal_precio_0", { fields: { getTextInputValue: () => "10" } });
    await extras.handleModal(null, modalPrecio);
    expect(modalPrecio.reply).toHaveBeenCalledTimes(1);
    comprobarV2(modalPrecio.reply.mock.calls[0][0]);
    expect(modalPrecio.reply.mock.calls[0][0].flags & EPHEMERAL).toBe(EPHEMERAL);
});

test("la vuelta de 💵 Sacar del banco repinta la confirmación en V2 con el botón para sacar", async () => {
    const u = nuevoUsuario(100);
    db.prepare("UPDATE banco SET saldo = 1000 WHERE userId = ?").run(u);
    const obj = nuevoObjeto("Objeto caro para sacar", { descripcion: "cuesta más de lo que llevas" });
    const tiendaId = aLaVenta(obj, 500);
    const payload = await dineroVolver.repintar(`tienda_confirmar_${tiendaId}`, { user: { id: u }, guildId: G });
    comprobarV2(payload);
    expect(texto(payload)).toContain("## ¿Confirmar compra?");
    expect(ids(payload)).toContain(`dinero_sacar_tienda_confirmar_${tiendaId}`);
});

test("si Discord no deja editar un mensaje antiguo, la pantalla se abre en un mensaje privado V2", async () => {
    const u = nuevoUsuario();
    const obj = nuevoObjeto("Objeto de caída");
    const tiendaId = aLaVenta(obj, 100);
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto-de-prueba"));
    const rechaza = jest.fn(async () => {
        throw new Error("Discord: Components V2 no se puede editar en este mensaje");
    });

    const confirmar = interaccion(u, `tienda_confirmar_${tiendaId}`, { editReply: rechaza });
    await comando.handleButton(null, confirmar);
    expect(confirmar.update).not.toHaveBeenCalled();
    expect(confirmar.deferUpdate).toHaveBeenCalledTimes(1);
    expect(confirmar.editReply).toHaveBeenCalledTimes(1);
    expect(confirmar.followUp).toHaveBeenCalledTimes(1);
    const privado = confirmar.followUp.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain("## ¿Confirmar compra?");
    expect(ids(privado)).toContain(`tienda_comprar_${tiendaId}`);

    const rechazaMercado = jest.fn(async () => {
        throw new Error("Discord: Components V2 no se puede editar en este mensaje");
    });
    const verMercado = interaccion(u, "mercado_ver_1", { editReply: rechazaMercado });
    await extras.handleButton(null, verMercado);
    expect(verMercado.update).not.toHaveBeenCalled();
    expect(verMercado.deferUpdate).toHaveBeenCalledTimes(1);
    expect(verMercado.editReply).toHaveBeenCalledTimes(1);
    expect(verMercado.followUp).toHaveBeenCalledTimes(1);
    const privadoMercado = verMercado.followUp.mock.calls[0][0];
    comprobarV2(privadoMercado);
    expect(privadoMercado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privadoMercado)).toContain("### 🏷️ Mercado\n-# Sección abierta");
});

test("pulsar dos veces comprar no cobra ni entrega dos veces, y otra persona no puede pulsar", async () => {
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto-de-prueba"));
    const vendedor = nuevoUsuario();
    const u = nuevoUsuario(1000);
    const obj = nuevoObjeto("Objeto único de doble clic", { descripcion: "solo uno" });
    const tiendaId = aLaVenta(obj, 250, 1);
    const ajeno = interaccion(u, `tienda_comprar_${tiendaId}`, {
        message: { interaction: { user: { id: vendedor } } },
    });
    await comando.handleButton(null, ajeno);
    expect(ajeno.update).not.toHaveBeenCalled();
    expect(ajeno.reply).toHaveBeenCalledTimes(1);
    expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    expect(dinero.efectivo(u)).toBe(1000);
    expect(cantidadInventario(u, obj)).toBe(0);

    const i1 = interaccion(u, `tienda_comprar_${tiendaId}`);
    const i2 = interaccion(u, `tienda_comprar_${tiendaId}`);
    await Promise.all([comando.handleButton(null, i1), comando.handleButton(null, i2)]);
    expect(dinero.efectivo(u)).toBe(750);
    expect(cantidadInventario(u, obj)).toBe(1);
    expect(db.prepare("SELECT stock FROM tienda WHERE id = ?").get(tiendaId).stock).toBe(0);
    expect(i1.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i1.editReply).toHaveBeenCalledTimes(1);
    const textos = [texto(i1.editReply.mock.calls[0][0]), texto(i2.update.mock.calls[0][0])];
    expect(textos.filter((t) => t.includes("¡Compra realizada!"))).toHaveLength(1);
    expect(textos.some((t) => t.includes("Ya estás procesando"))).toBe(true);

    const i3 = interaccion(u, `tienda_comprar_${tiendaId}`);
    await comando.handleButton(null, i3);
    expect(dinero.efectivo(u)).toBe(750);
    expect(cantidadInventario(u, obj)).toBe(1);
    expect(i3.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i3.update).not.toHaveBeenCalled();
    expect(texto(i3.editReply.mock.calls[0][0])).toMatch(/agotado/);
    expect(tienda.itemTienda(tiendaId).stock).toBe(0);
});
