// 🤝 Préstamos en secciones (#1324): la portada con el préstamo del Duende y «Devolver», la lista entre jugadores
// por filas con «Abrir ▸», la cabecera dibujada, la respuesta antes de dibujar, el respaldo sin imagen, la
// conversión de los mensajes publicados, la propiedad y que devolver desde los dos sitios cobre una sola vez.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const prestamos = require("../src/systems/prestamosJugadores");
const prestamosDuende = require("../src/systems/prestamos");
const comando = require("../src/commands/economia/prestamo");
const perfilDinero = require("../src/perfil/dinero");
const economia = require("../src/paneles/economia");
const dibujo = require("../src/paneles/tiendaDibujo");
const { pantallaPortadaPrestamos, pantallaPrestamos } = require("../src/paneles/prestamosJugadores");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids, texto, botones, panel } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-prestamos-portada";
const AHORA = 1_800_000_000_000;
const DIA = prestamos.DIA_MS;
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

const nuevoUsuario = (banco = 10000, efectivo = 0) => {
    const id = `pp-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET saldo = ?, enMano = ? WHERE userId = ?").run(banco, efectivo, id);
    return id;
};

const proponer = (prestamista, prestatario, extra = {}) =>
    prestamos.proponer({ guildId: G, prestamista, prestatario, cantidad: 1000, interes: 10, dias: 7, ...extra }, AHORA);

const activo = (prestamista, prestatario, extra = {}) => {
    const p = proponer(prestamista, prestatario, extra).prestamo;
    expect(prestamos.aceptar(p.id, prestatario, AHORA + 1).ok).toBe(true);
    return prestamos.obtener(p.id);
};

const devuelto = (prestamista, prestatario) => {
    const p = activo(prestamista, prestatario);
    db.prepare("UPDATE prestamos_jugadores SET estado = 'devuelto', pagado = total, cerrado_en = ? WHERE id = ?").run(AHORA + 2, p.id);
    return prestamos.obtener(p.id);
};

const darPrestamoDuende = (userId) => {
    expect(prestamosDuende.aceptar(userId, 1000, G, AHORA).ok).toBe(true);
    return prestamosDuende.abierto(userId);
};

const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    client: {},
    message: {
        id: `msg-${++n}`,
        content: "",
        embeds: [{ data: { title: "Panel antiguo de préstamos", description: "en embed" } }],
        interaction: { user: { id: userId } },
    },
    isButton: () => true,
    values: [],
    fields: { getTextInputValue: () => "" },
    reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
    update: jest.fn(async () => {}),
    deferReply: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => {}),
    showModal: jest.fn(async () => {}),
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

const editado = (i) => {
    expect(i.editReply).toHaveBeenCalledTimes(1);
    return i.editReply.mock.calls[0][0];
};

beforeEach(() => {
    limpiarCachesImagen();
    db.prepare("DELETE FROM prestamos_jugadores").run();
    db.prepare("DELETE FROM prestamos_duende").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'pp-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'pp-%'").run();
    db.prepare("DELETE FROM preferencias_dm WHERE userId LIKE 'pp-%'").run();
});

afterEach(() => jest.restoreAllMocks());

beforeEach(sinAnimacionTienda);

test("sin préstamos la portada avisa de las dos secciones y no enseña Devolver", () => {
    const ana = nuevoUsuario();
    const payload = pantallaPortadaPrestamos(ana);
    comprobarV2(payload);
    const t = texto(payload);
    expect(t).toContain("🗂️ Secciones");
    expect(t).toContain("🧙 Préstamo del Duende");
    expect(t).toContain("No tienes ningún préstamo del Duende.");
    expect(t).toContain("🤝 Entre jugadores");
    expect(t).toContain("No tienes préstamos entre jugadores.");
    expect(ids(payload)).toEqual(["prest_entre"]);
});

test("la portada enseña el préstamo del Duende con Devolver y el resumen de los de jugadores", () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    darPrestamoDuende(ana);
    proponer(luis, ana);
    const payload = pantallaPortadaPrestamos(ana);
    comprobarV2(payload);
    const t = texto(payload);
    expect(t).toContain("Debes **1100** 🪙");
    expect(t).toContain("vence");
    expect(t).toContain("1 recibido · 0 dados · 1 propuesta pendiente");
    expect(ids(payload)).toEqual(expect.arrayContaining(["prest_entre", "prest_devolver"]));
    const devolver = botones(payload).find((b) => b.custom_id === "prest_devolver");
    expect(devolver.label).toBe("Devolver");
    expect(devolver.style).toBe(3);
});

test("Entre jugadores lista por filas con Abrir, estados y volver a Secciones", () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const propuesta = proponer(luis, ana).prestamo;
    const abierto = activo(ana, luis);
    const cerrado = devuelto(ana, luis);
    const payload = pantallaPrestamos(ana);
    comprobarV2(payload);
    const t = texto(payload);
    expect(t).toContain("### 🤝 Entre jugadores");
    expect(t).toContain(`### #${propuesta.id} · De <@${luis}>`);
    expect(t).toContain(`### #${abierto.id} · A <@${luis}>`);
    expect(t).toContain(`### #${cerrado.id} · A <@${luis}>`);
    expect(t).toContain("📨 propuesto · caduca");
    expect(t).toContain("🟢 activo");
    expect(t).toContain("✅ devuelto");
    expect(t).toContain("faltan **1100** 🪙");
    const listaIds = ids(payload);
    expect(listaIds).toEqual(
        expect.arrayContaining([
            "prest_portada",
            "prest_info",
            `prest_ver_${propuesta.id}`,
            `prest_ver_${abierto.id}`,
            `prest_ver_${cerrado.id}`,
        ]),
    );
    const abrir = botones(payload).filter((b) => b.label === "Abrir ▸");
    expect(abrir).toHaveLength(3);
    expect(botones(payload).find((b) => b.custom_id === "prest_portada").label).toBe("◀ Secciones");
});

test("Entre jugadores pagina de cuatro en cuatro y sin préstamos enseña su aviso", () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    for (let k = 0; k < 5; k++) expect(proponer(luis, ana).ok).toBe(true);
    const p0 = pantallaPrestamos(ana, "", 0);
    const p1 = pantallaPrestamos(ana, "", 1);
    comprobarV2(p0);
    comprobarV2(p1);
    expect(ids(p0).filter((x) => x.startsWith("prest_ver_"))).toHaveLength(4);
    expect(ids(p1).filter((x) => x.startsWith("prest_ver_"))).toHaveLength(1);
    expect(texto(p1)).toContain("página 2 de 2");
    expect(ids(p0)).toContain("prest_pag_1");
    const vacio = pantallaPrestamos("pp-vacio");
    comprobarV2(vacio);
    expect(texto(vacio)).toContain("No tienes préstamos entre jugadores");
});

test("/prestamo ver y abrir una sección responden antes de dibujar y envían la cabecera", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    proponer(luis, ana);
    const orden = [];
    jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        return Buffer.from("89504e470d0a1a0a", "hex");
    });
    const i = interaccion(ana, "prestamo", {
        isButton: () => false,
        guild: { id: G, name: "Bosque Encantado" },
        options: { getSubcommand: () => "ver" },
    });
    i.deferReply.mockImplementation(async () => {
        orden.push("defer");
    });
    await comando.run(null, i);
    expect(orden).toEqual(["defer", "dibujo"]);
    expect(i.deferReply.mock.calls[0][0].flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(i.reply).not.toHaveBeenCalled();
    const payload = editado(i);
    comprobarV2(payload, { edicion: true });
    expect(payload.flags & EPHEMERAL).toBe(0);
    expect(payload.files).toHaveLength(1);
    expect(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v))).toContain('"type":12');
    expect(texto(payload)).toContain("🗂️ Secciones");
    expect(ids(payload)).toContain("prest_entre");

    const abrir = interaccion(ana, "prest_entre", { guild: { id: G, name: "Bosque Encantado" } });
    abrir.deferUpdate.mockImplementation(async () => {
        orden.push("defer");
    });
    await comando.handleButton(null, abrir);
    expect(abrir.deferUpdate).toHaveBeenCalledTimes(1);
    expect(abrir.update).not.toHaveBeenCalled();
    const lista = editado(abrir);
    comprobarV2(lista, { edicion: true });
    expect(lista.files).toHaveLength(1);
    expect(texto(lista)).toContain(`### #`);
    expect(ids(lista)).toContain("prest_portada");
});

test("si falla el dibujo, la portada y la lista salen sin imagen con todo el texto", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    proponer(luis, ana);
    const orden = [];
    jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        throw new Error("sin fuente");
    });
    const ver = interaccion(ana, "prestamo", {
        isButton: () => false,
        guild: { id: G, name: "Bosque Encantado" },
        options: { getSubcommand: () => "ver" },
    });
    ver.deferReply.mockImplementation(async () => {
        orden.push("defer");
    });
    await comando.run(null, ver);
    expect(orden).toEqual(["defer", "dibujo"]);
    const portada = editado(ver);
    comprobarV2(portada, { edicion: true });
    expect(portada.files).toBeUndefined();
    expect(texto(portada)).toContain("## PRÉSTAMOS");
    expect(texto(portada)).toContain("🗂️ Secciones");

    const lista = interaccion(ana, "prest_entre", { guild: { id: G, name: "Bosque Encantado" } });
    await comando.handleButton(null, lista);
    const sinImagen = editado(lista);
    comprobarV2(sinImagen, { edicion: true });
    expect(sinImagen.files).toBeUndefined();
    expect(texto(sinImagen)).toContain("## PRÉSTAMOS");
    expect(texto(sinImagen)).toContain("### 🤝 Entre jugadores");
    expect(texto(sinImagen)).toContain(`### #`);
});

test("los botones publicados antes convierten el mensaje a la pantalla nueva", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const propuesta = proponer(luis, ana).prestamo;
    const inicio = interaccion(ana, "prest_inicio");
    await comando.handleButton(null, inicio);
    expect(inicio.deferUpdate).toHaveBeenCalledTimes(1);
    const lista = editado(inicio);
    comprobarV2(lista, { edicion: true });
    expect(texto(lista)).toContain("### 🤝 Entre jugadores");
    expect(texto(lista)).toContain(`### #${propuesta.id} · De <@${luis}>`);

    const pag = interaccion(ana, "prest_pag_0");
    await comando.handleButton(null, pag);
    comprobarV2(editado(pag), { edicion: true });

    const sel = interaccion(ana, "prest_sel", { values: [String(propuesta.id)] });
    await comando.handleSelect(null, sel);
    const ficha = sel.editReply.mock.calls[0][0];
    comprobarV2(ficha, { edicion: true });
    expect(texto(ficha)).toContain("### 💰 Cantidades");
    expect(ids(ficha)).toContain(`prest_aceptar_${propuesta.id}`);

    const portada = interaccion(ana, "prest_portada");
    await comando.handleButton(null, portada);
    comprobarV2(editado(portada), { edicion: true });
    expect(texto(editado(portada))).toContain("🗂️ Secciones");

    const ver = interaccion(ana, `prest_ver_${propuesta.id}`);
    await comando.handleButton(null, ver);
    comprobarV2(editado(ver), { edicion: true });
    expect(texto(editado(ver))).toContain("### 💰 Cantidades");

    const info = interaccion(ana, "prest_info");
    await comando.handleButton(null, info);
    expect(info.reply).toHaveBeenCalledTimes(1);
    const explicacion = info.reply.mock.calls[0][0];
    comprobarV2(explicacion);
    expect(explicacion.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(explicacion)).toContain("Cómo funcionan los préstamos");

    const rechaza = jest.fn(async () => {
        throw new Error("Discord: Components V2 no se puede editar en este mensaje");
    });
    const viejo = interaccion(ana, "prest_inicio", { editReply: rechaza });
    await comando.handleButton(null, viejo);
    expect(viejo.followUp).toHaveBeenCalledTimes(1);
    const privado = viejo.followUp.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain("### 🤝 Entre jugadores");
});

test("Devolver desde la portada cobra una sola vez aunque se pulse dos veces", async () => {
    const ana = nuevoUsuario(10000, 100);
    darPrestamoDuende(ana);
    expect(dinero.efectivo(ana)).toBe(1100);
    const i1 = interaccion(ana, "prest_devolver");
    const i2 = interaccion(ana, "prest_devolver");
    await Promise.all([comando.handleButton(null, i1), comando.handleButton(null, i2)]);
    expect(dinero.efectivo(ana)).toBe(0);
    expect(prestamosDuende.abierto(ana)).toBeNull();
    expect(db.prepare("SELECT estado FROM prestamos_duende WHERE userId = ?").pluck().get(ana)).toBe("devuelto");
    const textos = [texto(editado(i1)), texto(editado(i2))];
    expect(textos.filter((t) => t.includes("Has devuelto el préstamo del Duende"))).toHaveLength(1);
    expect(textos.some((t) => t.includes("No tienes ningún préstamo del Duende"))).toBe(true);
    expect(textos.every((t) => !t.includes("prest_devolver"))).toBe(true);
});

test("otra persona no puede usar Devolver ni el resto de botones de la portada", async () => {
    const ana = nuevoUsuario(10000, 0);
    const luis = nuevoUsuario();
    darPrestamoDuende(ana);
    const ajeno = interaccion(luis, "prest_devolver", { message: { interaction: { user: { id: ana } } } });
    await comando.handleButton(null, ajeno);
    expect(ajeno.reply).toHaveBeenCalledTimes(1);
    expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió este mensaje/);
    expect(ajeno.deferUpdate).not.toHaveBeenCalled();
    expect(prestamosDuende.abierto(ana)).not.toBeNull();
    expect(dinero.efectivo(ana)).toBe(1000);

    const abrirAjena = interaccion(luis, "prest_entre", { message: { interaction: { user: { id: ana } } } });
    await comando.handleButton(null, abrirAjena);
    expect(abrirAjena.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió este mensaje/);
    expect(abrirAjena.deferUpdate).not.toHaveBeenCalled();
});

test("Devolver desde /prestamo y desde /perfil cobra una sola vez", async () => {
    const ana = nuevoUsuario(10000, 100);
    darPrestamoDuende(ana);
    jest.spyOn(economia, "buildEconomia").mockReturnValue({ flags: FLAG_V2, components: [] });
    const dePrestamo = interaccion(ana, "prest_devolver");
    const dePerfil = interaccion(ana, "dinero_prestamo_devolver");
    await Promise.all([comando.handleButton(null, dePrestamo), perfilDinero.handleButton(null, dePerfil)]);
    expect(dinero.efectivo(ana)).toBe(0);
    expect(prestamosDuende.abierto(ana)).toBeNull();
    expect(db.prepare("SELECT estado FROM prestamos_duende WHERE userId = ?").pluck().get(ana)).toBe("devuelto");
    const movimientos = dinero.movimientos(ana, { tipo: "prestamo" }).filas;
    expect(movimientos.filter((m) => /Devolución del préstamo/.test(m.descripcion))).toHaveLength(1);
    const salidaPrestamo = texto(editado(dePrestamo));
    expect(salidaPrestamo.includes("Has devuelto el préstamo del Duende") || salidaPrestamo.includes("No tienes ningún préstamo")).toBe(
        true,
    );
    expect(dePerfil.reply).toHaveBeenCalledTimes(1);
    expect(dePerfil.reply.mock.calls[0][0].content).toMatch(/No tienes ningún préstamo del Duende/);
});

test("Devolver sin efectivo suficiente avisa y deja el préstamo abierto", async () => {
    const ana = nuevoUsuario(10000, 0);
    darPrestamoDuende(ana);
    dinero.cobrar(ana, 1000);
    const i = interaccion(ana, "prest_devolver");
    await comando.handleButton(null, i);
    const payload = editado(i);
    comprobarV2(payload, { edicion: true });
    expect(texto(payload)).toContain("te faltan");
    expect(ids(payload)).toContain("prest_devolver");
    expect(prestamosDuende.abierto(ana)).not.toBeNull();
});

test("datos de antes del cambio se ven sin romper en la lista y la portada", () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const insertar = db.prepare(
        `INSERT INTO prestamos_jugadores
         (guildId, prestamista, prestatario, cantidad, interes_pct, total, pagado, plazo_dias, estado, creado_en,
          aceptado_en, vence_en, cerrado_en, avisado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    );
    const raro = "pp-" + "x".repeat(70);
    insertar.run(G, luis, ana, 500, 0, 500, 0, 7, "rechazado", AHORA, null, null, AHORA);
    insertar.run(G, raro, ana, 2000, 50, 3000, 3000, 30, "devuelto", AHORA, AHORA, AHORA + DIA, AHORA + 2 * DIA);
    insertar.run(G, ana, raro, 100, 10, 110, 0, 1, "deuda", AHORA - 3 * DIA, AHORA - 3 * DIA, AHORA - 2 * DIA, null);
    const lista = pantallaPrestamos(ana);
    comprobarV2(lista);
    expect(texto(lista)).toContain("✅ devuelto");
    expect(texto(lista)).toContain("🔴 en deuda");
    const portada = pantallaPortadaPrestamos(ana);
    comprobarV2(portada);
    expect(texto(portada)).toContain("🤝 Entre jugadores");
});

test("con la página llena y nombres largos la portada y la lista con imagen caben en los límites", async () => {
    const ana = nuevoUsuario();
    darPrestamoDuende(ana);
    const largo = "pp-" + "x".repeat(70);
    const insertar = db.prepare(
        `INSERT INTO prestamos_jugadores
         (guildId, prestamista, prestatario, cantidad, interes_pct, total, pagado, plazo_dias, estado, creado_en,
          aceptado_en, vence_en, cerrado_en, avisado)
         VALUES (?, ?, ?, 999999, 50, 1499999, 0, 30, ?, ?, ?, ?, NULL, 0)`,
    );
    for (let k = 0; k < 6; k++) insertar.run(G, `${largo}-${k}`, ana, "deuda", AHORA, AHORA, AHORA + DIA);
    for (let k = 0; k < 6; k++) insertar.run(G, ana, `${largo}-dado-${k}`, "activo", AHORA, AHORA, AHORA + DIA);
    for (let k = 0; k < 3; k++) insertar.run(G, ana, `${largo}-cerrado-${k}`, "devuelto", AHORA, AHORA, AHORA + DIA);
    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("89504e470d0a1a0a", "hex"));
    const { prepararImagen } = require("../src/paneles/perfil/imagen");
    const interaccionMuestra = { guild: { id: G, name: "Bosque" }, user: { id: ana } };
    for (const payload of [
        pantallaPortadaPrestamos(ana, "❌ Un aviso de error bastante largo. ".repeat(20)),
        pantallaPrestamos(ana, "❌ Un aviso de error bastante largo. ".repeat(20), 0),
        pantallaPrestamos(ana, "❌ Un aviso de error bastante largo. ".repeat(20), 2),
    ]) {
        const preparado = await prepararImagen(interaccionMuestra, payload);
        const final = preparado.conImagen ? preparado.payload : preparado.fallback ? preparado.fallback() : payload;
        comprobarV2(final);
    }
    expect(panel(pantallaPortadaPrestamos(ana)).hijos.some((c) => c.type === 9)).toBe(true);
});
