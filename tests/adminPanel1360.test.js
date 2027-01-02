// 🛒 Panel admin (#1360): catálogo de la tienda en Components V2 por filas paginadas con «Abrir ▸» y ficha con el
// dibujo de objeto de la tienda (fijo, con respaldo en texto), confirmación de borrado y vuelta a la ficha o a la
// página donde estaba el objeto. Conserva ids, permisos, reglas, aviso a seguidores y auditoría; cubre catálogo
// vacío, stock 0, eliminar bloqueado, fallo del dibujo, doble pulsación, objeto inexistente, página que desaparece,
// objetos y descripciones largos y los límites reales de V2 (40 componentes y 4.000 caracteres contando etiquetas).
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const dibujoTienda = require("../src/paneles/tiendaDibujo");
const deseos = require("../src/systems/tiendaDeseos");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const nuevoServidor = () => `g-admin-1360-${++n}`;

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
        message: { id: "msg-1360", flags: FLAG_V2, attachments: [], components: [] },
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

const sinObjetos = () => {
    db.prepare("DELETE FROM inventario").run();
    db.prepare("DELETE FROM mercado_ofertas").run();
    db.prepare("DELETE FROM tienda_deseos").run();
    db.prepare("DELETE FROM tienda").run();
    db.prepare("DELETE FROM objeto").run();
};

beforeEach(() => {
    sinObjetos();
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    jest.spyOn(dibujoTienda, "renderizarObjeto").mockResolvedValue(Buffer.from("png-objeto"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("🛒 Catálogo por filas", () => {
    test("sin objetos avisa y deja crear, ofertas, precios, códigos y vuelta", async () => {
        const g = nuevoServidor();
        const p = await pulsar("paneladmin_cat_home", { guildId: g });
        expect(texto(p)).not.toContain("Sección abierta");
        expect(texto(p)).toContain("No hay objetos. Crea uno con ➕.");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_cat_crear",
                "paneladmin_cat_oferta",
                "paneladmin_cat_precios",
                "paneladmin_cat_codigos",
                "paneladmin_cat_home",
                "paneladmin_home",
            ]),
        );
        expect(botones(p).find((b) => b.custom_id === "paneladmin_home").label).toBe("◀ Panel principal");
        expect(botones(p).some((b) => b.custom_id.startsWith("paneladmin_cat_ver_"))).toBe(false);
    });

    test("si falla el dibujo de la lista, sale el título en texto y las filas igual", async () => {
        const g = nuevoServidor();
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg caído"));
        crearObjeto("Sin cabecera");
        const p = await pulsar("paneladmin_cat_home", { guildId: g });
        expect(texto(p)).toContain("## 🛒 Catálogo de objetos");
        expect(texto(p)).toContain("Sin cabecera");
        expect(texto(p)).not.toContain("Sección abierta");
        expect(p.files).toBeUndefined();
    });

    test("lista paginada con Abrir ▸, precio, stock 0 y oferta; más de 4 objetos se reparten en páginas", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        const espada = crearObjeto("Espada del Alba", { descripcion: "Acero forjado.", tipo: "arma", rareza: "raro" });
        const pocion = crearObjeto("Poción roja", { descripcion: "Cura heridas.", tipo: "consumible", rareza: "común" });
        const corona = crearObjeto("Corona de musgo", { tipo: "rol", rareza: "legendario" });
        aLaVenta(espada, 1500, { stock: 4, descuento: 20, oferta_inicio: ahora - 60000, oferta_fin: ahora + 3600000 });
        aLaVenta(pocion, 20, { stock: null });
        aLaVenta(corona, 3000, { stock: 0 });
        for (let i = 0; i < 5; i++) aLaVenta(crearObjeto(`Objeto extra ${i}`), 10 + i, { stock: 1 });

        const vistas = await recorrer("paneladmin_cat_home", { guildId: g });
        expect(vistas.length).toBe(2);
        const todo = textoDe(vistas);
        expect(todo).toContain("Espada del Alba — 1500 🪙");
        expect(todo).toContain("Arma · Raro · Stock 4 · 🏷️ Oferta -20 %");
        expect(todo).toContain("Poción roja — 20 🪙");
        expect(todo).toContain("Stock ∞");
        expect(todo).toContain("Corona de musgo — 3000 🪙");
        expect(todo).toContain("❌ Agotado");
        expect(todo).toContain("Página 1/2");
        expect(todo).toContain("Página 2/2");
        for (const vista of vistas) {
            expect(botones(vista).find((b) => b.label === "Abrir ▸")).toBeDefined();
        }
        const enlaces = vistas.flatMap((p) =>
            botones(p)
                .map((b) => b.custom_id)
                .filter((id) => id.startsWith("paneladmin_cat_ver_")),
        );
        expect(new Set(enlaces).size).toBe(8);
        const fuera = await pulsar("paneladmin_cat_p_99", { guildId: g });
        expect(texto(fuera)).toContain("Página 2/2");
    });

    test("la ficha lleva el dibujo de objeto de la tienda, sus datos y los botones con vuelta a su página", async () => {
        const g = nuevoServidor();
        const ahora = Date.now();
        for (let i = 0; i < 4; i++) aLaVenta(crearObjeto(`Relleno ${i}`), 10, { stock: 1 });
        const id = crearObjeto("Espada del Alba", {
            descripcion: "Acero forjado en el bosque. +10 % de daño en retos.",
            tipo: "arma",
            categoria: "armas",
            rareza: "raro",
            unico: 1,
            efecto: "mensaje:Bien",
            imagen: "https://ejemplo.invalida/espada.png",
        });
        const tiendaId = aLaVenta(id, 1500, { stock: 4, descuento: 20, oferta_inicio: ahora - 60000, oferta_fin: ahora + 3600000 });

        const lista = await pulsar("paneladmin_cat_home", { guildId: g });
        const pagina2 = await pulsar(siguientePagina(lista), { guildId: g });
        const abrir = botones(pagina2).find((b) => b.custom_id === `paneladmin_cat_ver_${id}`);
        expect(abrir.label).toBe("Abrir ▸");
        const ficha = await pulsar(abrir.custom_id, { guildId: g });
        const t = texto(ficha);
        expect(t).toContain("### ⚔️ Espada del Alba");
        expect(t).toContain(`Objeto #${id} · Arma · Raro · categoría armas · único`);
        expect(t).toContain("Acero forjado en el bosque.");
        expect(t).toContain("🏷️ Oferta -20 %");
        expect(t).toContain("**📦 Stock:** 4");
        expect(t).toContain("**✨ Efecto:** mensaje:Bien");
        expect(t).toContain("**🛒 Estado:** a la venta en /tienda");
        expect(t).toContain("https://ejemplo.invalida/espada.png");
        expect(dibujoTienda.renderizarObjeto).toHaveBeenCalledWith(
            expect.objectContaining({ tipo: "arma", rareza: "raro", nombre: "Espada del Alba" }),
        );
        expect(ficha.files?.[0]?.name).toMatch(/^tienda-objeto-[a-f0-9]{12}\.png$/);
        expect(ids(ficha)).toEqual(
            expect.arrayContaining([
                `paneladmin_cat_editar_${id}`,
                `paneladmin_cat_vender_${id}`,
                `paneladmin_cat_quitar_${id}`,
                `paneladmin_cat_eliminar_${id}`,
                `paneladmin_cat_oferta_obj_${id}`,
                "paneladmin_cat_p_1",
            ]),
        );
        // La fila está en la página 2 de la lista (5 objetos, 4 por página).
        expect(botones(ficha).find((b) => b.custom_id === "paneladmin_cat_p_1").label).toBe("◀ Catálogo");
        // Guardar / volver a la página donde estaba el objeto.
        const vuelta = await pulsar("paneladmin_cat_p_1", { guildId: g });
        expect(ids(vuelta)).toContain(`paneladmin_cat_ver_${id}`);
        expect(tiendaId).toBeGreaterThan(0);
    });

    test("si falla el dibujo, la ficha se ve igual en texto y sin adjunto", async () => {
        const g = nuevoServidor();
        dibujoTienda.renderizarObjeto.mockRejectedValue(new Error("resvg caído"));
        const id = crearObjeto("Amuleto", { descripcion: "Trae suerte.", tipo: "consumible", rareza: "raro", efecto: "monedas:50" });
        aLaVenta(id, 75, { stock: 0 });
        const ficha = await pulsar(`paneladmin_cat_ver_${id}`, { guildId: g });
        const t = texto(ficha);
        expect(t).toContain("## 🎟️ Amuleto");
        expect(t).toContain("Trae suerte.");
        expect(t).toContain(`Objeto #${id}`);
        expect(t).toContain("**📦 Stock:** 0 · ❌ Agotado");
        expect(t).toContain("**🛒 Estado:** a la venta en /tienda");
        expect(ficha.files).toBeUndefined();
        expect(JSON.stringify(ficha.components[0].toJSON())).not.toContain('"type":12');
        expect(ids(ficha)).toContain(`paneladmin_cat_eliminar_${id}`);
    });

    test("objetos y descripciones largos se paginan sin recortarse y caben en 40/4.000", async () => {
        const g = nuevoServidor();
        const nombre = "Objeto " + "larguísimo ".repeat(8);
        const descripcion = "INICIO " + "palabra ".repeat(420) + " FIN";
        const id = crearObjeto(nombre.slice(0, 100), { descripcion, tipo: "consumible", rareza: "raro" });
        aLaVenta(id, 100, { stock: 1 });
        for (let i = 0; i < 4; i++) aLaVenta(crearObjeto(`Largo ${i} ` + "x".repeat(80)), 999, { stock: 1 });
        const lista = await recorrer("paneladmin_cat_home", { guildId: g });
        for (const p of lista) comprobarV2(p);
        const fichaVistas = await recorrer(`paneladmin_cat_ver_${id}`, { guildId: g });
        expect(fichaVistas.length).toBeGreaterThan(1);
        for (const p of fichaVistas) comprobarV2(p);
        expect(textoDe(fichaVistas)).toContain("INICIO");
        expect(textoDe(fichaVistas)).toContain("FIN");
        expect(textoDe(fichaVistas)).toContain("Página 1/2");
    });
});

describe("🛒 Ficha: crear, editar, vender, quitar y eliminar", () => {
    test("crear valida, guarda con auditoría y vuelve a la ficha del objeto nuevo", async () => {
        const g = nuevoServidor();
        const mal = await formulario(
            "paneladmin_cat_crear_modal",
            { nombre: "X", descripcion: "x", tipo: "arma", extra: "" },
            { guildId: g },
        );
        expect(texto(mal)).toContain("❌ El tipo tiene que ser");
        expect(ids(mal)).toContain("paneladmin_cat_p_0");

        const ok = await formulario(
            "paneladmin_cat_crear_modal",
            { nombre: "Poción", descripcion: "cura", tipo: "consumible", extra: "monedas:50" },
            { guildId: g },
        );
        const obj = db.prepare("SELECT * FROM objeto WHERE nombre = 'Poción'").get();
        expect(obj).toMatchObject({ tipo: "consumible", efecto: "monedas:50" });
        expect(texto(ok)).toContain(`Poción** creado`);
        expect(texto(ok)).toContain("### 🎟️ Poción");
        expect(ids(ok)).toContain(`paneladmin_cat_editar_${obj.id}`);
        expect(auditoria(g, "objeto.create")).toBe(1);
    });

    test("editar desde la ficha abre el mismo modal con su id y vuelve a la ficha con el aviso", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Reliquia", { rareza: "común" });
        const modal = await abrirModal(`paneladmin_cat_editar_${id}`, { guildId: g });
        expect(modal.data.custom_id).toBe("paneladmin_cat_editar_modal");
        expect(JSON.stringify(modal.toJSON().components)).toContain(String(id));
        const p = await formulario("paneladmin_cat_editar_modal", { id: String(id), campo: "rareza", valor: "épico" }, { guildId: g });
        expect(db.prepare("SELECT rareza FROM objeto WHERE id = ?").get(id).rareza).toBe("épico");
        expect(texto(p)).toContain("rareza actualizado");
        expect(texto(p)).toContain("Épico");
        expect(auditoria(g, "objeto.edit")).toBe(1);
    });

    test("vender y quitar abren sus modales con el id, auditan y vuelven a la ficha; avisa a seguidores", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Mapa");
        const modalVender = await abrirModal(`paneladmin_cat_vender_${id}`, { guildId: g });
        expect(modalVender.data.custom_id).toBe("paneladmin_cat_vender_modal");
        const vendido = await formulario("paneladmin_cat_vender_modal", { id: String(id), precio: "90", stock: "3" }, { guildId: g });
        expect(db.prepare("SELECT precio, stock FROM tienda WHERE objetoId = ?").get(id)).toEqual({ precio: 90, stock: 3 });
        expect(texto(vendido)).toContain("a la venta por 90 🪙");
        expect(texto(vendido)).toContain("**📦 Stock:** 3");
        expect(auditoria(g, "tienda.item.add")).toBe(1);

        const seguidor = "777777777777777777";
        deseos.alternar(seguidor, db.prepare("SELECT id FROM tienda WHERE objetoId = ?").get(id).id);
        const modalEditarVenta = await abrirModal(`paneladmin_cat_vender_${id}`, { guildId: g });
        expect(modalEditarVenta.data.custom_id).toBe("paneladmin_cat_vender_modal");
        const client = interaccion({ guildId: g }).client;
        const dms = [];
        client.users.fetch = async (uid) => ({ id: uid, send: async (p) => dms.push(p) });
        const rebajado = await formulario(
            "paneladmin_cat_vender_modal",
            { id: String(id), precio: "50", stock: "3" },
            { guildId: g, client },
        );
        expect(texto(rebajado)).toContain("a la venta por 50 🪙");
        expect(dms.length).toBeGreaterThan(0);
        expect(auditoria(g, "tienda.item.edit")).toBe(1);

        const modalQuitar = await abrirModal(`paneladmin_cat_quitar_${id}`, { guildId: g });
        expect(modalQuitar.data.custom_id).toBe("paneladmin_cat_quitar_modal");
        const quitado = await formulario("paneladmin_cat_quitar_modal", { id: String(id) }, { guildId: g });
        expect(db.prepare("SELECT 1 FROM tienda WHERE objetoId = ?").get(id)).toBeUndefined();
        expect(texto(quitado)).toContain("ya no está a la venta");
        expect(auditoria(g, "tienda.item.remove")).toBe(1);
        expect(ids(quitado)).toContain(`paneladmin_cat_editar_${id}`);
    });

    test("eliminar pide confirmación, borra con auditoría y vuelve a la página donde estaba", async () => {
        const g = nuevoServidor();
        const idsObjetos = [];
        for (let i = 0; i < 5; i++) idsObjetos.push(crearObjeto(`Objeto ${i}`));
        const ultimoId = idsObjetos.at(-1); // página 2, único objeto
        const confirmar = await pulsar(`paneladmin_cat_eliminar_${ultimoId}`, { guildId: g });
        expect(texto(confirmar)).toContain("¿Eliminar el objeto?");
        expect(texto(confirmar)).toContain(`Objeto ${4}`);
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining([`paneladmin_cat_eliminarok_${ultimoId}`, `paneladmin_cat_eliminarno_${ultimoId}`]),
        );
        expect(auditoria(g, "objeto.delete")).toBe(0);
        const cancelar = await pulsar(`paneladmin_cat_eliminarno_${ultimoId}`, { guildId: g });
        expect(texto(cancelar)).toContain(`Objeto ${4}`);
        expect(db.prepare("SELECT 1 FROM objeto WHERE id = ?").get(ultimoId)).toBeDefined();

        const hecho = await pulsar(`paneladmin_cat_eliminarok_${ultimoId}`, { guildId: g });
        expect(db.prepare("SELECT 1 FROM objeto WHERE id = ?").get(ultimoId)).toBeUndefined();
        expect(texto(hecho)).toContain("🗑️ Objeto **Objeto 4** eliminado.");
        expect(ids(hecho)).toEqual(expect.arrayContaining(["paneladmin_cat_crear", "paneladmin_home"]));
        expect(ids(hecho)).not.toContain(`paneladmin_cat_editar_${ultimoId}`);
        // Página 2 desaparece: la lista queda en una sola página con los otros cuatro.
        expect(texto(hecho)).not.toContain("Página 2/2");
        expect(texto(hecho)).not.toContain("Página 1/2");
        expect(texto(hecho)).toContain("Objeto 3");
        expect(auditoria(g, "objeto.delete")).toBe(1);

        const otraVez = await pulsar(`paneladmin_cat_eliminarok_${ultimoId}`, { guildId: g });
        expect(texto(otraVez)).toContain("ya no existe");
        expect(auditoria(g, "objeto.delete")).toBe(1);
        expect(ids(otraVez)).toContain("paneladmin_cat_p_0");
    });

    test("eliminar bloqueado avisa sin borrar ni auditar y deja volver a la ficha", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Guardado");
        aLaVenta(id, 100);
        const p = await pulsar(`paneladmin_cat_eliminarok_${id}`, { guildId: g });
        expect(texto(p)).toContain("No se puede eliminar");
        expect(texto(p)).toContain("está a la venta");
        expect(db.prepare("SELECT 1 FROM objeto WHERE id = ?").get(id)).toBeDefined();
        expect(auditoria(g, "objeto.delete")).toBe(0);
        expect(ids(p)).toContain(`paneladmin_cat_ver_${id}`);

        const ocupa = crearObjeto("En inventario");
        db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run("alguien", ocupa);
        const p2 = await pulsar(`paneladmin_cat_eliminarok_${ocupa}`, { guildId: g });
        expect(texto(p2)).toContain("alguien lo tiene en su inventario");
        expect(db.prepare("SELECT 1 FROM objeto WHERE id = ?").get(ocupa)).toBeDefined();
        expect(auditoria(g, "objeto.delete")).toBe(0);
    });

    test("un objeto que ya no existe avisa con vuelta al catálogo al abrir su ficha o usar un botón viejo", async () => {
        const g = nuevoServidor();
        for (const id of ["paneladmin_cat_ver_999999", "paneladmin_cat_eliminar_999999", "paneladmin_cat_editar_999999"]) {
            const p = await pulsar(id, { guildId: g });
            expect(texto(p)).toContain("ya no existe");
            expect(ids(p)).toContain("paneladmin_cat_p_0");
        }
        const modal = await formulario("paneladmin_cat_editar_modal", { id: "999999", campo: "rareza", valor: "raro" }, { guildId: g });
        expect(texto(modal)).toContain("No existe un objeto con ese ID.");
        expect(ids(modal)).toContain("paneladmin_cat_p_0");
    });

    test("pulsar dos veces seguidas una página, la ficha o una confirmación deja pantallas válidas y no audita de más", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Doble");
        const a = await pulsar(`paneladmin_cat_ver_${id}`, { guildId: g });
        const b = await pulsar(`paneladmin_cat_ver_${id}`, { guildId: g });
        expect(texto(a)).toContain("### 🎟️ Doble");
        expect(texto(b)).toContain("### 🎟️ Doble");
        const p1 = await pulsar("paneladmin_cat_home", { guildId: g });
        const p2 = await pulsar("paneladmin_cat_home", { guildId: g });
        expect(texto(p1)).toBe(texto(p2));
        const c1 = await pulsar(`paneladmin_cat_eliminar_${id}`, { guildId: g });
        const c2 = await pulsar(`paneladmin_cat_eliminar_${id}`, { guildId: g });
        expect(texto(c1)).toBe(texto(c2));
        expect(auditoria(g, "objeto.delete")).toBe(0);
    });
});

describe("🛒 Catálogo: ids de siempre, mensajes viejos y permisos", () => {
    test("los botones y formularios de siempre siguen funcionando y pintan en V2", async () => {
        const g = nuevoServidor();
        const modalCrear = await abrirModal("paneladmin_cat_crear", { guildId: g });
        expect(modalCrear.data.custom_id).toBe("paneladmin_cat_crear_modal");
        const modalEditar = await abrirModal("paneladmin_cat_editar", { guildId: g });
        expect(modalEditar.data.custom_id).toBe("paneladmin_cat_editar_modal");
        const modalVender = await abrirModal("paneladmin_cat_vender", { guildId: g });
        expect(modalVender.data.custom_id).toBe("paneladmin_cat_vender_modal");
        const modalQuitar = await abrirModal("paneladmin_cat_quitar", { guildId: g });
        expect(modalQuitar.data.custom_id).toBe("paneladmin_cat_quitar_modal");
        const modalEliminar = await abrirModal("paneladmin_cat_eliminar", { guildId: g });
        expect(modalEliminar.data.custom_id).toBe("paneladmin_cat_eliminar_modal");

        const id = crearObjeto("Antiguo");
        const editado = await formulario("paneladmin_cat_editar_modal", { id: String(id), campo: "rareza", valor: "raro" }, { guildId: g });
        expect(texto(editado)).toContain("rareza actualizado");
        const vendido = await formulario("paneladmin_cat_vender_modal", { id: String(id), precio: "80", stock: "" }, { guildId: g });
        expect(db.prepare("SELECT precio, stock FROM tienda WHERE objetoId = ?").get(id)).toEqual({ precio: 80, stock: null });
        expect(texto(vendido)).toContain("a la venta por 80 🪙");
        const bloqueado = await formulario("paneladmin_cat_eliminar_modal", { id: String(id) }, { guildId: g });
        expect(texto(bloqueado)).toContain("está a la venta");
        await formulario("paneladmin_cat_quitar_modal", { id: String(id) }, { guildId: g });
        const eliminado = await formulario("paneladmin_cat_eliminar_modal", { id: String(id) }, { guildId: g });
        expect(texto(eliminado)).toContain("eliminado");
        expect(db.prepare("SELECT 1 FROM objeto WHERE id = ?").get(id)).toBeUndefined();
    });

    test("un mensaje anterior al cambio con su página de siempre pasa a V2 y sigue funcionando", async () => {
        const g = nuevoServidor();
        const creados = [];
        for (let i = 0; i < 5; i++) creados.push(crearObjeto(`Viejo ${i}`));
        const viejo = { id: "msg-viejo-1360", flags: 0, content: "Panel antiguo", embeds: [{ data: { title: "Viejo" } }] };
        const p = await pulsar("paneladmin_cat_pag_2", { guildId: g, message: viejo });
        expect(texto(p)).toContain("Viejo 4");
        expect(texto(p)).not.toContain("Sección abierta");
        expect(ids(p)).toContain(`paneladmin_cat_ver_${creados.at(-1)}`);
    });

    test("sin permiso de admin no se abre ni se ejecuta ninguna acción", async () => {
        const g = nuevoServidor();
        const id = crearObjeto("Protegido");
        for (const customId of [
            "paneladmin_cat_home",
            `paneladmin_cat_ver_${id}`,
            `paneladmin_cat_eliminarok_${id}`,
            "paneladmin_cat_crear",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
        const modal = interaccion({
            customId: "paneladmin_cat_eliminar_modal",
            guildId: g,
            admin: false,
            fields: campos({ id: String(id) }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        expect(db.prepare("SELECT 1 FROM objeto WHERE id = ?").get(id)).toBeDefined();
    });
});
