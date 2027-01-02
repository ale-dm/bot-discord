// Mercado, mis ofertas y gestionar objetos de /tienda por filas (#1320): cada oferta en su fila con su botón de
// compra o retiro, cabecera dibujada del mercado, paginación sin dejar ofertas ni objetos sin botón, regalar y vender
// con confirmación, doble clic sin cobro ni entrega dobles, oferta vendida o retirada que avisa sin cobrar, otra
// persona, mensajes publicados e ids antiguos que pasan a V2, y límites de Components V2 con textos largos.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const mercado = require("../src/systems/mercado");
const extras = require("../src/perfil/tiendaExtras");
const paneles = require("../src/paneles/tienda");
const panelExtras = require("../src/paneles/tiendaExtras");
const dibujo = require("../src/paneles/tiendaDibujo");
const { metaDe, nombreDeImagen, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, selects, ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-mercado-1320";
let n = 0;

guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);
guildSettings.setSetting(G, "tienda.recompra_pct", 50);

const miembro = (id) => ({
    id,
    displayName: id,
    user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map(), add: jest.fn(async () => {}) },
    permissions: { has: () => false },
});
const guild = {
    id: G,
    name: "Bosque Encantado",
    members: { cache: new Map(), fetch: async (id) => miembro(id) },
    roles: { cache: new Map() },
    channels: { fetch: async () => null },
};

const usuario = (efectivo = 1000) => {
    const id = `mg-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = 0, negro = 0 WHERE userId = ?").run(efectivo, id);
    return id;
};
const objeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, categoria, rareza, efecto) VALUES (?, ?, ?, ?, ?, ?)")
        .run(
            nombre,
            extra.descripcion ?? "Descripción de prueba",
            extra.tipo ?? "coleccionable",
            extra.categoria ?? "coleccionables",
            extra.rareza ?? "raro",
            extra.efecto ?? null,
        ).lastInsertRowid;
const dar = (userId, objetoId, veces = 1) => {
    for (let i = 0; i < veces; i++) {
        db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(userId, objetoId);
    }
};
const cantidad = (userId, objetoId) =>
    db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ? AND itemId = ?").get(userId, objetoId).n;
const ofertaDe = (vendedor, objetoId, precio, extra = {}) => {
    const ahora = extra.ahora ?? Date.now();
    return db
        .prepare("INSERT INTO mercado_ofertas (vendedor, objetoId, precio, creada, caduca) VALUES (?, ?, ?, ?, ?)")
        .run(String(vendedor), objetoId, precio, ahora - (extra.hace ?? 0), extra.caduca ?? ahora + 3600000).lastInsertRowid;
};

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
    guild,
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
    db.prepare("DELETE FROM mercado_ofertas").run();
    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-mercado"));
});

afterEach(() => jest.restoreAllMocks());

beforeEach(sinAnimacionTienda);

test("el mercado pinta cada oferta en su fila con su cabecera dibujada y su botón de compra", () => {
    const u = usuario(1000);
    const vendedor = usuario(0);
    const espada = objeto("Espada del Alba", { tipo: "arma", descripcion: "Acero forjado." });
    const corona = objeto("Corona de musgo", { tipo: "rol", descripcion: "Única." });
    const ofertaAjena = ofertaDe(vendedor, espada, 350);
    const ofertaPropia = ofertaDe(u, corona, 900);

    const payload = comprobarV2(panelExtras.buildMercado(u, 1), "mercado lleno", { edicion: false });
    expect(metaDe(payload)).toMatchObject({
        tipo: "imagen",
        prefijo: "tienda-mercado",
        datos: { titulo: "PÁGINA 1 DE 1", icono: "mercado" },
    });
    const t = texto(payload);
    expect(t).toContain("### 🏷️ Mercado\n-# Sección abierta");
    expect(t).toContain("### ⚔️ Espada del Alba — 350 🪙");
    expect(t).toContain("Acero forjado.");
    expect(t).toContain(`Vendedor: <@${vendedor}>`);
    expect(t).toContain("### 🎭 Corona de musgo — 900 🪙");
    expect(ids(payload)).toEqual(
        expect.arrayContaining([
            `mercado_comprar_${ofertaAjena}`,
            `mercado_comprar_${ofertaPropia}`,
            "mercado_ver_0",
            "mercado_ver_2",
            "mercado_mias",
            "tienda_portada",
        ]),
    );
    const comprarAjena = botones(payload).find((b) => b.custom_id === `mercado_comprar_${ofertaAjena}`);
    expect(comprarAjena).toMatchObject({ label: "🛒 Comprar", style: 1 });
    expect(comprarAjena.disabled).toBeFalsy();
    const comprarPropia = botones(payload).find((b) => b.custom_id === `mercado_comprar_${ofertaPropia}`);
    expect(comprarPropia).toMatchObject({ label: "Tu oferta", style: 2 });
    expect(comprarPropia.disabled).toBe(true);
    expect(botones(payload).find((b) => b.custom_id === "mercado_ver_0").disabled).toBe(true);
    expect(botones(payload).find((b) => b.custom_id === "mercado_ver_2").disabled).toBe(true);
});

test("el mercado pagina las ofertas, ajusta una página pasada y avisa cuando está vacío", () => {
    const u = usuario();
    const vacio = comprobarV2(panelExtras.buildMercado(u, 1), "mercado vacío", { edicion: false });
    expect(texto(vacio)).toContain("No hay nada a la venta ahora mismo");
    expect(selects(vacio)).toEqual([]);
    expect(botones(vacio).some((b) => b.custom_id.startsWith("mercado_comprar_"))).toBe(false);
    expect(ids(vacio)).toEqual(expect.arrayContaining(["tienda_portada", "mercado_ver_0", "mercado_ver_2", "mercado_mias"]));

    const vendedor = usuario(0);
    const ofertas = [];
    for (let i = 0; i < 5; i++) {
        ofertas.push(ofertaDe(vendedor, objeto(`Oferta ${i}`), 100 + i, { hace: 1000 * i }));
    }
    const p1 = comprobarV2(panelExtras.buildMercado(u, 1), "mercado p1", { edicion: false });
    const p2 = comprobarV2(panelExtras.buildMercado(u, 2), "mercado p2", { edicion: false });
    const botonesP1 = botones(p1)
        .filter((b) => b.custom_id.startsWith("mercado_comprar_"))
        .map((b) => b.custom_id);
    const botonesP2 = botones(p2)
        .filter((b) => b.custom_id.startsWith("mercado_comprar_"))
        .map((b) => b.custom_id);
    expect(botonesP1).toHaveLength(4);
    expect(botonesP2).toHaveLength(1);
    expect([...botonesP1, ...botonesP2].sort()).toEqual(ofertas.map((id) => `mercado_comprar_${id}`).sort());
    expect(metaDe(p1).datos.titulo).toBe("PÁGINA 1 DE 2");
    expect(metaDe(p2).datos.titulo).toBe("PÁGINA 2 DE 2");
    expect(texto(p2)).toContain("Oferta 4");
    const pasada = comprobarV2(panelExtras.buildMercado(u, 3), "mercado página pasada", { edicion: false });
    expect(metaDe(pasada).datos.titulo).toBe("PÁGINA 2 DE 2");
});

test("mis ofertas pone cada oferta en su fila con Retirar, pagina y avisa si no hay", () => {
    const u = usuario();
    const vacio = comprobarV2(panelExtras.buildMisOfertas(u, 1), "mis ofertas vacía", { edicion: false });
    expect(texto(vacio)).toContain("No tienes ofertas en el mercado.");
    expect(selects(vacio)).toEqual([]);
    expect(ids(vacio)).toEqual(expect.arrayContaining(["mercado_ver_1", "mercado_mias_0", "mercado_mias_2"]));

    const propias = [];
    for (let i = 0; i < 6; i++) {
        propias.push(ofertaDe(u, objeto(`Mía ${i}`), 200 + i, { hace: 1000 * i }));
    }
    const p1 = comprobarV2(panelExtras.buildMisOfertas(u, 1), "mis ofertas p1", { edicion: false });
    const p2 = comprobarV2(panelExtras.buildMisOfertas(u, 2), "mis ofertas p2", { edicion: false });
    expect(selects(p1)).toEqual([]);
    expect(selects(p2)).toEqual([]);
    const ids1 = botones(p1)
        .filter((b) => b.custom_id.startsWith("mercado_retirar_"))
        .map((b) => b.custom_id);
    const ids2 = botones(p2)
        .filter((b) => b.custom_id.startsWith("mercado_retirar_"))
        .map((b) => b.custom_id);
    expect(ids1).toHaveLength(5);
    expect(ids2).toHaveLength(1);
    expect(ids1.every((id) => id.endsWith("_1"))).toBe(true);
    expect(ids2[0]).toMatch(/_2$/);
    expect([...ids1, ...ids2].map((id) => Number(/^mercado_retirar_(\d+)_\d+$/.exec(id)[1])).sort((a, b) => a - b)).toEqual(
        [...propias].sort((a, b) => a - b),
    );
    expect(texto(p1)).toContain("página 1 de 2");
    expect(botones(p1).find((b) => b.custom_id === "mercado_mias_0").disabled).toBe(true);
    expect(botones(p2).find((b) => b.custom_id === "mercado_mias_3").disabled).toBe(true);
    expect(botones(p1).find((b) => b.custom_id === "mercado_ver_1")).toMatchObject({ label: "◀ Mercado" });
    expect(texto(panelExtras.buildMisOfertas(u, 2, "⚠️ Aviso largo"))).toContain("⚠️ Aviso largo");
});

test("comprar en el mercado: doble clic no cobra ni entrega dos veces y una oferta vendida o retirada avisa sin cobrar", async () => {
    const vendedor = usuario(0);
    const comprador = usuario(1000);
    const espada = objeto("Espada en venta", { descripcion: "Muy buena", tipo: "arma" });
    const ofertaId = ofertaDe(vendedor, espada, 300);

    const i1 = interaccion(comprador, `mercado_comprar_${ofertaId}`);
    const i2 = interaccion(comprador, `mercado_comprar_${ofertaId}`);
    await Promise.all([extras.handleButton(null, i1), extras.handleButton(null, i2)]);
    expect(dinero.efectivo(comprador)).toBe(700);
    expect(dinero.efectivo(vendedor)).toBe(300);
    expect(cantidad(comprador, espada)).toBe(1);
    expect(cantidad(vendedor, espada)).toBe(0);
    expect(mercado.oferta(ofertaId)).toBeUndefined();
    const p1 = comprobarV2(i1.editReply.mock.calls[0][0], "compra 1");
    const p2 = comprobarV2(i2.editReply.mock.calls[0][0], "compra 2");
    const textos = [texto(p1), texto(p2)];
    expect(textos.filter((t) => t.includes("Has comprado"))).toHaveLength(1);
    expect(textos.some((t) => t.includes("ya no está disponible"))).toBe(true);
    for (const i of [i1, i2]) {
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.editReply).toHaveBeenCalledTimes(1);
    }

    const i3 = interaccion(comprador, `mercado_comprar_${ofertaId}`);
    await extras.handleButton(null, i3);
    expect(dinero.efectivo(comprador)).toBe(700);
    expect(cantidad(comprador, espada)).toBe(1);
    expect(texto(comprobarV2(i3.editReply.mock.calls[0][0], "compra repetida"))).toContain("ya no está disponible");

    const anillo = objeto("Anillo retirado");
    const retiradaId = ofertaDe(vendedor, anillo, 250);
    mercado.retirar(vendedor, retiradaId);
    const i4 = interaccion(comprador, `mercado_comprar_${retiradaId}`);
    await extras.handleButton(null, i4);
    expect(dinero.efectivo(comprador)).toBe(700);
    expect(texto(comprobarV2(i4.editReply.mock.calls[0][0], "compra de retirada"))).toContain("ya no está disponible");
});

test("retirar en mis ofertas: la primera devuelve el objeto, la segunda avisa y la página vuelve a la anterior", async () => {
    const u = usuario();
    for (let i = 0; i < 6; i++) ofertaDe(u, objeto(`Mía retiro ${i}`), 100 + i, { hace: 1000 * i });
    const p2 = panelExtras.buildMisOfertas(u, 2);
    const botonRetirar = ids(p2).find((id) => id.startsWith("mercado_retirar_"));
    const ofertaId = Number(/^mercado_retirar_(\d+)_2$/.exec(botonRetirar)[1]);
    const objetoId = mercado.oferta(ofertaId).objetoId;

    const i1 = interaccion(u, botonRetirar);
    await extras.handleButton(null, i1);
    const trasRetirar = comprobarV2(i1.update.mock.calls[0][0], "retirada");
    expect(texto(trasRetirar)).toContain("vuelve a tu inventario");
    expect(texto(trasRetirar)).toContain("5 ofertas");
    expect(cantidad(u, objetoId)).toBe(1);
    expect(mercado.oferta(ofertaId)).toBeUndefined();

    const i2 = interaccion(u, botonRetirar);
    await extras.handleButton(null, i2);
    expect(texto(comprobarV2(i2.update.mock.calls[0][0], "retirada doble"))).toContain("ya no existe");
    expect(cantidad(u, objetoId)).toBe(1);
});

test("otra persona no puede usar los botones del mercado, mis ofertas ni gestionar ni provoca el dibujo", async () => {
    const duena = usuario(1000);
    const otra = usuario(1000);
    const vendedor = usuario(0);
    const ofertaId = ofertaDe(vendedor, objeto("Oferta ajena"), 100);
    const obj = objeto("Objeto de dueña");
    dar(duena, obj, 1);
    dibujo.renderizarCabecera.mockClear();
    const ajeno = (customId, extra = {}) =>
        interaccion(otra, customId, {
            message: mensajeV2(duena, { id: `ajeno-${++n}` }),
            ...extra,
        });
    const casos = [
        ["mercado_ver_1", (i) => extras.handleButton(null, i)],
        [`mercado_comprar_${ofertaId}`, (i) => extras.handleButton(null, i)],
        ["mercado_mias", (i) => extras.handleButton(null, i)],
        [`mercado_retirar_${ofertaId}_1`, (i) => extras.handleButton(null, i)],
        ["mercado_gestionar", (i) => extras.handleButton(null, i)],
        [`mercado_gestion_${obj}_1`, (i) => extras.handleButton(null, i)],
        [`mercado_regalar_${obj}`, (i) => extras.handleButton(null, i)],
        [`mercado_vender_${obj}`, (i) => extras.handleButton(null, i)],
        [`mercado_vender_ok_${obj}`, (i) => extras.handleButton(null, i)],
    ];
    for (const [customId, lanzar] of casos) {
        const i = ajeno(customId);
        await lanzar(i);
        expect({
            customId,
            update: i.update.mock.calls.length,
            defer: i.deferUpdate.mock.calls.length,
            edit: i.editReply.mock.calls.length,
        }).toEqual({ customId, update: 0, defer: 0, edit: 0 });
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    }
    for (const [customId, values] of [
        ["mercado_retirar_sel", [String(ofertaId)]],
        ["mercado_gestion_sel", [String(obj)]],
    ]) {
        const i = ajeno(customId, { values });
        await extras.handleSelect(null, i);
        expect({ customId, update: i.update.mock.calls.length }).toEqual({ customId, update: 0 });
        expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    }
    expect(dibujo.renderizarCabecera).not.toHaveBeenCalled();
    expect(dinero.efectivo(duena)).toBe(1000);
    expect(dinero.efectivo(otra)).toBe(1000);
    expect(cantidad(duena, obj)).toBe(1);
    expect(mercado.oferta(ofertaId)).toBeTruthy();
});

test("con más de 25 objetos distintos se puede regalar y vender cualquiera desde la lista por filas", async () => {
    const u = usuario(1000);
    const destino = usuario(0);
    const creados = [];
    for (let i = 0; i < 30; i++) {
        const id = objeto(`Objeto ${String(i).padStart(2, "0")}`, {
            tipo: i < 2 ? "consumible" : "coleccionable",
            efecto: i < 2 ? "mensaje:hola" : null,
        });
        dar(u, id, 1);
        creados.push(id);
    }
    const totalPaginas = Math.ceil(creados.length / 5);
    expect(totalPaginas).toBe(6);
    const encontrados = new Set();
    for (let p = 1; p <= totalPaginas; p++) {
        const payload = comprobarV2(panelExtras.buildElegirObjeto(u, null, p), `gestionar p${p}`, { edicion: false });
        const filas = botones(payload).filter((b) => b.custom_id.startsWith("mercado_gestion_"));
        expect(filas).toHaveLength(5);
        expect(selects(payload)).toEqual([]);
        for (const b of filas) {
            const m = /^mercado_gestion_(\d+)_(\d+)$/.exec(b.custom_id);
            expect(m).toBeTruthy();
            expect(Number(m[2])).toBe(p);
            encontrados.add(Number(m[1]));
        }
    }
    expect([...encontrados].sort((a, b) => a - b)).toEqual([...creados].sort((a, b) => a - b));

    // Desde el Gestionar de abajo, en la última página, se llega a regalar y vender los más antiguos.
    const inv = comprobarV2(paneles.buildInventario(u, 6), "inventario con 30", { edicion: false });
    expect(ids(inv)).toContain("mercado_gestionar");
    const abajo = interaccion(u, "mercado_gestionar");
    await extras.handleButton(null, abajo);
    const lista = comprobarV2(abajo.update.mock.calls[0][0], "lista desde inventario");
    expect(botones(lista).filter((b) => b.custom_id.startsWith("mercado_gestion_"))).toHaveLength(5);
    const irUltima = interaccion(u, "mercado_gestionar_6");
    await extras.handleButton(null, irUltima);
    const ultima = comprobarV2(irUltima.update.mock.calls[0][0], "gestionar última página");
    const targetRegalo = creados[0];
    const targetVenta = creados[1];
    expect(ids(ultima)).toEqual(expect.arrayContaining([`mercado_gestion_${targetRegalo}_6`, `mercado_gestion_${targetVenta}_6`]));

    const acciones = interaccion(u, `mercado_gestion_${targetRegalo}_6`);
    await extras.handleButton(null, acciones);
    const accionesPayload = comprobarV2(acciones.update.mock.calls[0][0], "acciones de regalo");
    expect(ids(accionesPayload)).toEqual(
        expect.arrayContaining([
            `mercado_regalar_${targetRegalo}`,
            `mercado_vender_${targetRegalo}`,
            `mercado_poner_${targetRegalo}`,
            "mercado_gestionar_6",
        ]),
    );
    const elegirDestino = interaccion(u, `mercado_regalo_a_${targetRegalo}`, {
        users: { first: () => ({ id: destino, bot: false }) },
        values: [destino],
    });
    await extras.handleUserSelect(null, elegirDestino);
    expect(ids(elegirDestino.update.mock.calls[0][0])).toContain(`mercado_regalo_ok_${targetRegalo}_${destino}`);
    const confirmarRegalo = interaccion(u, `mercado_regalo_ok_${targetRegalo}_${destino}`);
    const confirmarRegalo2 = interaccion(u, `mercado_regalo_ok_${targetRegalo}_${destino}`);
    await Promise.all([extras.handleButton(null, confirmarRegalo), extras.handleButton(null, confirmarRegalo2)]);
    expect(cantidad(u, targetRegalo)).toBe(0);
    expect(cantidad(destino, targetRegalo)).toBe(1);
    const textosRegalo = [texto(confirmarRegalo.update.mock.calls[0][0]), texto(confirmarRegalo2.update.mock.calls[0][0])];
    expect(textosRegalo.filter((t) => t.includes("Has regalado"))).toHaveLength(1);
    expect(textosRegalo.some((t) => t.includes("Ya no tienes ese objeto"))).toBe(true);

    db.prepare("INSERT INTO tienda (objetoId, precio, stock) VALUES (?, 400, NULL)").run(targetVenta);
    const accVenta = interaccion(u, `mercado_gestion_${targetVenta}_6`);
    await extras.handleButton(null, accVenta);
    const pedir = interaccion(u, `mercado_vender_${targetVenta}`);
    await extras.handleButton(null, pedir);
    expect(texto(pedir.update.mock.calls[0][0])).toContain("¿Vender a la tienda?");
    const antes = dinero.efectivo(u);
    const ok1 = interaccion(u, `mercado_vender_ok_${targetVenta}`);
    const ok2 = interaccion(u, `mercado_vender_ok_${targetVenta}`);
    await Promise.all([extras.handleButton(null, ok1), extras.handleButton(null, ok2)]);
    expect(cantidad(u, targetVenta)).toBe(0);
    expect(dinero.efectivo(u)).toBe(antes + 200);
    const textos = [texto(ok1.update.mock.calls[0][0]), texto(ok2.update.mock.calls[0][0])];
    expect(textos.filter((t) => t.includes("Has vendido"))).toHaveLength(1);
    expect(textos.some((t) => t.includes("No tienes ese objeto"))).toBe(true);
});

test("el Gestionar de abajo del inventario llega a cualquier usable con filtros y en cualquier página", async () => {
    const u = usuario();
    const usables = [];
    for (let i = 0; i < 9; i++) {
        const tipo = i < 2 ? "consumible" : "coleccionable";
        const id = objeto(`Usable o cosa ${i}`, {
            tipo,
            categoria: i === 0 ? "pociones" : i === 1 ? "armas" : "varios",
            efecto: tipo === "consumible" ? "mensaje:brilla" : null,
        });
        dar(u, id, 1);
        if (tipo === "consumible") usables.push(id);
    }
    const filtrado = comprobarV2(paneles.buildInventario(u, 1, null, { categoria: "pociones" }), "inventario filtrado", {
        edicion: false,
    });
    expect(ids(filtrado)).toContain("mercado_gestionar");
    const abajo = interaccion(u, "mercado_gestionar");
    await extras.handleButton(null, abajo);
    const lista = comprobarV2(abajo.update.mock.calls[0][0], "lista sin filtros");
    const objetivo = usables[1]; // oculto por el filtro de categoría
    let botonObjetivo = null;
    for (let p = 1; p <= 2; p++) {
        const payload =
            p === 1
                ? lista
                : await (async () => {
                      const i = interaccion(u, `mercado_gestionar_${p}`);
                      await extras.handleButton(null, i);
                      return comprobarV2(i.update.mock.calls[0][0], `lista p${p}`);
                  })();
        const encontrado = ids(payload).find((id) => id.startsWith(`mercado_gestion_${objetivo}_`));
        if (encontrado) botonObjetivo = encontrado;
    }
    expect(botonObjetivo).toBeTruthy();
    const acciones = interaccion(u, botonObjetivo);
    await extras.handleButton(null, acciones);
    expect(ids(acciones.update.mock.calls[0][0])).toEqual(
        expect.arrayContaining([`mercado_regalar_${objetivo}`, `mercado_vender_${objetivo}`, `mercado_poner_${objetivo}`]),
    );
});

test("los mensajes publicados en embed y los ids antiguos siguen funcionando y pasan a V2", async () => {
    const u = usuario(1000);
    const vendedor = usuario(0);
    const obj = objeto("Objeto publicado");
    dar(u, obj, 2);
    const objMia = objeto("Mía publicada");
    const ofertaAjena = ofertaDe(vendedor, objeto("Oferta publicada"), 300);
    const ofertaMia = ofertaDe(u, objMia, 200);
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "panel antiguo",
        embeds: [{ data: { title: "Mercado antiguo", description: "en embed" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [],
    };

    const ver = interaccion(u, "mercado_ver_1", { message: viejo });
    await extras.handleButton(null, ver);
    expect(ver.update).not.toHaveBeenCalled();
    expect(ver.deferUpdate).toHaveBeenCalledTimes(1);
    const pVer = comprobarV2(ver.editReply.mock.calls[0][0], "mercado antiguo");
    expect(pVer.content).toBeNull();
    expect(pVer.embeds).toEqual([]);
    expect(texto(pVer)).toContain("### 🏷️ Mercado\n-# Sección abierta");
    expect(ids(pVer)).toContain(`mercado_comprar_${ofertaAjena}`);

    const mias = interaccion(u, "mercado_mias", { message: viejo });
    await extras.handleButton(null, mias);
    const pMias = comprobarV2(mias.update.mock.calls[0][0], "mis ofertas antiguo");
    expect(pMias.content).toBeNull();
    expect(pMias.embeds).toEqual([]);
    expect(texto(pMias)).toContain("Mía publicada");

    const gest = interaccion(u, "mercado_gestionar", { message: viejo });
    await extras.handleButton(null, gest);
    const pGest = comprobarV2(gest.update.mock.calls[0][0], "gestionar antiguo");
    expect(ids(pGest)).toContain(`mercado_gestion_${obj}_1`);

    const selGestion = interaccion(u, "mercado_gestion_sel", { values: [String(obj)], message: viejo });
    await extras.handleSelect(null, selGestion);
    const pSelGestion = comprobarV2(selGestion.update.mock.calls[0][0], "select gestionar antiguo");
    expect(ids(pSelGestion)).toContain(`mercado_regalar_${obj}`);

    const selRetirar = interaccion(u, "mercado_retirar_sel", { values: [String(ofertaMia)], message: viejo });
    await extras.handleSelect(null, selRetirar);
    const pSelRetirar = comprobarV2(selRetirar.update.mock.calls[0][0], "select retirar antiguo");
    expect(pSelRetirar.content).toBeNull();
    expect(pSelRetirar.embeds).toEqual([]);
    expect(cantidad(u, objMia)).toBe(1);
    expect(mercado.oferta(ofertaMia)).toBeUndefined();
});

test("el mercado responde antes de dibujar su cabecera, cae sin imagen si falla y reutiliza el adjunto si no cambia", async () => {
    const u = usuario(1000);
    const vendedor = usuario(0);
    const obj = objeto("Oferta con dibujo");
    ofertaDe(vendedor, obj, 100);
    let fallar = false;
    const orden = [];
    dibujo.renderizarCabecera.mockImplementation(async () => {
        orden.push("dibujo");
        if (fallar) throw new Error("resvg roto");
        return Buffer.from("png-mercado");
    });
    const i = interaccion(u, "mercado_ver_1");
    i.deferUpdate.mockImplementation(async () => {
        orden.push("deferUpdate");
    });
    i.editReply.mockImplementation(async () => {
        orden.push("editReply");
        return { id: "resp" };
    });
    await extras.handleButton(null, i);
    expect(orden).toEqual(["deferUpdate", "dibujo", "editReply"]);
    const payload = comprobarV2(i.editReply.mock.calls[0][0], "mercado con imagen");
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].name).toMatch(/^tienda-mercado-/);
    expect(texto(payload)).not.toContain("## PÁGINA 1 DE 1");
    expect(texto(payload)).toContain("Oferta con dibujo");

    limpiarCachesImagen();
    const meta = metaDe(panelExtras.buildMercado(u, 1));
    const nombre = nombreDeImagen(meta.prefijo, meta.datos);
    const reuse = interaccion(u, "mercado_ver_1", {
        message: mensajeV2(u, { attachments: [{ id: "adj-mercado", filename: nombre }] }),
    });
    dibujo.renderizarCabecera.mockClear();
    await extras.handleButton(null, reuse);
    expect(dibujo.renderizarCabecera).not.toHaveBeenCalled();
    const pReuse = comprobarV2(reuse.editReply.mock.calls[0][0], "mercado reutilizado");
    expect(pReuse.files).toBeUndefined();
    expect(pReuse.attachments).toEqual([{ id: "adj-mercado", filename: nombre }]);

    limpiarCachesImagen();
    fallar = true;
    dibujo.renderizarCabecera.mockClear();
    const fallo = interaccion(u, "mercado_ver_1");
    await extras.handleButton(null, fallo);
    const pFallo = comprobarV2(fallo.editReply.mock.calls[0][0], "mercado sin imagen");
    expect(pFallo.files).toBeUndefined();
    expect(texto(pFallo)).toContain("## PÁGINA 1 DE 1");
    expect(texto(pFallo)).toContain("Oferta con dibujo");
});

test("una página llena de ofertas, mis ofertas y gestionar con nombres largos cabe en 40 componentes y 4.000 caracteres", () => {
    const u = usuario();
    const vendedor = usuario(0);
    const LARGO = "Nombre larguísimo de objeto del mercado con muchas palabras ".repeat(4);
    const DESC = "Descripción muy larga con detalles, condiciones y adornos para llenar el texto. ".repeat(20);
    for (let i = 0; i < 4; i++) ofertaDe(vendedor, objeto(`${LARGO} venta ${i}`, { descripcion: DESC }), 99999, { hace: i });
    for (let i = 0; i < 6; i++) ofertaDe(u, objeto(`${LARGO} mía ${i}`, { descripcion: DESC }), 88888, { hace: i });
    for (let i = 0; i < 6; i++) dar(u, objeto(`${LARGO} inventario ${i}`, { descripcion: DESC }), 1);
    const aviso = "⚠️ Aviso con texto largo ".repeat(20);
    comprobarV2(panelExtras.buildMercado(u, 1, aviso), "mercado lleno y largo", { edicion: false });
    comprobarV2(panelExtras.buildMisOfertas(u, 1, aviso), "mis ofertas llenas y largas", { edicion: false });
    comprobarV2(panelExtras.buildElegirObjeto(u, aviso, 1), "gestionar lleno y largo", { edicion: false });
    const acciones = comprobarV2(
        panelExtras.buildAccionesObjeto(G, u, { id: 1, nombre: LARGO, descripcion: DESC }, aviso),
        "acciones largas",
        { edicion: false },
    );
    expect(ids(acciones)).toEqual(expect.arrayContaining(["mercado_regalar_1", "mercado_vender_1", "mercado_poner_1"]));
});
