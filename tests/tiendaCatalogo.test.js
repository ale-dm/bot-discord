// Catálogo de /tienda por filas (#1317): cabecera dibujada con página y ofertas, un objeto por fila con precio,
// oferta, stock y su botón «🛒 Comprar» (Agotado desactivado), filtros, búsqueda, páginas y deseos; comprar desde la
// fila abre la confirmación del objeto correcto también con filtros y en otra página; doble clic, otra persona,
// objeto agotado o borrado entre pintar y pulsar, catálogo vacío o sin resultados, mensajes ya publicados, respuesta
// antes de dibujar, respaldo sin imagen y que no quede colgada la imagen anterior.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const tienda = require("../src/systems/tienda");
const comando = require("../src/commands/economia/tienda");
const dibujo = require("../src/paneles/tiendaDibujo");
const { buildTiendaPage } = require("../src/paneles/tienda");
const { metaDe, nombreDeImagen, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, ids, selects, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-catalogo-1317";
let n = 0;

guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);

const miembro = (id) => ({
    id,
    displayName: id,
    user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
    permissions: { has: () => false },
});
const guild = {
    id: G,
    name: "Bosque Encantado",
    members: { cache: new Map(), fetch: async (id) => miembro(id) },
    roles: { cache: new Map() },
    channels: { fetch: async () => null },
};

const usuario = (efectivo = 5000) => {
    const id = `cat-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const objeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza) VALUES (?, ?, ?, ?, ?)")
        .run(nombre, extra.descripcion ?? "Descripción de prueba", extra.tipo ?? "arma", extra.categoria ?? "armas", extra.rareza ?? "raro")
        .lastInsertRowid;
const aLaVenta = (objetoId, precio = 100, extra = {}) =>
    db
        .prepare("INSERT INTO tienda (objetoId, precio, stock, descuento, oferta_inicio, oferta_fin) VALUES (?, ?, ?, ?, ?, ?)")
        .run(objetoId, precio, extra.stock ?? null, extra.descuento ?? 0, extra.oferta_inicio ?? null, extra.oferta_fin ?? null)
        .lastInsertRowid;

const interaccion = (userId, customId, extra = {}) => ({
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
    fields: { getTextInputValue: () => "" },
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
});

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

const botonesCompra = (payload) => botones(payload).filter((b) => b.custom_id.startsWith("tienda_confirmar_"));
const nombreImagenCatalogo = (titulo, detalle) => nombreDeImagen("tienda-catalogo", { titulo, detalle, gremio: "", icono: "catalogo" });

beforeEach(() => {
    db.prepare("DELETE FROM tienda_deseos").run();
    db.prepare("DELETE FROM tienda").run();
    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-de-prueba"));
    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

beforeEach(sinAnimacionTienda);

test("el catálogo pinta cada objeto en su fila con precio, oferta, stock y su botón (Agotado desactivado)", () => {
    const ahora = Date.now();
    const espada = objeto("Espada del Alba", { descripcion: "Acero forjado en el bosque.", tipo: "arma", rareza: "raro" });
    const pocion = objeto("Poción roja", { descripcion: "Cura heridas leves.", tipo: "consumible", rareza: "común" });
    const escudo = objeto("Escudo del robledal", { descripcion: "Robusto y pesado.", tipo: "armadura", rareza: "épico" });
    const corona = objeto("Corona de musgo", { descripcion: "Objeto único.", tipo: "rol", rareza: "legendario" });
    const idEspada = aLaVenta(espada, 1500, {
        stock: 4,
        descuento: 20,
        oferta_inicio: ahora - 60000,
        oferta_fin: ahora + 3600000,
    });
    aLaVenta(pocion, 20, { stock: 2 });
    aLaVenta(escudo, 800);
    const idCorona = aLaVenta(corona, 3000, { stock: 0 });
    const items = tienda.itemsTienda();

    const payload = comprobarV2(buildTiendaPage(items, 1, true, {}), "catálogo lleno");
    const meta = metaDe(payload);
    expect(meta).toMatchObject({
        tipo: "imagen",
        prefijo: "tienda-catalogo",
        datos: { titulo: "PÁGINA 1 DE 1", detalle: "4 objetos · 1 en oferta", gremio: "", icono: "catalogo" },
    });
    const t = texto(payload);
    expect(t).toContain("### 🛒 Catálogo\n-# Sección abierta");
    expect(t).toContain(`### ⚔️ [#${idEspada}] Espada del Alba — ~~1500~~ 1200 🪙 (🏷️ -20 %)`);
    expect(t).toContain("Acero forjado en el bosque. · Arma · Raro");
    expect(t).toContain("Stock 4");
    expect(t).toContain("⏳ Oferta hasta <t:");
    expect(t).toContain("### 🎟️");
    expect(t).toContain("Cura heridas leves. · Consumible · Común");
    expect(t).toContain("Stock 2 · ⚠️ Últimas unidades");
    expect(t).toContain("### 🛡️");
    expect(t).toContain("Robusto y pesado. · Armadura · Épico");
    expect(t).toContain("### 🎭");
    expect(t).toContain("Objeto único. · Rol · Legendario");
    expect(t).toContain("❌ Agotado");
    expect(t).toContain("🎭 Asigna rol automáticamente al comprar");

    const compras = botonesCompra(payload);
    expect(compras.map((b) => b.custom_id)).toEqual([
        `tienda_confirmar_${idEspada}`,
        `tienda_confirmar_${items[1].tiendaId}`,
        `tienda_confirmar_${items[2].tiendaId}`,
        `tienda_confirmar_${idCorona}`,
    ]);
    expect(compras.map((b) => b.label)).toEqual(["🛒 Comprar", "🛒 Comprar", "🛒 Comprar", "Agotado"]);
    expect(compras.map((b) => b.style)).toEqual([1, 1, 1, 4]);
    expect(compras.map((b) => Boolean(b.disabled))).toEqual([false, false, false, true]);
    expect(selects(payload).map((s) => s.custom_id)).toEqual(["tienda_filtro_categoria_catalogo", "tienda_filtro_rareza_catalogo"]);
    expect(ids(payload)).toEqual(
        expect.arrayContaining(["tienda_portada", "tienda_buscar_catalogo", "mercado_deseos", "tienda_page_0", "tienda_page_2"]),
    );
    const filaNav = botones(payload).filter((b) => ["tienda_page_0", "tienda_page_2", "tienda_buscar_catalogo"].includes(b.custom_id));
    expect(filaNav.find((b) => b.custom_id === "tienda_page_0").disabled).toBe(true);
    expect(filaNav.find((b) => b.custom_id === "tienda_page_2").disabled).toBe(true);
    // Sin el es_admin, no sale el número de tienda del admin.
    expect(texto(buildTiendaPage(items, 1, false, {}))).not.toContain(`[#${idEspada}]`);
});

test("comprar desde la fila abre la confirmación del objeto correcto con filtros y en otra página", async () => {
    const u = usuario(5000);
    const ids5 = [];
    for (let i = 1; i <= 5; i++) ids5.push(aLaVenta(objeto(`Arma ${i}`, { rareza: "raro", categoria: "armas" }), 100 + i));
    const otraCategoria = aLaVenta(objeto("Poción", { rareza: "común", categoria: "pociones" }), 10);

    // Filtrar por la rareza raro: deja 5 objetos (2 páginas).
    const sel = interaccion(u, "tienda_filtro_rareza_catalogo", { values: ["raro"] });
    await comando.handleSelect(null, sel);
    const filtrado = comprobarV2(sel.editReply.mock.calls[0][0], "filtrado");
    expect(filtrado.files[0].name).toBe(nombreImagenCatalogo("PÁGINA 1 DE 2", "5 objetos"));
    expect(botonesCompra(filtrado)).toHaveLength(4);
    expect(botonesCompra(filtrado).map((b) => b.custom_id)).not.toContain(`tienda_confirmar_${otraCategoria}`);

    // Ir a la página 2 con los filtros puestos: sale el quinto objeto.
    const pag2 = interaccion(u, "tienda_page_2");
    await comando.handleButton(null, pag2);
    const pagina2 = comprobarV2(pag2.editReply.mock.calls[0][0], "página 2 filtrada");
    expect(pagina2.files[0].name).toBe(nombreImagenCatalogo("PÁGINA 2 DE 2", "5 objetos"));
    const comprasPag2 = botonesCompra(pagina2);
    expect(comprasPag2.map((b) => b.custom_id)).toEqual([`tienda_confirmar_${ids5[4]}`]);
    expect(texto(pagina2)).toContain("Arma 5");
    expect(texto(pagina2)).not.toContain("Arma 1");

    // Pulsar Comprar de la fila abre la confirmación de ese objeto (no de otro).
    const comprar = interaccion(u, comprasPag2[0].custom_id);
    await comando.handleButton(null, comprar);
    expect(comprar.followUp).not.toHaveBeenCalled();
    const confirmacion = comprobarV2(comprar.editReply.mock.calls[0][0], "confirmación desde la fila");
    expect(comprar.deferUpdate).toHaveBeenCalledTimes(1);
    expect(comprar.update).not.toHaveBeenCalled();
    expect(confirmacion.content).toBeNull();
    expect(confirmacion.embeds).toEqual([]);
    expect(texto(confirmacion)).toContain("## ¿Confirmar compra?");
    expect(texto(confirmacion)).toContain("**Arma 5**");
    expect(texto(confirmacion)).not.toContain("Arma 1");
    expect(ids(confirmacion)).toContain(`tienda_comprar_${ids5[4]}`);
    expect(confirmacion.files[0].name).toMatch(/^tienda-objeto-/);

    // Cancelar vuelve al catálogo con el filtro puesto (página 1).
    const cancelar = interaccion(u, "tienda_cancelar");
    await comando.handleButton(null, cancelar);
    const vuelta = comprobarV2(cancelar.editReply.mock.calls[0][0], "vuelta filtrada");
    expect(vuelta.files[0].name).toBe(nombreImagenCatalogo("PÁGINA 1 DE 2", "5 objetos"));
    expect(botonesCompra(vuelta).map((b) => b.custom_id)).not.toContain(`tienda_confirmar_${otraCategoria}`);
});

test("pulsar dos veces seguidas Comprar en la fila solo abre la confirmación las dos veces, sin cobrar", async () => {
    const u = usuario(1000);
    const id = aLaVenta(objeto("Espada"), 200, { stock: 1 });
    const i1 = interaccion(u, `tienda_confirmar_${id}`);
    const i2 = interaccion(u, `tienda_confirmar_${id}`);
    await Promise.all([comando.handleButton(null, i1), comando.handleButton(null, i2)]);
    for (const i of [i1, i2]) {
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        expect(texto(i.editReply.mock.calls[0][0])).toContain("## ¿Confirmar compra?");
        expect(ids(i.editReply.mock.calls[0][0])).toContain(`tienda_comprar_${id}`);
    }
    expect(dinero.efectivo(u)).toBe(1000);
    expect(db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ?").get(u).n).toBe(0);
    expect(tienda.itemTienda(id).stock).toBe(1);
});

test("otra persona no puede pulsar los botones del catálogo ni provoca el dibujo", async () => {
    const duena = usuario();
    const otra = usuario();
    const objetoId = objeto("Espada");
    const id = aLaVenta(objetoId, 100);
    for (let i = 0; i < 4; i++) aLaVenta(objeto(`Relleno ${i}`), 50);
    dibujo.renderizarCabecera.mockClear();
    const casos = [
        [`tienda_confirmar_${id}`, (i) => comando.handleButton(null, i)],
        ["tienda_page_2", (i) => comando.handleButton(null, i)],
        ["tienda_volver_1", (i) => comando.handleButton(null, i)],
        ["tienda_filtro_categoria_catalogo", (i) => comando.handleSelect(null, i)],
        ["tienda_modal_buscar_catalogo", (i) => comando.handleModal(null, i)],
    ];
    for (const [customId, lanzar] of casos) {
        const i = interaccion(otra, customId, {
            message: { id: `ajeno-${++n}`, interaction: { user: { id: duena } }, attachments: [], components: [] },
            values: ["armas"],
            fields: { getTextInputValue: () => "espada" },
            isFromMessage: () => true,
        });
        await lanzar(i);
        expect({ customId, update: i.update.mock.calls.length, defer: i.deferUpdate.mock.calls.length }).toEqual({
            customId,
            update: 0,
            defer: 0,
        });
        expect(i.editReply).not.toHaveBeenCalled();
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    }
    expect(dibujo.renderizarCabecera).not.toHaveBeenCalled();
});

test("si el objeto se agota o se borra entre pintar y pulsar, avisa sin abrir la compra ni cobrar", async () => {
    const u = usuario(1000);
    const idAgota = aLaVenta(objeto("Espada"), 100, { stock: 1 });
    const idBorra = aLaVenta(objeto("Escudo"), 100, { stock: 1 });
    const payload = buildTiendaPage(tienda.itemsTienda(), 1, false, {});
    expect(botonesCompra(payload).map((b) => b.custom_id)).toEqual([`tienda_confirmar_${idAgota}`, `tienda_confirmar_${idBorra}`]);

    db.prepare("UPDATE tienda SET stock = 0 WHERE id = ?").run(idAgota);
    const agotado = interaccion(u, `tienda_confirmar_${idAgota}`);
    await comando.handleButton(null, agotado);
    const respuestaAgotado = comprobarV2(agotado.update.mock.calls[0][0], "agotado al pulsar");
    expect(respuestaAgotado.content).toBeNull();
    expect(respuestaAgotado.embeds).toEqual([]);
    expect(texto(respuestaAgotado)).toContain("❌ Este objeto está agotado.");
    expect(texto(respuestaAgotado)).not.toContain("¿Confirmar compra?");

    db.prepare("DELETE FROM tienda WHERE id = ?").run(idBorra);
    const borrado = interaccion(u, `tienda_confirmar_${idBorra}`);
    await comando.handleButton(null, borrado);
    const respuestaBorrado = comprobarV2(borrado.update.mock.calls[0][0], "borrado al pulsar");
    expect(respuestaBorrado.content).toBeNull();
    expect(respuestaBorrado.embeds).toEqual([]);
    expect(texto(respuestaBorrado)).toContain("❌ Objeto no encontrado.");
    expect(dinero.efectivo(u)).toBe(1000);
    expect(db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ?").get(u).n).toBe(0);
});

test("catálogo vacío o filtrado sin resultados: lo dice, deja filtros y navegación y no tiene botones de compra", () => {
    const vacio = comprobarV2(buildTiendaPage([], 1, false, {}), "catálogo vacío");
    expect(metaDe(vacio).datos).toMatchObject({ titulo: "PÁGINA 1 DE 1", detalle: "0 objetos" });
    expect(texto(vacio)).toContain("La tienda está vacía de momento.");
    expect(botonesCompra(vacio)).toEqual([]);
    expect(selects(vacio)).toHaveLength(2);
    expect(ids(vacio)).toEqual(expect.arrayContaining(["tienda_portada", "tienda_buscar_catalogo", "mercado_deseos"]));

    const sinResultados = comprobarV2(buildTiendaPage([], 1, false, { categoria: "armas", busqueda: "dragón" }), "sin resultados");
    expect(texto(sinResultados)).toContain("No hay objetos con estos filtros. Cambia el filtro o quítalo.");
    expect(botonesCompra(sinResultados)).toEqual([]);
    expect(ids(sinResultados)).toEqual(
        expect.arrayContaining(["tienda_nobuscar_catalogo", "tienda_filtro_categoria_catalogo", "tienda_filtro_rareza_catalogo"]),
    );
});

test("los botones del catálogo ya publicados convierten el mensaje y abren la confirmación correcta", async () => {
    const u = usuario();
    const id = aLaVenta(objeto("Objeto antiguo"), 100);
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "panel antiguo",
        embeds: [{ data: { title: "Catálogo antiguo", description: "en embed" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-viejo", filename: "antiguo.png" }],
    };
    const confirmar = interaccion(u, `tienda_confirmar_${id}`, { message: viejo });
    await comando.handleButton(null, confirmar);
    expect(confirmar.deferUpdate).toHaveBeenCalledTimes(1);
    expect(confirmar.update).not.toHaveBeenCalled();
    const confirmacion = comprobarV2(confirmar.editReply.mock.calls[0][0], "confirmar desde mensaje viejo");
    expect(confirmacion.content).toBeNull();
    expect(confirmacion.embeds).toEqual([]);
    expect(texto(confirmacion)).toContain("## ¿Confirmar compra?");
    expect(texto(confirmacion)).toContain("Objeto antiguo");
    expect(confirmacion.files[0].name).toMatch(/^tienda-objeto-/);

    const ver = interaccion(u, "tienda_volver_1", { message: viejo });
    await comando.handleButton(null, ver);
    expect(ver.update).not.toHaveBeenCalled();
    expect(ver.deferUpdate).toHaveBeenCalledTimes(1);
    const catalogo = comprobarV2(ver.editReply.mock.calls[0][0], "catálogo desde mensaje viejo");
    expect(catalogo.content).toBeNull();
    expect(catalogo.embeds).toEqual([]);
    expect(catalogo.attachments).toEqual([]);
    expect(texto(catalogo)).toContain("### 🛒 Catálogo\n-# Sección abierta");
    expect(catalogo.files).toHaveLength(1);
    expect(catalogo.files[0].name).toMatch(/^tienda-catalogo-/);
});

test("se responde a Discord antes de dibujar el catálogo, si falla sale sin imagen y la de la portada no queda colgada", async () => {
    const u = usuario();
    aLaVenta(objeto("Espada del Alba"), 100, { stock: 2 });
    let fallar = false;
    const orden = [];
    dibujo.renderizarCabecera.mockImplementation(async () => {
        orden.push("dibujo");
        if (fallar) throw new Error("resvg roto");
        return Buffer.from("png-de-prueba");
    });
    const mensajePortada = {
        id: `msg-portada-${++n}`,
        flags: FLAG_V2,
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-portada", filename: "tienda-portada-anterior.png" }],
    };
    for (const [nombre, debeFallar] of [
        ["con imagen", false],
        ["sin imagen", true],
    ]) {
        orden.length = 0;
        fallar = debeFallar;
        limpiarCachesImagen();
        dibujo.renderizarCabecera.mockClear();
        const i = interaccion(u, "tienda_volver_1", { message: { ...mensajePortada } });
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
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        const json = JSON.stringify(payload.components.map((c) => c.toJSON()));
        expect(json).not.toContain("tienda-portada-anterior.png");
        if (debeFallar) {
            expect(payload.files).toBeUndefined();
            expect(json).not.toContain('"type":12');
            expect(texto(payload)).toContain("## Página 1 de 1");
            expect(texto(payload)).toContain("Espada del Alba");
        } else {
            expect(payload.files).toHaveLength(1);
            expect(payload.files[0].name).toMatch(/^tienda-catalogo-/);
            expect(json).toContain(`attachment://${payload.files[0].name}`);
            expect(texto(payload)).not.toContain("## Página 1 de 1");
            expect(texto(payload)).toContain("Espada del Alba");
        }
    }
});

test("el catálogo reutiliza su propia imagen si no cambia y no la duplica", async () => {
    const u = usuario();
    aLaVenta(objeto("Espada del Alba"), 100);
    const meta = metaDe(buildTiendaPage(tienda.itemsTienda(), 1, false, {}));
    const nombre = nombreDeImagen(meta.prefijo, meta.datos);
    const i = interaccion(u, "tienda_volver_1", {
        message: {
            id: `msg-reuso-${++n}`,
            flags: FLAG_V2,
            interaction: { user: { id: u } },
            components: [],
            attachments: [{ id: "adj-cat", filename: nombre }],
        },
    });
    await comando.handleButton(null, i);
    expect(dibujo.renderizarCabecera).not.toHaveBeenCalled();
    const payload = comprobarV2(i.editReply.mock.calls[0][0], "reuso");
    expect(payload.files).toBeUndefined();
    expect(payload.attachments).toEqual([{ id: "adj-cat", filename: nombre }]);
    expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).toContain(`attachment://${nombre}`);
});
