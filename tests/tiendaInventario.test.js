// Inventario de /tienda por filas (#1318): cabecera dibujada con los objetos y cuántos se pueden usar, una fila por
// objeto con «✨ Usar» (usables) o «🎁 Gestionar» (el resto), «🎁 Gestionar» abajo solo si la página tiene usables,
// filtros, búsqueda y páginas. Cubre usar dos veces seguidas sin gastar de más, usar un objeto que ya no se tiene,
// otra persona, inventario vacío o sin resultados, última página vacía tras usar, botones inv_* publicados, respuesta
// antes de dibujar (también al usar), respaldo sin imagen, reutilización del adjunto, limpieza al cambiar de pantalla
// y límites de Components V2 con la página llena y textos largos.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const comando = require("../src/commands/economia/tienda");
const extras = require("../src/perfil/tiendaExtras");
const dibujo = require("../src/paneles/tiendaDibujo");
const { buildInventario } = require("../src/paneles/tienda");
const { metaDe, nombreDeImagen, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, ids, selects, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-tienda-inventario-1318";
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
    const id = `inv-${++n}`;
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
const aLaVenta = (objetoId, precio = 200) =>
    db.prepare("INSERT INTO tienda (objetoId, precio, stock) VALUES (?, ?, NULL)").run(objetoId, precio).lastInsertRowid;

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

const nombreImagenInventario = (titulo, detalle) =>
    nombreDeImagen("tienda-inventario", { titulo, detalle, gremio: "", icono: "inventario" });

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-de-prueba"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

beforeEach(sinAnimacionTienda);

test("el inventario pinta cada objeto en su fila con Usar o Gestionar y su cabecera dibujada", () => {
    const u = usuario();
    const pocion = objeto("Poción roja", {
        descripcion: "Cura heridas leves.",
        tipo: "consumible",
        categoria: "pociones",
        rareza: "común",
        efecto: "mensaje:brilla",
    });
    const espada = objeto("Espada del Alba", {
        descripcion: "Acero forjado en el bosque.",
        tipo: "arma",
        categoria: "armas",
        rareza: "raro",
    });
    const mapa = objeto("Mapa del bosque", {
        descripcion: "Recuerdo de una aventura.",
        tipo: "coleccionable",
        categoria: "coleccionables",
        rareza: "común",
    });
    dar(u, pocion, 2);
    dar(u, espada);
    dar(u, mapa);

    const payload = comprobarV2(buildInventario(u, 1), "inventario lleno");
    expect(metaDe(payload)).toMatchObject({
        tipo: "imagen",
        prefijo: "tienda-inventario",
        datos: { titulo: "4 OBJETOS", detalle: "1 se puede usar", gremio: "", icono: "inventario" },
    });
    const t = texto(payload);
    expect(t).toContain("### 🎒 Inventario\n-# Sección abierta");
    expect(t).toContain("### 2x 🎟️ Poción roja");
    expect(t).toContain("-# Consumible · Cura heridas leves. · Común");
    expect(t).toContain("### 1x ⚔️ Espada del Alba");
    expect(t).toContain("-# Arma · Acero forjado en el bosque. · Raro");
    expect(t).toContain("### 1x 📦 Mapa del bosque");
    expect(t).toContain("-# Coleccionable · Recuerdo de una aventura. · Común");

    const todos = botones(payload);
    const usar = todos.find((b) => b.custom_id === `tienda_usar_${pocion}_1`);
    expect(usar).toMatchObject({ label: "✨ Usar", style: 3 });
    const gestionarEspada = todos.find((b) => b.custom_id === `mercado_gestion_${espada}`);
    const gestionarMapa = todos.find((b) => b.custom_id === `mercado_gestion_${mapa}`);
    expect(gestionarEspada).toMatchObject({ label: "🎁 Gestionar", style: 2 });
    expect(gestionarMapa).toMatchObject({ label: "🎁 Gestionar", style: 2 });
    expect(todos.find((b) => b.custom_id === "mercado_gestionar")).toMatchObject({ label: "🎁 Gestionar" });
    expect(selects(payload).map((s) => s.custom_id)).toEqual(["tienda_filtro_categoria_inventario", "tienda_filtro_rareza_inventario"]);
    expect(ids(payload)).toEqual(expect.arrayContaining(["tienda_portada", "tienda_buscar_inventario", "tienda_inv_0", "tienda_inv_2"]));
    expect(todos.find((b) => b.custom_id === "tienda_inv_0").disabled).toBe(true);
    expect(todos.find((b) => b.custom_id === "tienda_inv_2").disabled).toBe(true);
});

test("«Gestionar» de abajo solo sale si la página tiene objetos usables", () => {
    const soloNoUsables = usuario();
    dar(soloNoUsables, objeto("Espada"));
    const sinUsables = comprobarV2(buildInventario(soloNoUsables, 1), "sin usables");
    expect(ids(sinUsables).some((id) => id.startsWith("mercado_gestion_"))).toBe(true);
    expect(ids(sinUsables)).not.toContain("mercado_gestionar");
    expect(botones(sinUsables).some((b) => b.label === "✨ Usar")).toBe(false);

    const u = usuario();
    for (let i = 0; i < 5; i++) dar(u, objeto(`Cosa ${i}`));
    const consumible = objeto("Poción", { tipo: "consumible", efecto: "mensaje:brilla" });
    dar(u, consumible);
    // El consumible es el último añadido: sale en la página 1 (que lleva el Gestionar de abajo).
    const pagina1 = buildInventario(u, 1);
    expect(ids(pagina1)).toContain("mercado_gestionar");
    // La página 2 solo tiene no usables: desaparece el Gestionar de abajo.
    const pagina2 = comprobarV2(buildInventario(u, 2), "página sin usables");
    expect(texto(pagina2)).not.toContain("Poción");
    expect(ids(pagina2)).not.toContain("mercado_gestionar");
    expect(botones(pagina2).filter((b) => b.custom_id.startsWith("mercado_gestion_"))).toHaveLength(1);
});

test("Gestionar desde la fila de un no usable y desde abajo llega a todos los objetos", async () => {
    const u = usuario();
    const pocion = objeto("Poción", { tipo: "consumible", efecto: "mensaje:brilla" });
    const espada = objeto("Espada");
    aLaVenta(espada, 200);
    dar(u, pocion);
    dar(u, espada);
    const payload = buildInventario(u, 1);

    // Gestionar en la fila de la espada abre sus acciones directamente.
    const filaEspada = interaccion(u, `mercado_gestion_${espada}`);
    await extras.handleButton(null, filaEspada);
    const acciones = comprobarV2(filaEspada.update.mock.calls[0][0], "acciones de la espada");
    expect(texto(acciones)).toContain("Espada");
    expect(ids(acciones)).toEqual(
        expect.arrayContaining([`mercado_regalar_${espada}`, `mercado_vender_${espada}`, `mercado_poner_${espada}`]),
    );

    // Gestionar de abajo abre la lista con todos (también los usables) y elegir uno lleva a sus acciones.
    expect(ids(payload)).toContain("mercado_gestionar");
    const abajo = interaccion(u, "mercado_gestionar");
    await extras.handleButton(null, abajo);
    const elegir = comprobarV2(abajo.update.mock.calls[0][0], "elegir objeto");
    expect(ids(elegir)).toEqual(
        expect.arrayContaining([
            `mercado_gestion_${pocion}_1`,
            `mercado_gestion_${espada}_1`,
            "mercado_gestionar_0",
            "mercado_gestionar_2",
            "tienda_inv_1",
        ]),
    );
    expect(selects(elegir)).toEqual([]);

    const elegirPocion = interaccion(u, `mercado_gestion_${pocion}_1`);
    await extras.handleButton(null, elegirPocion);
    const accionesPocion = comprobarV2(elegirPocion.update.mock.calls[0][0], "acciones de la poción");
    expect(ids(accionesPocion)).toEqual(
        expect.arrayContaining([`mercado_regalar_${pocion}`, `mercado_vender_${pocion}`, `mercado_poner_${pocion}`]),
    );

    // Vender la espada desde sus acciones sigue funcionando.
    const confirmar = interaccion(u, `mercado_vender_${espada}`);
    await extras.handleButton(null, confirmar);
    expect(texto(confirmar.update.mock.calls[0][0])).toContain("¿Vender a la tienda?");
    const vender = interaccion(u, `mercado_vender_ok_${espada}`);
    await extras.handleButton(null, vender);
    expect(cantidad(u, espada)).toBe(0);
    expect(dinero.efectivo(u)).toBe(1000 + 100);

    // Y la poción se puede seguir usando desde su fila.
    const usar = interaccion(u, `tienda_usar_${pocion}_1`);
    await comando.handleButton(null, usar);
    expect(cantidad(u, pocion)).toBe(0);
    expect(texto(usar.editReply.mock.calls[0][0])).toContain("✨ brilla");
});

test("usar dos veces seguidas el mismo consumible lo gasta una sola vez", async () => {
    const u = usuario(1000);
    const pocion = objeto("Poción doble", { tipo: "consumible", efecto: "monedas:300" });
    dar(u, pocion);
    const i1 = interaccion(u, `tienda_usar_${pocion}_1`);
    const i2 = interaccion(u, `tienda_usar_${pocion}_1`);
    await Promise.all([comando.handleButton(null, i1), comando.handleButton(null, i2)]);
    expect(cantidad(u, pocion)).toBe(0);
    expect(dinero.efectivo(u)).toBe(1000 + 300 - Math.floor(300 * 0.05));
    const textos = [texto(i1.editReply.mock.calls[0][0]), texto(i2.editReply.mock.calls[0][0])];
    expect(textos.filter((t) => t.includes("Has recibido"))).toHaveLength(1);
    expect(textos.some((t) => t.includes("No tienes ese objeto"))).toBe(true);
    for (const i of [i1, i2]) {
        expect(i.update).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
    }
});

test("usar un objeto que ya no tienes (regalado o vendido entre pintar y pulsar) avisa sin efectos", async () => {
    const u = usuario(1000);
    const pocion = objeto("Poción perdida", { tipo: "consumible", efecto: "monedas:300" });
    dar(u, pocion);
    const payload = buildInventario(u, 1);
    expect(ids(payload)).toContain(`tienda_usar_${pocion}_1`);
    // Se regala o se vende antes de pulsar.
    db.prepare("DELETE FROM inventario WHERE userId = ? AND itemId = ?").run(u, pocion);
    const i = interaccion(u, `tienda_usar_${pocion}_1`);
    await comando.handleButton(null, i);
    const respuesta = comprobarV2(i.editReply.mock.calls[0][0], "objeto ya no está");
    expect(texto(respuesta)).toContain("No tienes ese objeto");
    expect(texto(respuesta)).not.toContain("Has recibido");
    expect(dinero.efectivo(u)).toBe(1000);
    expect(cantidad(u, pocion)).toBe(0);
});

test("otra persona no puede pulsar los botones, filtros ni búsqueda del inventario ni provoca el dibujo", async () => {
    const duena = usuario();
    const otra = usuario();
    const pocion = objeto("Poción", { tipo: "consumible", efecto: "mensaje:brilla" });
    const espada = objeto("Espada");
    dar(duena, pocion);
    dar(duena, espada);
    dibujo.renderizarCabecera.mockClear();
    const casos = [
        [`tienda_usar_${pocion}_1`, (i) => comando.handleButton(null, i)],
        ["tienda_inv_2", (i) => comando.handleButton(null, i)],
        [`mercado_gestion_${espada}`, (i) => extras.handleButton(null, i)],
        ["mercado_gestionar", (i) => extras.handleButton(null, i)],
        ["tienda_filtro_categoria_inventario", (i) => comando.handleSelect(null, i)],
        ["tienda_modal_buscar_inventario", (i) => comando.handleModal(null, i)],
    ];
    for (const [customId, lanzar] of casos) {
        const i = interaccion(otra, customId, {
            message: { id: `ajeno-${++n}`, interaction: { user: { id: duena } }, attachments: [], components: [] },
            values: ["pociones"],
            fields: { getTextInputValue: () => "poción" },
            isFromMessage: () => true,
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
    expect(dibujo.renderizarCabecera).not.toHaveBeenCalled();
    expect(cantidad(duena, pocion)).toBe(1);
    expect(cantidad(duena, espada)).toBe(1);
});

test("inventario vacío o sin resultados: lo dice, deja filtros y búsqueda y no tiene filas ni Gestionar", () => {
    const vacio = comprobarV2(buildInventario(usuario(), 1), "inventario vacío");
    expect(metaDe(vacio).datos).toMatchObject({ titulo: "0 OBJETOS", detalle: "0 se pueden usar" });
    expect(texto(vacio)).toContain("No tienes objetos todavía. ¡Mira el 🛒 Catálogo!");
    expect(selects(vacio).map((s) => s.custom_id)).toEqual(["tienda_filtro_categoria_inventario", "tienda_filtro_rareza_inventario"]);
    expect(ids(vacio)).toEqual(expect.arrayContaining(["tienda_portada", "tienda_buscar_inventario", "tienda_inv_0", "tienda_inv_2"]));
    expect(ids(vacio)).not.toContain("mercado_gestionar");
    expect(botones(vacio).filter((b) => b.custom_id.startsWith("tienda_usar_") || b.custom_id.startsWith("mercado_gestion_"))).toEqual([]);

    const u = usuario();
    dar(u, objeto("Espada"));
    const filtros = { categoria: "no-existe", busqueda: "dragón" };
    const sinResultados = comprobarV2(buildInventario(u, 1, null, filtros), "inventario sin resultados");
    expect(texto(sinResultados)).toContain("No tienes objetos con estos filtros.");
    expect(ids(sinResultados)).toEqual(
        expect.arrayContaining(["tienda_nobuscar_inventario", "tienda_filtro_categoria_inventario", "tienda_filtro_rareza_inventario"]),
    );
    expect(ids(sinResultados)).not.toContain("mercado_gestionar");
});

test("la última página que se queda vacía tras usar vuelve a la página anterior", async () => {
    const u = usuario();
    const pocion = objeto("Poción última", { tipo: "consumible", efecto: "mensaje:brilla" });
    dar(u, pocion);
    const otros = [];
    for (let i = 0; i < 5; i++) {
        const id = objeto(`Cosa ${i}`);
        dar(u, id);
        otros.push(id);
    }
    // El consumible es el más antiguo: queda solo en la página 2.
    const page2 = buildInventario(u, 2);
    expect(texto(page2)).toContain("Poción última");
    expect(ids(page2)).toContain(`tienda_usar_${pocion}_2`);

    const i = interaccion(u, `tienda_usar_${pocion}_2`);
    await comando.handleButton(null, i);
    const despues = comprobarV2(i.editReply.mock.calls[0][0], "vuelta a la página 1");
    expect(texto(despues)).toContain("✨ brilla");
    expect(texto(despues)).not.toContain("### 1x 📦 Poción última");
    for (const id of otros) expect(texto(despues)).toContain(`Cosa ${otros.indexOf(id)}`);
    expect(despues.files[0].name).toBe(nombreImagenInventario("5 OBJETOS", "0 se pueden usar"));
});

test("los botones inv_* publicados y los mensajes antiguos funcionan y convierten el mensaje", async () => {
    const u = usuario();
    const consumible = objeto("Saco viejo", { tipo: "consumible", efecto: "mensaje:viento" });
    dar(u, consumible);
    const otros = [];
    for (let i = 0; i < 5; i++) {
        const id = objeto(`Viejo ${i}`);
        dar(u, id);
        otros.push(id);
    }
    const viejo = {
        id: `msg-viejo-${++n}`,
        content: "panel antiguo",
        embeds: [{ data: { title: "Inventario antiguo", description: "en embed" } }],
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-viejo", filename: "antiguo.png" }],
    };

    const siguiente = interaccion(u, "inv_next_0", { message: viejo });
    await comando.handleButton(null, siguiente);
    expect(siguiente.update).not.toHaveBeenCalled();
    expect(siguiente.deferUpdate).toHaveBeenCalledTimes(1);
    const pagina2 = comprobarV2(siguiente.editReply.mock.calls[0][0], "inv_next");
    expect(pagina2.content).toBeNull();
    expect(pagina2.embeds).toEqual([]);
    expect(pagina2.attachments).toEqual([]);
    expect(texto(pagina2)).toContain("### 🎒 Inventario\n-# Sección abierta");
    expect(texto(pagina2)).toContain("Saco viejo");
    expect(pagina2.files).toHaveLength(1);
    expect(pagina2.files[0].name).toMatch(/^tienda-inventario-/);

    const anterior = interaccion(u, "inv_prev_1", { message: viejo });
    await comando.handleButton(null, anterior);
    expect(anterior.deferUpdate).toHaveBeenCalledTimes(1);
    const pagina1 = comprobarV2(anterior.editReply.mock.calls[0][0], "inv_prev");
    expect(pagina1.content).toBeNull();
    expect(pagina1.embeds).toEqual([]);
    expect(pagina1.attachments).toEqual([]);
    expect(texto(pagina1)).toContain("Viejo 0");

    const usar = interaccion(u, `inv_usar_${consumible}_1`, { message: viejo });
    await comando.handleButton(null, usar);
    const trasUsar = comprobarV2(usar.editReply.mock.calls[0][0], "inv_usar");
    expect(trasUsar.content).toBeNull();
    expect(trasUsar.embeds).toEqual([]);
    expect(trasUsar.attachments).toEqual([]);
    expect(texto(trasUsar)).toContain("viento");
    expect(cantidad(u, consumible)).toBe(0);
});

test("se responde antes de dibujar el inventario (también al usar), si falla sale sin imagen y no queda adjunto colgando", async () => {
    const u = usuario();
    const consumible = objeto("Poción", { tipo: "consumible", efecto: "mensaje:brilla" });
    dar(u, consumible);
    let fallar = false;
    const orden = [];
    dibujo.renderizarCabecera.mockImplementation(async () => {
        orden.push("dibujo");
        if (fallar) throw new Error("resvg roto");
        return Buffer.from("png-de-prueba");
    });
    const mensajeInventario = {
        id: `msg-inv-${++n}`,
        flags: FLAG_V2,
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-inv", filename: "tienda-inventario-anterior.png" }],
    };
    for (const [nombre, debeFallar] of [
        ["con imagen", false],
        ["sin imagen", true],
    ]) {
        orden.length = 0;
        fallar = debeFallar;
        limpiarCachesImagen();
        dibujo.renderizarCabecera.mockClear();
        const i = interaccion(u, "tienda_inv_1", { message: { ...mensajeInventario } });
        i.deferUpdate.mockImplementation(async () => {
            orden.push("deferUpdate");
        });
        i.editReply.mockImplementation(async () => {
            orden.push("editReply");
            return { id: "resp" };
        });
        await comando.handleButton(null, i);
        expect({ nombre, orden }).toEqual({ nombre, orden: ["deferUpdate", "dibujo", "editReply"] });
        expect(i.update).not.toHaveBeenCalled();
        const payload = comprobarV2(i.editReply.mock.calls[0][0], nombre);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        const json = JSON.stringify(payload.components.map((c) => c.toJSON()));
        expect(json).not.toContain("tienda-inventario-anterior.png");
        if (debeFallar) {
            expect(payload.files).toBeUndefined();
            expect(json).not.toContain('"type":12');
            expect(texto(payload)).toContain("## 1 OBJETO");
            expect(texto(payload)).toContain("Poción");
        } else {
            expect(payload.files).toHaveLength(1);
            expect(payload.files[0].name).toMatch(/^tienda-inventario-/);
            expect(json).toContain(`attachment://${payload.files[0].name}`);
            expect(texto(payload)).not.toContain("## 1 OBJETO");
            expect(texto(payload)).toContain("Poción");
        }
    }

    // Usar también defiere antes de dibujar y repinta con imagen.
    orden.length = 0;
    fallar = false;
    limpiarCachesImagen();
    dibujo.renderizarCabecera.mockClear();
    const usar = interaccion(u, `tienda_usar_${consumible}_1`, { message: { ...mensajeInventario } });
    const deferir = usar.deferUpdate;
    usar.deferUpdate = jest.fn(async () => {
        orden.push("deferUpdate");
        return deferir();
    });
    usar.editReply.mockImplementation(async () => {
        orden.push("editReply");
        return { id: "resp" };
    });
    await comando.handleButton(null, usar);
    expect(orden).toEqual(["deferUpdate", "dibujo", "editReply"]);
    const trasUsar = comprobarV2(usar.editReply.mock.calls[0][0], "usar con imagen");
    expect(trasUsar.files).toHaveLength(1);
    expect(trasUsar.attachments).toEqual([]);
});

test("el inventario reutiliza su propia imagen si no cambia", async () => {
    const u = usuario();
    const espada = objeto("Espada del Alba");
    dar(u, espada);
    const meta = metaDe(buildInventario(u, 1));
    const nombre = nombreDeImagen(meta.prefijo, meta.datos);
    expect(nombre).toBe(nombreImagenInventario("1 OBJETO", "0 se pueden usar"));
    const i = interaccion(u, "tienda_inv_1", {
        message: {
            id: `msg-reuso-${++n}`,
            flags: FLAG_V2,
            interaction: { user: { id: u } },
            components: [],
            attachments: [{ id: "adj-inv", filename: nombre }],
        },
    });
    await comando.handleButton(null, i);
    expect(dibujo.renderizarCabecera).not.toHaveBeenCalled();
    const payload = comprobarV2(i.editReply.mock.calls[0][0], "reuso inventario");
    expect(payload.files).toBeUndefined();
    expect(payload.attachments).toEqual([{ id: "adj-inv", filename: nombre }]);
    expect(JSON.stringify(payload.components.map((c) => c.toJSON()))).toContain(`attachment://${nombre}`);
});

test("al pasar del inventario con imagen a una pantalla sin imagen no queda el adjunto colgando", async () => {
    const u = usuario();
    const espada = objeto("Espada del Alba");
    dar(u, espada);
    const nombre = nombreImagenInventario("1 OBJETO", "0 se pueden usar");
    const mensaje = {
        id: `msg-cambio-${++n}`,
        flags: FLAG_V2,
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "adj-inv", filename: nombre }],
    };
    const i = interaccion(u, `mercado_gestion_${espada}`, { message: mensaje });
    await extras.handleButton(null, i);
    const acciones = comprobarV2(i.update.mock.calls[0][0], "acciones sin imagen");
    expect(acciones.attachments).toEqual([]);
    expect(acciones.content).toBeNull();
    expect(acciones.embeds).toEqual([]);
    expect(JSON.stringify(acciones.components.map((c) => c.toJSON()))).not.toContain(nombre);
});

test("una página llena con nombres y descripciones largos cabe en 40 componentes y 4.000 caracteres", () => {
    const u = usuario();
    const LARGO = "Nombre larguísimo de objeto del inventario con muchas palabras ".repeat(4);
    const DESC = "Descripción muy larga con detalles, condiciones y adornos para llenar el texto. ".repeat(20);
    const CATEGORIA = "Categoría con un nombre bastante largo para la prueba de límites ".repeat(2);
    const RAREZA = "Rareza con un nombre bastante largo para la prueba de límites ".repeat(2);
    for (let i = 0; i < 5; i++) {
        const tipo = i % 2 ? "arma" : "consumible";
        const id = objeto(`${LARGO} ${i}`, {
            descripcion: DESC,
            tipo,
            categoria: CATEGORIA,
            rareza: RAREZA,
            efecto: tipo === "consumible" ? "mensaje:hola" : null,
        });
        dar(u, id);
    }
    const filtros = { categoria: CATEGORIA, rareza: RAREZA, busqueda: "nombre larguísimo" };
    const payload = buildInventario(u, 1, "⚠️ Aviso con texto largo ".repeat(20), filtros);
    comprobarV2(payload, "inventario lleno y largo");
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    expect(botones(payload).filter((b) => b.label === "✨ Usar")).toHaveLength(3);
    expect(botones(payload).filter((b) => b.label === "🎁 Gestionar")).toHaveLength(3);
});
