// Mis compras y Mis deseos de /tienda por filas (#1321): cada compra y cada deseo en su fila, paginación, botón
// de quitar idempotente (pulsar dos veces no vuelve a añadir el deseo), mensajes publicados que pasan a V2,
// otra persona, y el DM de deseos en Components V2 con sus límites.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const deseos = require("../src/systems/tiendaDeseos");
const catalogoExtras = require("../src/adminPanel/catalogoExtras");
const comando = require("../src/commands/economia/tienda");
const extras = require("../src/perfil/tiendaExtras");
const panelExtras = require("../src/paneles/tiendaExtras");
const { mensajeDeseo } = require("../src/discord/mensajes/tiendaDeseos");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, selects, ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-compras-deseos-1321";
let n = 0;

guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);

const usuario = (efectivo = 1000) => {
    const id = `cd-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const objeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza) VALUES (?, ?, ?, ?, ?)")
        .run(nombre, extra.descripcion ?? "desc", extra.tipo ?? "coleccionable", null, null).lastInsertRowid;
const aLaVenta = (objetoId, extra = {}) =>
    db.prepare("INSERT INTO tienda (objetoId, precio, stock) VALUES (?, ?, ?)").run(objetoId, extra.precio ?? 100, extra.stock ?? null)
        .lastInsertRowid;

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
    guild: { id: G, channels: { fetch: async () => null }, members: { fetch: async () => null } },
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    member: { permissions: { has: () => false }, roles: { cache: new Map() } },
    message: mensajeV2(userId),
    values: [],
    isButton: () => true,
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

beforeEach(sinAnimacionTienda);
afterEach(() => {
    jest.restoreAllMocks();
});

test("Mis compras pone cada compra en su fila, pagina y conserva lo gastado en la página", async () => {
    const u = usuario();
    for (let i = 0; i < 6; i++) {
        dinero.apuntar(u, "tienda", `Compra en tienda: Cosa ${i}`, -(100 + i));
    }
    const p1 = interaccion(u, "historial_ver_1");
    await comando.handleButton(null, p1);
    const payload1 = comprobarV2(p1.update.mock.calls[0][0], "mis compras p1");
    expect(texto(payload1)).toContain("### 🧾 Mis compras\n-# Sección abierta");
    expect(texto(payload1)).toContain("### 🧾 Compra en tienda: Cosa 5");
    expect(texto(payload1)).toContain("Gastado: 105 monedas");
    expect(texto(payload1)).toContain("## Página 1 de 2");
    expect(texto(payload1)).toContain("Total mostrado: ");
    expect(texto(payload1).match(/Página 1 de 2/g)).toHaveLength(1);
    expect(ids(payload1)).toEqual(expect.arrayContaining(["tienda_portada", "historial_prev_1", "historial_next_1"]));
    expect(
        botones(payload1)
            .filter((b) => b.custom_id.startsWith("historial_"))
            .map((b) => b.custom_id),
    ).toHaveLength(2);
    expect(botones(payload1).find((b) => b.custom_id === "historial_prev_1").disabled).toBe(true);

    const p2 = interaccion(u, "historial_next_1");
    await comando.handleButton(null, p2);
    const payload2 = comprobarV2(p2.update.mock.calls[0][0], "mis compras p2");
    expect(texto(payload2)).toContain("Página 2 de 2");
    expect(texto(payload2)).toContain("Compra en tienda: Cosa 0");
    expect(texto(payload2)).toContain("Gastado: 100 monedas");
    expect(botones(payload2).find((b) => b.custom_id === "historial_next_2").disabled).toBe(true);
});

test("Mis compras vacía lo dice con su cabecera y vuelve a secciones", async () => {
    const u = usuario();
    const p = interaccion(u, "historial_ver_1");
    await comando.handleButton(null, p);
    const payload = comprobarV2(p.update.mock.calls[0][0], "mis compras vacía");
    expect(texto(payload)).toContain("### 🧾 Mis compras\n-# Sección abierta");
    expect(texto(payload)).toContain("No tienes compras en la tienda todavía.");
    expect(ids(payload)).toContain("tienda_portada");
});

test("Mis compras y su botón de un mensaje antiguo en embed pasan a V2", async () => {
    const u = usuario();
    dinero.apuntar(u, "tienda", "Compra en tienda: Antigua", -50);
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "",
        embeds: [{ data: { description: "historial antiguo" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-viejo", filename: "viejo.png" }],
    };
    const p = interaccion(u, "historial_next_1", { message: viejo });
    await comando.handleButton(null, p);
    const payload = comprobarV2(p.update.mock.calls[0][0], "historial antiguo");
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(texto(payload)).toContain("Compra en tienda: Antigua");
    expect(ids(payload)).toContain("tienda_portada");
});

test("Mis deseos pone cada deseo en su fila con su botón de quitar y pagina si no caben", () => {
    const u = usuario();
    const vacio = comprobarV2(panelExtras.buildDeseos(u, 1), "deseos vacía", { edicion: false });
    expect(selects(vacio)).toEqual([]);
    expect(texto(vacio)).toContain("### ⭐ Mis deseos\n-# Sección abierta");
    expect(texto(vacio)).toContain("No sigues ningún objeto.");

    const tiendaIds = [];
    for (let i = 0; i < 6; i++) {
        const id = aLaVenta(objeto(`Deseo ${i}`, { tipo: i === 0 ? "arma" : "coleccionable" }), {
            precio: 100 + i,
            stock: i === 0 ? 0 : 5,
        });
        tiendaIds.push(id);
        deseos.alternar(u, id);
    }
    const p1 = comprobarV2(panelExtras.buildDeseos(u, 1), "deseos p1", { edicion: false });
    const p2 = comprobarV2(panelExtras.buildDeseos(u, 2), "deseos p2", { edicion: false });
    expect(selects(p1)).toEqual([]);
    expect(selects(p2)).toEqual([]);
    expect(texto(p1)).toContain("Sigues 6 de 25 · página 1 de 2");
    expect(texto(p1)).toContain("### ⚔️ Deseo 0 — 100 🪙");
    expect(texto(p1)).toContain("❌ agotado");
    expect(texto(p2)).toContain("Deseo 5");
    const botones1 = botones(p1)
        .filter((b) => b.custom_id.startsWith("mercado_deseo_quitar_"))
        .map((b) => b.custom_id);
    const botones2 = botones(p2)
        .filter((b) => b.custom_id.startsWith("mercado_deseo_quitar_"))
        .map((b) => b.custom_id);
    expect(botones1).toHaveLength(5);
    expect(botones2).toHaveLength(1);
    expect(botones1.every((id) => id.endsWith("_1"))).toBe(true);
    expect(botones2[0]).toMatch(/_2$/);
    expect(botones(p1).find((b) => b.custom_id === "mercado_deseos_0").disabled).toBe(true);
    expect(botones(p2).find((b) => b.custom_id === "mercado_deseos_3").disabled).toBe(true);
});

test("quitar un deseo dos veces seguidas no lo vuelve a añadir ni deja de quitar el siguiente", async () => {
    const u = usuario();
    const id1 = aLaVenta(objeto("Deseo doble"), { precio: 200, stock: null });
    const id2 = aLaVenta(objeto("Deseo que queda"), { precio: 300, stock: null });
    deseos.alternar(u, id1);
    deseos.alternar(u, id2);
    const boton = ids(panelExtras.buildDeseos(u, 1)).find((x) => x.startsWith(`mercado_deseo_quitar_${id1}_`));
    expect(boton).toBeTruthy();

    const primera = interaccion(u, boton);
    await extras.handleButton(null, primera);
    const p1 = comprobarV2(primera.update.mock.calls[0][0], "quitar deseo");
    expect(deseos.sigue(u, id1)).toBe(false);
    expect(deseos.sigue(u, id2)).toBe(true);
    expect(ids(p1)).not.toContain(boton);
    expect(texto(p1)).toContain("Deseo que queda");

    const segunda = interaccion(u, boton);
    await extras.handleButton(null, segunda);
    const p2 = comprobarV2(segunda.update.mock.calls[0][0], "quitar deseo otra vez");
    expect(deseos.sigue(u, id1)).toBe(false);
    expect(deseos.sigue(u, id2)).toBe(true);
    expect(texto(p2)).toContain("Ya no seguías ese objeto.");
});

test("la lista de deseos y su desplegable antiguo convierten el mensaje y quitan el deseo sin volver a añadirlo", async () => {
    const u = usuario();
    const id = aLaVenta(objeto("Deseo antiguo"), { precio: 150, stock: null });
    deseos.alternar(u, id);
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "",
        embeds: [{ data: { description: "deseos antiguos" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-viejo", filename: "viejo.png" }],
    };

    const lista = interaccion(u, "mercado_deseos", { message: viejo });
    await extras.handleButton(null, lista);
    const pLista = comprobarV2(lista.update.mock.calls[0][0], "deseos antiguos");
    expect(pLista.content).toBeNull();
    expect(pLista.embeds).toEqual([]);
    expect(ids(pLista)).toContain(`mercado_deseo_quitar_${id}_1`);

    const sel = interaccion(u, "mercado_deseo_quitar_sel", { message: viejo, values: [String(id)] });
    await extras.handleSelect(null, sel);
    const pSel = comprobarV2(sel.update.mock.calls[0][0], "select quitar deseo antiguo");
    expect(pSel.content).toBeNull();
    expect(pSel.embeds).toEqual([]);
    expect(deseos.sigue(u, id)).toBe(false);
    expect(texto(pSel)).toContain("No sigues ningún objeto.");

    const sel2 = interaccion(u, "mercado_deseo_quitar_sel", { message: viejo, values: [String(id)] });
    await extras.handleSelect(null, sel2);
    expect(deseos.sigue(u, id)).toBe(false);
});

test("otra persona no puede usar los botones de la lista de deseos ni quitar deseos ajenos", async () => {
    const duena = usuario();
    const otra = usuario();
    const id = aLaVenta(objeto("Deseo ajeno"), { precio: 100, stock: null });
    deseos.alternar(duena, id);
    const casos = [
        ["mercado_deseos", (i) => extras.handleButton(null, i)],
        ["mercado_deseos_1", (i) => extras.handleButton(null, i)],
        [`mercado_deseo_quitar_${id}_1`, (i) => extras.handleButton(null, i)],
    ];
    for (const [customId, lanzar] of casos) {
        const i = interaccion(otra, customId, { message: mensajeV2(duena, { id: `ajeno-${++n}` }) });
        await lanzar(i);
        expect({ customId, update: i.update.mock.calls.length }).toEqual({ customId, update: 0 });
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    }
    const sel = interaccion(otra, "mercado_deseo_quitar_sel", {
        message: mensajeV2(duena, { id: `ajeno-${++n}` }),
        values: [String(id)],
    });
    await extras.handleSelect(null, sel);
    expect(sel.update).not.toHaveBeenCalled();
    expect(sel.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    expect(deseos.sigue(duena, id)).toBe(true);
});

test("el DM de deseos sale en V2 con lo mismo de antes y respeta las preferencias y los DMs cerrados", async () => {
    const u = usuario();
    const id = aLaVenta(objeto("Mapa del bosque"), { precio: 80, stock: 0 });
    deseos.alternar(u, id);
    const item = require("../src/systems/tienda").itemTienda(id);
    const stock = mensajeDeseo(item, "stock");
    expect(stock.flags & FLAG_V2).toBe(FLAG_V2);
    expect(stock.allowedMentions).toEqual({ parse: [] });
    expect(texto(stock)).toContain("## ⭐ ¡Ya hay stock de lo que seguías!");
    expect(texto(stock)).toContain("**Mapa del bosque** — **80** 🪙");
    expect(texto(stock)).toContain("Cómpralo en `/tienda`.");
    const precio = mensajeDeseo({ ...item, enOferta: true, precioLista: 120, descuento: 33 }, "precio");
    expect(texto(precio)).toContain("Ha bajado de precio");
    expect(texto(precio)).toContain("~~120~~ **80** 🪙 (🏷️ -33 %)");

    const antes = item;
    db.prepare("UPDATE tienda SET stock = 3 WHERE id = ?").run(id);
    const enviados = [];
    const client = { users: { fetch: async () => ({ send: async (p) => enviados.push(p) }) } };
    expect(await catalogoExtras.avisarSeguidores(client, antes, require("../src/systems/tienda").itemTienda(id))).toBe(1);
    comprobarV2(enviados[0], "DM de deseos", { edicion: false });

    const cerrado = {
        users: {
            fetch: async () => {
                throw Object.assign(new Error("x"), { code: 50007 });
            },
        },
    };
    expect(await catalogoExtras.avisarSeguidores(cerrado, antes, require("../src/systems/tienda").itemTienda(id))).toBe(0);
    require("../src/systems/avisosDm").fijar(u, "tienda_deseos", false);
    const client2 = { users: { fetch: jest.fn() } };
    expect(await catalogoExtras.avisarSeguidores(client2, antes, require("../src/systems/tienda").itemTienda(id))).toBe(0);
    expect(client2.users.fetch).not.toHaveBeenCalled();
});

test("una página llena de deseos y de compras con nombres y textos largos cabe en 40 componentes y 4.000 caracteres", () => {
    const u = usuario();
    const LARGO = "Nombre larguísimo de objeto de la tienda con muchas palabras ".repeat(4);
    for (let i = 0; i < 25; i++) {
        deseos.alternar(u, aLaVenta(objeto(`${LARGO} deseo ${i}`), { precio: 123456, stock: 0 }));
    }
    const aviso = "⚠️ Aviso con texto largo ".repeat(20);
    const deseosPayload = comprobarV2(panelExtras.buildDeseos(u, 1, aviso), "deseos llenos", { edicion: false });
    expect(botones(deseosPayload).filter((b) => b.custom_id.startsWith("mercado_deseo_quitar_"))).toHaveLength(5);
    const historial = Array.from({ length: 5 }, (_, i) => ({
        fecha: new Date(2027, 0, 2, 12, i).toISOString(),
        descripcion: `Compra en tienda: ${LARGO} ${i}`,
        cantidad: -123456,
    }));
    const compras = comprobarV2(require("../src/paneles/tienda").buildHistorialCompras(historial, 1), "compras llenas", {
        edicion: false,
    });
    expect(ids(compras)).toEqual(expect.arrayContaining(["tienda_portada", "historial_next_1"]));
    comprobarV2(mensajeDeseo({ nombre: LARGO, precio: 123456, precioLista: 234567, enOferta: true, descuento: 47 }, "precio"), "DM largo", {
        edicion: false,
    });
});
