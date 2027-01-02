// Portada de /tienda por secciones (#1316): resúmenes, una fila por sección con «Abrir ▸», «🎟️ Canjear código»,
// «◀ Secciones» dentro de cada sección, botones antiguos de las pestañas, otra persona, doble clic, dibujo antes de
// responder y respaldo sin imagen si falla el dibujo.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const deseos = require("../src/systems/tiendaDeseos");
const comando = require("../src/commands/economia/tienda");
const extras = require("../src/perfil/tiendaExtras");
const dibujo = require("../src/paneles/tiendaDibujo");
const { buildPortada, resumenesDe } = require("../src/paneles/tiendaPortada");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-portada";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

db.prepare("DELETE FROM tienda").run();
guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);

const miembro = (id) => ({
    id,
    displayName: id,
    user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});
const guild = {
    id: G,
    name: "Bosque Encantado",
    members: { cache: new Map([["ana", miembro("ana")]]), fetch: async (id) => miembro(id) },
    roles: { cache: new Map() },
    channels: { fetch: async () => null },
};
const usuario = (efectivo = 5000) => {
    const id = `tp-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const objeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza) VALUES (?, ?, ?, ?, ?)")
        .run(nombre, extra.descripcion ?? "desc", extra.tipo ?? "coleccionable", extra.categoria ?? null, extra.rareza ?? null)
        .lastInsertRowid;
const aLaVenta = (objetoId, precio = 100, extra = {}) =>
    db
        .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento) VALUES (?, ?, ?, ?)")
        .run(objetoId, precio, extra.stock ?? null, extra.descuento ?? 0).lastInsertRowid;

function interaccion(userId, customId = "tienda", extra = {}) {
    return {
        guildId: G,
        guild,
        customId,
        user: { id: userId, username: userId, tag: userId, displayName: userId },
        member: miembro(userId),
        message: {
            id: `msg-${++n}`,
            flags: FLAG_V2,
            interaction: { user: { id: userId } },
            components: [],
            attachments: [],
        },
        values: [],
        fields: { getTextInputValue: () => "CODIGO" },
        isButton: () => true,
        isFromMessage: () => true,
        reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: `resp-${++n}` } })),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: `resp-${++n}` })),
        followUp: jest.fn(async () => ({ id: `resp-${++n}` })),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

const comprobarV2 = (payload, nombre) => {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    expect({ nombre, suma: cuenta.caracteres + cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, suma: true });
    return payload;
};

beforeEach(() => {
    limpiarCachesImagen();
});

afterEach(() => {
    jest.restoreAllMocks();
});

beforeEach(sinAnimacionTienda);

test("la portada vacía lo dice sin dejar secciones sin resumen", () => {
    const u = usuario();
    const r = resumenesDe(u);
    expect(r).toEqual({
        catalogo: "Vacía de momento.",
        inventario: "No tienes objetos todavía.",
        mercado: "No hay nada a la venta.",
        compras: "No tienes compras todavía.",
        deseos: "No sigues ningún objeto.",
    });
    const payload = comprobarV2(buildPortada(u, { sinDibujo: true }), "portada vacía");
    expect(texto(payload)).toContain("No tienes objetos todavía.");
    expect(texto(payload)).toContain("No tienes compras todavía.");
    expect(texto(payload)).toContain("No sigues ningún objeto.");
    expect(ids(payload)).toHaveLength(6);
});

test("la portada enseña las cinco secciones con su resumen y los botones Abrir y Canjear código", () => {
    const u = usuario();
    const obj = objeto("Espada del Alba");
    aLaVenta(obj, 150, { descuento: 20 });
    const objAgotado = objeto("Corona de musgo");
    aLaVenta(objAgotado, 300, { stock: 0 });
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(u, obj);
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(u, obj);
    const consumible = objeto("Poción roja", { tipo: "consumible" });
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(u, consumible);
    const tiendaDeseo = aLaVenta(obj, 150, { stock: null });
    deseos.alternar(u, tiendaDeseo);
    dinero.apuntar(u, "tienda", "Compra en tienda: Espada del Alba", -3450);
    const otro = usuario();
    const objMercado = objeto("Mapa del bosque");
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(otro, objMercado);
    db.prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, 100, ?, ?)").run(
        otro,
        objMercado,
        Date.now(),
        Date.now() + 3600000,
    );
    const objMio = objeto("Amuleto");
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(u, objMio);
    db.prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, 200, ?, ?)").run(
        u,
        objMio,
        Date.now(),
        Date.now() + 3600000,
    );

    const payload = comprobarV2(buildPortada(u, { guildName: "Bosque Encantado" }), "portada");
    const t = texto(payload);
    expect(t).toContain("## 🛒 Tienda del Servidor");
    expect(t).toContain("Compra, vende y gestiona tus objetos");
    expect(t).toContain("-# Bosque Encantado");
    expect(t).toContain("### 🗂️ Secciones\n-# Elige qué parte de la tienda quieres ver.");
    expect(t).toContain("### 🛒 Catálogo");
    expect(t).toContain("3 objetos");
    expect(t).toContain("1 en oferta");
    expect(t).toContain("1 agotado");
    expect(t).toContain("### 🎒 Inventario");
    expect(t).toContain("4 objetos · 1 se puede usar");
    expect(t).toContain("### 🏷️ Mercado");
    expect(t).toContain("1 oferta de otros jugadores · 1 tuya");
    expect(t).toContain("### 🧾 Mis compras");
    expect(t).toContain("1 compra · 3450 🪙 gastado");
    expect(t).toContain("### ⭐ Mis deseos");
    expect(t).toContain("Sigues 1 objeto · te aviso por DM");
    expect(ids(payload)).toEqual([
        "tienda_volver_1",
        "tienda_inv_1_tab",
        "mercado_ver_1",
        "historial_ver_1",
        "mercado_deseos",
        "mercado_canjear",
    ]);
    expect(botones(payload).map((b) => b.label)).toEqual(["Abrir ▸", "Abrir ▸", "Abrir ▸", "Abrir ▸", "Abrir ▸", "🎟️ Canjear código"]);
});

test("cada sección se abre con «◀ Secciones» y vuelve a la portada, sin filas de pestañas", async () => {
    const u = usuario();
    const obj = objeto("Espada de prueba");
    const tiendaId = aLaVenta(obj, 100);
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(u, obj);
    deseos.alternar(u, tiendaId);
    dinero.apuntar(u, "tienda", "Compra en tienda: Espada de prueba", -100);
    const sections = [
        ["tienda_volver_1", comando, "### 🛒 Catálogo\n-# Sección abierta"],
        ["tienda_inv_1_tab", comando, "### 🎒 Inventario\n-# Sección abierta"],
        ["historial_ver_1", comando, "### 🧾 Mis compras\n-# Sección abierta"],
        ["mercado_ver_1", extras, "### 🏷️ Mercado\n-# Sección abierta"],
        ["mercado_deseos", extras, "### ⭐ Mis deseos\n-# Sección abierta"],
    ];
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-de-prueba"));
    for (const [id, handler, cabecera] of sections) {
        const i = interaccion(u, id);
        await handler.handleButton(null, i);
        const deferida = id === "tienda_volver_1" || id === "tienda_inv_1_tab" || id === "mercado_ver_1";
        expect({ id, deferUpdate: i.deferUpdate.mock.calls.length, editReply: i.editReply.mock.calls.length }).toEqual({
            id,
            deferUpdate: deferida ? 1 : 0,
            editReply: deferida ? 1 : 0,
        });
        expect({ id, update: i.update.mock.calls.length }).toEqual({ id, update: deferida ? 0 : 1 });
        const payload = comprobarV2(deferida ? i.editReply.mock.calls[0][0] : i.update.mock.calls[0][0], `sección ${id}`);
        expect({ id, cabecera: texto(payload).includes(cabecera) }).toEqual({ id, cabecera: true });
        expect(ids(payload)).toContain("tienda_portada");
        const filas = require("./helpers/v2").filas(payload);
        expect(filas.some((f) => f.components.some((c) => c.custom_id === "tienda_inv_1_tab"))).toBe(false);
    }
    // Canjear código sigue abriendo su formulario.
    const canjear = interaccion(u, "mercado_canjear");
    await extras.handleButton(null, canjear);
    expect(canjear.showModal.mock.calls[0][0].data.custom_id).toBe("mercado_modal_canjear");
});

test("los botones de las pestañas ya publicados siguen funcionando y convierten el mensaje", async () => {
    const u = usuario();
    const obj = objeto("Objeto antiguo");
    const tiendaId = aLaVenta(obj, 100);
    deseos.alternar(u, tiendaId);
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(u, obj);
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "",
        embeds: [{ data: { title: "Panel antiguo", description: "en embed" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [],
    };
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-de-prueba"));
    for (const [id, handler] of [
        ["tienda_volver_1", comando],
        ["tienda_inv_1_tab", comando],
        ["historial_ver_1", comando],
        ["mercado_ver_1", extras],
        ["mercado_deseos", extras],
    ]) {
        const i = interaccion(u, id, { message: viejo });
        await handler.handleButton(null, i);
        const deferida = id === "tienda_volver_1" || id === "tienda_inv_1_tab" || id === "mercado_ver_1";
        expect({ id, update: i.update.mock.calls.length, editReply: i.editReply.mock.calls.length }).toEqual({
            id,
            update: deferida ? 0 : 1,
            editReply: deferida ? 1 : 0,
        });
        const payload = comprobarV2(deferida ? i.editReply.mock.calls[0][0] : i.update.mock.calls[0][0], `antiguo ${id}`);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(texto(payload)).toContain("-# Sección abierta");
        expect(ids(payload)).toContain("tienda_portada");
    }
});

test("otra persona no puede pulsar los botones de la portada ni los de las secciones", async () => {
    const duena = usuario();
    const otra = usuario();
    for (const [id, handler] of [
        ["tienda_portada", comando],
        ["tienda_volver_1", comando],
        ["mercado_ver_1", extras],
        ["mercado_deseos", extras],
        ["mercado_canjear", extras],
    ]) {
        const i = interaccion(otra, id, { message: { id: "m-ajeno", interaction: { user: { id: duena } } } });
        await handler.handleButton(null, i);
        expect({ id, update: i.update.mock.calls.length, edit: i.editReply.mock.calls.length }).toEqual({
            id,
            update: 0,
            edit: 0,
        });
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    }
});

test("se responde a Discord antes de dibujar la portada y, si el dibujo falla, sale sin imagen", async () => {
    const u = usuario();
    const objeto1 = objeto("Objeto con dibujo");
    aLaVenta(objeto1, 100);
    let fallar = false;
    const orden = [];
    const pintar = jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        if (fallar) throw new Error("resvg roto");
        return Buffer.from("png-de-prueba");
    });
    for (const [nombre, debeFallar] of [
        ["con imagen", false],
        ["sin imagen", true],
    ]) {
        limpiarCachesImagen();
        orden.length = 0;
        pintar.mockClear();
        fallar = debeFallar;
        const i = interaccion(u, "tienda");
        i.deferReply.mockImplementation(async () => {
            orden.push("deferReply");
            return { interaction: { responseMessageId: "resp" } };
        });
        i.editReply.mockImplementation(async () => {
            orden.push("editReply");
            return { id: "resp" };
        });
        await comando.run(null, i);
        expect({ nombre, orden: orden.slice(0, 3) }).toEqual({ nombre, orden: ["deferReply", "dibujo", "editReply"] });
        expect(i.reply).not.toHaveBeenCalled();
        expect(pintar).toHaveBeenCalledTimes(1);
        const payload = comprobarV2(i.editReply.mock.calls[0][0], nombre);
        expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
        if (fallar) {
            expect(payload.files).toBeUndefined();
            expect(texto(payload)).toContain("## 🛒 Tienda del Servidor");
        } else {
            expect(payload.files).toHaveLength(1);
            expect(texto(payload)).not.toContain("## 🛒 Tienda del Servidor");
            expect(JSON.stringify(payload.components[0].toJSON())).toContain('"type":12');
        }
    }
});

test("◀ Secciones también responde antes de dibujar, y dos pulsaciones seguidas no fallan", async () => {
    const u = usuario();
    const orden = [];
    jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        return Buffer.from("png-de-prueba");
    });
    const msg = interaccion(u, "tienda_portada").message;
    for (let vez = 0; vez < 2; vez++) {
        const i = interaccion(u, "tienda_portada", { message: msg });
        i.deferUpdate.mockImplementation(async () => {
            orden.push("deferUpdate");
        });
        i.editReply.mockImplementation(async () => {
            orden.push("editReply");
            return { id: "resp" };
        });
        orden.length = 0;
        await comando.handleButton(null, i);
        expect(i.update).not.toHaveBeenCalled();
        const payload = comprobarV2(i.editReply.mock.calls[0][0], `vuelta ${vez}`);
        expect(payload.files).toHaveLength(1);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(texto(payload)).toContain("### 🗂️ Secciones");
        if (vez === 0) expect(orden).toEqual(["deferUpdate", "dibujo", "editReply"]);
    }
});

test("el botón ◀ Secciones de un mensaje V2 que Discord no deja editar se abre en privado", async () => {
    const u = usuario();
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png"));
    const i = interaccion(u, "tienda_portada");
    i.editReply.mockRejectedValue(new Error("Discord: no se puede editar"));
    await comando.handleButton(null, i);
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i.editReply).toHaveBeenCalledTimes(1);
    expect(i.followUp).toHaveBeenCalledTimes(1);
    const privado = comprobarV2(i.followUp.mock.calls[0][0], "caída privada");
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain("### 🗂️ Secciones");
});
