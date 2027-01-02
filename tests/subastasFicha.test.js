// 🔨 Ficha de subasta con el lote dibujado (#1323): objeto dibujado con LOTE #N, puja, mínima, cierre y vendedor
// (abierta, sin pujas, cerrada, desierta y cancelada), respuesta antes de dibujar y respaldo sin imagen, pujar sobre
// cerrada sin cobrar, doble clic y otra persona, casos raros (nombres largos, emojis, menciones, objeto borrado,
// subastas antiguas, vendedor fuera del servidor), adjuntos que no quedan colgando y elegir objeto al mismo estilo con
// sus límites de Components V2.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const subastas = require("../src/systems/subastas");
const comando = require("../src/commands/economia/subastas");
const paneles = require("../src/paneles/subastas");
const dibujo = require("../src/paneles/tiendaDibujo");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-subastas-ficha-1323";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

const usuario = (efectivo = 50000) => {
    const id = `svf-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = 0, negro = 0 WHERE userId = ?").run(efectivo, id);
    return id;
};
const objeto = (nombre, extra = {}) =>
    db
        .prepare("INSERT INTO objeto (nombre, descripcion, tipo, rareza, imagen) VALUES (?, ?, ?, ?, ?)")
        .run(nombre, extra.descripcion ?? "Una descripción del objeto", extra.tipo ?? "arma", extra.rareza ?? "raro", extra.imagen ?? null)
        .lastInsertRowid;
const dar = (userId, objetoId) =>
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(userId, objetoId);
const crear = (vendedor, extra = {}) => {
    const objetoId = extra.objetoId ?? objeto(extra.nombre ?? `Objeto ${++n}`, extra);
    dar(vendedor, objetoId);
    const r = subastas.crear({ guildId: G, userId: vendedor, objetoId, precio: 100, incremento: 10, horas: 24, ...extra });
    if (!r.ok) throw new Error(r.motivo);
    return r.subasta;
};
const pujar = (subastaId, userId, cantidad) =>
    db
        .prepare("INSERT INTO subasta_pujas (subasta_id, userId, cantidad, creada, devuelta) VALUES (?, ?, ?, ?, 0)")
        .run(subastaId, userId, cantidad, Date.now());
const pujasDe = (subastaId) => db.prepare("SELECT COUNT(*) FROM subasta_pujas WHERE subasta_id = ?").pluck().get(subastaId);

const guild = () => ({ id: G, name: "Bosque Encantado" });
const mensaje = (dueno, extra = {}) => ({
    id: `msg-${++n}`,
    flags: FLAG_V2,
    interaction: { user: { id: dueno } },
    attachments: [],
    ...extra,
});
const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    guild: guild(),
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    member: { id: userId, displayName: userId },
    message: mensaje(userId),
    values: [],
    fields: { getTextInputValue: () => "" },
    isButton: () => true,
    isFromMessage: () => true,
    reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
    update: jest.fn(async () => {}),
    deferReply: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => ({ id: `resp-${++n}` })),
    followUp: jest.fn(async () => ({ id: `fu-${++n}` })),
    showModal: jest.fn(async () => {}),
    ...extra,
});

const comprobarV2 = (payload, { edicion = true } = {}) => {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.allowedMentions).toEqual({ parse: [] });
    if (edicion) {
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
    }
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const listaIds = ids(payload);
    expect(new Set(listaIds).size).toBe(listaIds.length);
    return payload;
};
const editado = (i) => {
    expect(i.editReply).toHaveBeenCalledTimes(1);
    return i.editReply.mock.calls[0][0];
};

beforeEach(() => {
    limpiarCachesImagen();
    db.prepare("DELETE FROM subasta_pujas").run();
    db.prepare("DELETE FROM subastas").run();
    db.prepare("DELETE FROM inventario WHERE userId LIKE 'svf-%'").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'svf-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'svf-%'").run();
});
afterEach(() => jest.restoreAllMocks());

beforeEach(sinAnimacionTienda);

test("la ficha muestra el lote dibujado, puja, mínima, cierre y vendedor", () => {
    const vendedor = usuario();
    const pujador = usuario();
    const s = crear(vendedor, { nombre: "Espada del Alba", descripcion: "Acero forjado en el bosque.", tipo: "arma", rareza: "raro" });
    subastas.pujar(s.id, pujador, 100);
    const payload = comprobarV2(paneles.pantallaSubasta(pujador, s.id), { edicion: false });
    expect(metaDe(payload)).toMatchObject({
        tipo: "imagen",
        prefijo: "subasta-ficha",
        etiqueta: "ficha de la subasta",
        datos: { tipo: "arma", rareza: "raro", nombre: "Espada del Alba", lote: `LOTE #${s.id}` },
    });
    const t = texto(payload);
    expect(t).toContain(`## 🔨 #${s.id} · Espada del Alba`);
    expect(t).toContain("*Acero forjado en el bosque.*");
    expect(t).toContain("🏷️ **Salida:** 100 🪙 · **Incremento mínimo:** 10 🪙");
    expect(t).toContain("💰 **Puja más alta:** **100** 🪙 de ti");
    expect(t).toContain("⏰ **Cierre:** <t:");
    expect(t).toContain("**Puja mínima:** **110** 🪙");
    expect(t).toContain(`Vende <@${vendedor}> · 🟢 abierta`);
    expect(t).toContain("Una puja en los 2 últimos minutos alarga el cierre 2 minutos");
    expect(ids(payload)).toEqual(expect.arrayContaining([`subastas_pujar_${s.id}`, `subastas_ver_${s.id}`, "subastas_vista_activas"]));
    expect(ids(payload)).not.toContain(`subastas_cancelar_${s.id}`);
    expect(botones(payload).find((b) => b.custom_id === `subastas_pujar_${s.id}`)).toMatchObject({ label: "💰 Pujar", style: 3 });

    // Vista del vendedor sin pujas: cancelar en vez de pujar y «sin pujas todavía».
    const propia = crear(vendedor, { nombre: "Escudo del robledal" });
    const p2 = comprobarV2(paneles.pantallaSubasta(vendedor, propia.id), { edicion: false });
    expect(texto(p2)).toContain("💰 **Puja más alta:** sin pujas todavía");
    expect(texto(p2)).toContain(`Vende <@${vendedor}> · 🟢 abierta`);
    expect(ids(p2)).toEqual([`subastas_cancelar_${propia.id}`, `subastas_ver_${propia.id}`, "subastas_vista_mias"]);
});

test("la ficha enseña cerrada, desierta y cancelada con su estado, vendedor y ganador", () => {
    const vendedor = usuario();
    const ganador = usuario();
    const mirón = usuario();

    const vendida = crear(vendedor, { nombre: "Vendida" });
    pujar(vendida.id, ganador, 250);
    db.prepare("UPDATE subastas SET estado = 'cerrada', ganador = ?, precio_final = 250, comision = 12, cerrada_en = ? WHERE id = ?").run(
        ganador,
        Date.now(),
        vendida.id,
    );
    const v = comprobarV2(paneles.pantallaSubasta(mirón, vendida.id), { edicion: false });
    expect(texto(v)).toContain(`Vende <@${vendedor}> · ✅ vendida`);
    expect(texto(v)).toContain(`🏆 **Ganó:** <@${ganador}> por **250** 🪙`);
    expect(texto(v)).toContain("💰 **Puja más alta:** **250** 🪙");
    expect(texto(v)).toContain("⏰ **Cierre:** <t:");
    expect(texto(v)).not.toContain("Puja mínima");
    expect(ids(v)).not.toContain(`subastas_pujar_${vendida.id}`);
    expect(ids(v)).toEqual(expect.arrayContaining([`subastas_ver_${vendida.id}`, "subastas_vista_activas"]));

    const desierta = crear(vendedor, { nombre: "Desierta" });
    db.prepare("UPDATE subastas SET estado = 'desierta', cerrada_en = ? WHERE id = ?").run(Date.now(), desierta.id);
    const d = comprobarV2(paneles.pantallaSubasta(vendedor, desierta.id), { edicion: false });
    expect(texto(d)).toContain(`Vende <@${vendedor}> · ⚪ sin pujas`);
    expect(texto(d)).toContain("💰 **Puja más alta:** sin pujas");
    expect(texto(d)).not.toContain("Puja mínima");
    expect(ids(d)).toEqual([`subastas_ver_${desierta.id}`, "subastas_vista_mias"]);

    const cancelada = crear(vendedor, { nombre: "Cancelada" });
    subastas.cancelar(cancelada.id, vendedor);
    const c = comprobarV2(paneles.pantallaSubasta(mirón, cancelada.id), { edicion: false });
    expect(texto(c)).toContain(`Vende <@${vendedor}> · ✖️ cancelada`);
    expect(texto(c)).toContain("🏷️ **Salida:** 100 🪙");
    expect(texto(c)).not.toContain("Puja mínima");
    expect(texto(c)).toContain("✖️ **Cancelada:** <t:");
    expect(texto(c)).not.toContain("⏰ **Cierre:**");
    expect(ids(c)).not.toContain(`subastas_cancelar_${cancelada.id}`);

    const vencida = crear(vendedor, { nombre: "Vencida" });
    db.prepare("UPDATE subastas SET cierra = ?, cierre_original = ? WHERE id = ?").run(Date.now() - 1000, Date.now() - 1000, vencida.id);
    const vc = comprobarV2(paneles.pantallaSubasta(mirón, vencida.id), { edicion: false });
    expect(texto(vc)).toContain("⏰ **Cierre:** <t:");
    expect(texto(vc)).not.toContain("Puja mínima");
    expect(ids(vc)).not.toContain(`subastas_pujar_${vencida.id}`);
});

test("la ficha conserva la imagen del objeto como miniatura si es URL, también si falla el dibujo", async () => {
    const vendedor = usuario();
    const pujador = usuario();
    const conUrl = crear(vendedor, { nombre: "Con imagen", imagen: "https://cdn.ejemplo/espada.png" });
    const url = "https://cdn.ejemplo/espada.png";
    const json = (payload) => JSON.stringify(payload.components.map((c) => c.toJSON()));

    const directo = comprobarV2(paneles.pantallaSubasta(pujador, conUrl.id), { edicion: false });
    expect(json(directo)).toContain(url);
    expect(json(directo)).toContain('"type":11');

    const sinDibujo = comprobarV2(paneles.pantallaSubasta(pujador, conUrl.id, "", { sinDibujo: true }), { edicion: false });
    expect(json(sinDibujo)).toContain(url);
    expect(json(sinDibujo)).toContain('"type":11');

    jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-ficha"));
    const conImagen = interaccion(pujador, `subastas_ver_${conUrl.id}`);
    await comando.handleButton(null, conImagen);
    const conDibujo = comprobarV2(editado(conImagen));
    expect(conDibujo.files).toHaveLength(1);
    expect(json(conDibujo)).toContain(url);
    expect(json(conDibujo)).toContain('"type":11');

    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarObjeto").mockRejectedValue(new Error("resvg roto"));
    const fallo = interaccion(pujador, `subastas_ver_${conUrl.id}`);
    await comando.handleButton(null, fallo);
    const sinFallo = comprobarV2(editado(fallo));
    expect(sinFallo.files).toBeUndefined();
    expect(json(sinFallo)).toContain(url);
    expect(json(sinFallo)).toContain('"type":11');

    const sinImagen = crear(vendedor, { nombre: "Sin imagen", imagen: null });
    const p = comprobarV2(paneles.pantallaSubasta(pujador, sinImagen.id), { edicion: false });
    expect(json(p)).not.toContain('"type":11');

    const noUrl = crear(vendedor, { nombre: "No URL", imagen: "no-es-una-url" });
    const p2 = comprobarV2(paneles.pantallaSubasta(pujador, noUrl.id), { edicion: false });
    expect(json(p2)).not.toContain("no-es-una-url");
    expect(json(p2)).not.toContain('"type":11');
});

test("pujar sobre una subasta cerrada o vencida avisa sin cobrar y sin abrir el formulario", async () => {
    const vendedor = usuario();
    const pujador = usuario(1000);
    const cerrada = crear(vendedor);
    db.prepare("UPDATE subastas SET estado = 'cerrada', cerrada_en = ? WHERE id = ?").run(Date.now(), cerrada.id);
    const i = interaccion(pujador, `subastas_pujar_${cerrada.id}`);
    await comando.handleButton(null, i);
    expect(i.showModal).not.toHaveBeenCalled();
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(texto(editado(i))).toContain("❌ Esta subasta ya está cerrada.");
    expect(dinero.efectivo(pujador)).toBe(1000);
    expect(pujasDe(cerrada.id)).toBe(0);

    const vencida = crear(vendedor);
    db.prepare("UPDATE subastas SET cierra = ?, cierre_original = ? WHERE id = ?").run(Date.now() - 1000, Date.now() - 1000, vencida.id);
    const i2 = interaccion(pujador, `subastas_pujar_${vencida.id}`);
    await comando.handleButton(null, i2);
    expect(i2.showModal).not.toHaveBeenCalled();
    expect(texto(editado(i2))).toContain("❌ Esta subasta ya está cerrada.");
    expect(dinero.efectivo(pujador)).toBe(1000);
});

test("pulsar dos veces seguidas no cobra ni puja dos veces y otra persona no usa tus botones", async () => {
    const vendedor = usuario();
    const pujador = usuario(1000);
    const ajeno = usuario(1000);
    const s = crear(vendedor);
    const campos = { getTextInputValue: () => "100" };
    const p1 = interaccion(pujador, `subastas_modal_puja_${s.id}`, { fields: campos });
    const p2 = interaccion(pujador, `subastas_modal_puja_${s.id}`, { fields: campos });
    await Promise.all([comando.handleModal(null, p1), comando.handleModal(null, p2)]);
    expect(dinero.efectivo(pujador)).toBe(900);
    expect(pujasDe(s.id)).toBe(1);
    const textos = [texto(editado(p1)), texto(editado(p2))];
    expect(textos.filter((t) => t.includes("¡Pujado!"))).toHaveLength(1);
    expect(textos.some((t) => t.includes("Ya vas ganando"))).toBe(true);

    const render = jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png"));
    const deOtro = interaccion(ajeno, `subastas_ver_${s.id}`, { message: mensaje(pujador) });
    await comando.handleButton(null, deOtro);
    expect(deOtro.deferUpdate).not.toHaveBeenCalled();
    expect(deOtro.editReply).not.toHaveBeenCalled();
    expect(deOtro.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió las subastas/);
    const pujarAjeno = interaccion(ajeno, `subastas_pujar_${s.id}`, { message: mensaje(vendedor) });
    await comando.handleButton(null, pujarAjeno);
    expect(pujarAjeno.showModal).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
    expect(dinero.efectivo(pujador)).toBe(900);
    expect(pujasDe(s.id)).toBe(1);
});

test("se responde antes de dibujar y si el dibujo falla la ficha sale sin imagen", async () => {
    const vendedor = usuario();
    const pujador = usuario();
    const s = crear(vendedor, { nombre: "Espada del Alba", tipo: "arma", rareza: "raro" });
    const orden = [];
    const render = jest.spyOn(dibujo, "renderizarObjeto").mockImplementation(async (datos) => {
        orden.push(`dibujo:${datos.lote}`);
        return Buffer.from("png-lote");
    });
    const i = interaccion(pujador, `subastas_ver_${s.id}`, {
        deferUpdate: jest.fn(async () => {
            orden.push("defer");
        }),
    });
    await comando.handleButton(null, i);
    expect(orden).toEqual(["defer", `dibujo:LOTE #${s.id}`]);
    const payload = comprobarV2(editado(i));
    expect(payload.files).toHaveLength(1);
    expect(payload.attachments).toEqual([]);
    expect(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v))).toContain('"type":12');
    // La ficha dibujada sustituye al título de texto; los datos siguen a la vista.
    expect(texto(payload)).not.toContain(`## 🔨 #${s.id}`);
    expect(texto(payload)).toContain("🏷️ **Salida:** 100 🪙");
    expect(texto(payload)).toContain("**Puja mínima:** **100** 🪙");

    render.mockClear();
    limpiarCachesImagen();
    const otra = crear(vendedor, { nombre: "Sin dibujo" });
    const ordenFallo = [];
    jest.spyOn(dibujo, "renderizarObjeto").mockImplementation(async () => {
        ordenFallo.push("dibujo");
        throw new Error("resvg roto");
    });
    const i2 = interaccion(pujador, `subastas_ver_${otra.id}`, {
        deferUpdate: jest.fn(async () => {
            ordenFallo.push("defer");
        }),
    });
    await comando.handleButton(null, i2);
    expect(ordenFallo).toEqual(["defer", "dibujo"]);
    const fallback = comprobarV2(editado(i2));
    expect(fallback.files).toBeUndefined();
    expect(JSON.stringify(fallback.components.map((c) => c.toJSON()))).not.toContain('"type":12');
    expect(texto(fallback)).toContain(`## 🔨 #${otra.id} · Sin dibujo`);
    expect(texto(fallback)).toContain("🏷️ **Salida:** 100 🪙");
    expect(texto(fallback)).toContain(`Vende <@${vendedor}> · 🟢 abierta`);
});

test("casos raros: nombres y descripciones largos, emojis, menciones, objeto borrado y subastas antiguas", () => {
    const vendedor = usuario();
    const mirón = usuario();
    const raro = `***<@123456789> @everyone ⚔️\n# falso*** ${"L".repeat(4000)}`;
    const descripcion = `***<@987654321> @here *x* _y_ ${"D".repeat(3000)}`;
    const s = crear(vendedor, { nombre: raro, descripcion, tipo: "tipo-raro", rareza: undefined });
    for (const aviso of ["", "❌ Un aviso larguísimo ".repeat(60)]) {
        const payload = comprobarV2(paneles.pantallaSubasta(mirón, s.id, aviso), { edicion: false });
        const t = texto(payload);
        expect(t).not.toContain("<@123456789>");
        expect(t).not.toContain("@everyone");
        expect(t).not.toContain("\n# falso");
        expect(t).toContain("🏷️ **Salida:** 100 🪙");
        expect(t).toContain("**Puja mínima:** **100** 🪙");
    }

    // Subasta de antes del cambio: objeto sin tipo, sin rareza, sin descripción y sin imagen.
    const viejo = db.prepare("INSERT INTO objeto (nombre, descripcion) VALUES (?, ?)").run("Reliquia antigua", "").lastInsertRowid;
    const ahora = Date.now();
    const idViejo = db
        .prepare(
            `INSERT INTO subastas (guildId, vendedor, objetoId, precio_inicial, incremento, estado, creada, cierra, cierre_original)
             VALUES (?, ?, ?, 50, 5, 'abierta', ?, ?, ?)`,
        )
        .run(G, "svf-vendedor-que-no-esta", viejo, ahora - 1000, ahora + 3600000, ahora + 3600000).lastInsertRowid;
    const antiguo = comprobarV2(paneles.pantallaSubasta(mirón, idViejo), { edicion: false });
    expect(metaDe(antiguo).datos).toMatchObject({ tipo: "", rareza: "", nombre: "Reliquia antigua", lote: `LOTE #${idViejo}` });
    expect(texto(antiguo)).toContain(`Vende <@svf-vendedor-que-no-esta> · 🟢 abierta`);

    // Objeto borrado: la subasta deja de existir y la ficha cae a la lista con su aviso.
    const sinObjeto = crear(vendedor);
    db.prepare("DELETE FROM objeto WHERE id = ?").run(sinObjeto.objetoId);
    const borrado = comprobarV2(paneles.pantallaSubasta(mirón, sinObjeto.id), { edicion: false });
    expect(texto(borrado)).toContain("❌ Esa subasta no existe.");
});

test("de la ficha con imagen a la lista o a elegir objeto no quedan adjuntos colgando", async () => {
    const vendedor = usuario();
    const pujador = usuario();
    const s = crear(vendedor);
    dar(pujador, objeto("Objeto para subastar"));
    const renderObjeto = jest.spyOn(dibujo, "renderizarObjeto").mockResolvedValue(Buffer.from("png-ficha"));
    const ficha = interaccion(pujador, `subastas_ver_${s.id}`);
    await comando.handleButton(null, ficha);
    const payloadFicha = editado(ficha);
    const nombreFicha = payloadFicha.files[0].name;
    expect(nombreFicha).toMatch(/^subasta-ficha-/);

    jest.spyOn(dibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    const conAdjunto = () => mensaje(pujador, { attachments: [{ id: "adj-ficha", filename: nombreFicha }] });
    const aLista = interaccion(pujador, "subastas_vista_activas", { message: conAdjunto() });
    await comando.handleButton(null, aLista);
    const lista = comprobarV2(editado(aLista));
    expect(lista.attachments).toEqual([]);
    expect(lista.files[0].name).toMatch(/^subastas-lista-/);
    expect(JSON.stringify(lista.components.map((c) => c.toJSON()))).not.toContain(nombreFicha);

    const aElegir = interaccion(pujador, "subastas_nueva", { message: conAdjunto() });
    await comando.handleButton(null, aElegir);
    const elegir = comprobarV2(editado(aElegir));
    expect(elegir.attachments).toEqual([]);
    expect(elegir.files[0].name).toMatch(/^subastas-elegir-/);
    expect(JSON.stringify(elegir.components.map((c) => c.toJSON()))).not.toContain(nombreFicha);

    // Si el dibujo de la pantalla nueva falla, tampoco deja colgado el adjunto de la ficha.
    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarCabecera").mockRejectedValue(new Error("resvg roto"));
    const listaSinImagen = interaccion(pujador, "subastas_vista_activas", { message: conAdjunto() });
    await comando.handleButton(null, listaSinImagen);
    const sinImagen = comprobarV2(editado(listaSinImagen));
    expect(sinImagen.attachments).toEqual([]);
    expect(sinImagen.files).toBeUndefined();
    expect(JSON.stringify(sinImagen.components.map((c) => c.toJSON()))).not.toContain(nombreFicha);
    expect(renderObjeto).toHaveBeenCalledTimes(1);
});

test("elegir objeto sigue el estilo, se responde antes de dibujar y cabe con el inventario lleno", async () => {
    const u = usuario();
    dar(u, objeto("Objeto para subastar"));
    const LARGO = "Nombre larguísimo de objeto para llenar el desplegable de subastas ".repeat(4);
    const DESC = "Descripción muy larga con detalles para llenar el texto del desplegable. ".repeat(4);
    const objetos = Array.from({ length: 26 }, (_, k) => ({
        id: 80000 + k,
        nombre: `${LARGO} ${k}`,
        descripcion: DESC,
        rareza: "rara",
        cantidad: k % 3 === 0 ? 12 : 1,
    }));
    const payload = comprobarV2(paneles.pantallaElegirObjeto(objetos, 0), { edicion: false });
    expect(metaDe(payload)).toMatchObject({ tipo: "imagen", prefijo: "subastas-elegir", datos: { titulo: "CASA DE SUBASTAS" } });
    expect(texto(payload)).toContain("### ➕ Subastar\n-# Sección abierta");
    expect(ids(payload)).toEqual(
        expect.arrayContaining(["subastas_sel_objeto", "subastas_objetos_1", "subastas_vista_mias", "subastas_portada"]),
    );
    expect(ids(payload)).not.toContain("subastas_objetos_0");
    const opcion = botones(payload).find((b) => b.custom_id === "subastas_vista_mias");
    expect(opcion.label).toBe("⬅️ Volver");
    const vacio = comprobarV2(paneles.pantallaElegirObjeto([], 0), { edicion: false });
    expect(texto(vacio)).toContain("No tienes objetos que se puedan subastar");
    expect(ids(vacio)).not.toContain("subastas_sel_objeto");
    expect(ids(vacio)).toContain("subastas_vista_mias");

    const orden = [];
    jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        return Buffer.from("png-cabecera");
    });
    const i = interaccion(u, "subastas_nueva", {
        deferUpdate: jest.fn(async () => {
            orden.push("defer");
        }),
    });
    await comando.handleButton(null, i);
    expect(orden).toEqual(["defer", "dibujo"]);
    const conImagen = comprobarV2(editado(i));
    expect(conImagen.files).toHaveLength(1);
    expect(conImagen.files[0].name).toMatch(/^subastas-elegir-/);

    limpiarCachesImagen();
    jest.spyOn(dibujo, "renderizarCabecera").mockRejectedValue(new Error("resvg roto"));
    const fallo = interaccion(u, "subastas_nueva");
    await comando.handleButton(null, fallo);
    const sinImagen = comprobarV2(editado(fallo));
    expect(sinImagen.files).toBeUndefined();
    expect(texto(sinImagen)).toContain("## CASA DE SUBASTAS");
    expect(texto(sinImagen)).toContain("Elige el objeto");
});

test("/subastas sigue respondiendo en privado", async () => {
    const u = usuario();
    const i = interaccion(u, "subastas", { isButton: () => false });
    await comando.run(null, i);
    expect(i.deferReply).toHaveBeenCalledTimes(1);
    expect(i.deferReply.mock.calls[0][0].flags & EPHEMERAL).toBe(EPHEMERAL);
    comprobarV2(editado(i));
});
