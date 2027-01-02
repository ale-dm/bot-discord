// 🤝 Ficha y DM de propuesta de préstamos con dibujo (#1325): cabecera dibujada con avatares o sobre, cantidades y
// vencimiento a la vista, «Pagar todo» con su importe, respuesta antes de dibujar, respaldo sin imagen, avatares
// caídos o lentos sin bloquear, doble clic y otra persona, datos antiguos y nombres largos.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const avisosDm = require("../src/systems/avisosDm");
const prestamos = require("../src/systems/prestamosJugadores");
const envios = require("../src/discord/envios/prestamosJugadores");
const comando = require("../src/commands/economia/prestamo");
const paneles = require("../src/paneles/prestamosJugadores");
const dibujo = require("../src/paneles/tiendaDibujo");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { botones, ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-prestamos-ficha-1325";
const AHORA = 1_800_000_000_000;
const DIA = prestamos.DIA_MS;
const EPHEMERAL = MessageFlags.Ephemeral;
const fetchOriginal = global.fetch;
let n = 0;
const miembros = new Map();

const nuevoUsuario = (banco = 10000, efectivo = 0) => {
    const id = `pf-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET saldo = ?, enMano = ? WHERE userId = ?").run(banco, efectivo, id);
    return id;
};

const ponerMiembro = (userId, nombre, { avatarUrl = null } = {}) => {
    miembros.set(userId, {
        displayName: nombre,
        user: { username: nombre, ...(avatarUrl ? { displayAvatarURL: () => avatarUrl } : {}) },
    });
};

const guild = () => ({ id: G, name: "Bosque Encantado", members: { cache: miembros } });

const proponer = (prestamista, prestatario, extra = {}) => {
    const r = prestamos.proponer({ guildId: G, prestamista, prestatario, cantidad: 1000, interes: 10, dias: 7, ...extra }, AHORA);
    if (!r.ok) throw new Error(r.motivo);
    return r.prestamo;
};
const activo = (prestamista, prestatario, extra = {}) => {
    const p = proponer(prestamista, prestatario, extra);
    expect(prestamos.aceptar(p.id, prestatario, AHORA + 1).ok).toBe(true);
    return prestamos.obtener(p.id);
};

const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    guild: guild(),
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    member: { id: userId, displayName: userId, user: { username: userId } },
    client: {},
    message: {
        id: `msg-${++n}`,
        flags: FLAG_V2,
        interaction: { user: { id: userId } },
        attachments: [],
    },
    values: [],
    fields: { getTextInputValue: () => "" },
    isButton: () => true,
    reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
    update: jest.fn(async () => {}),
    deferReply: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => ({ id: `resp-${++n}` })),
    followUp: jest.fn(async () => ({ id: `fu-${++n}` })),
    showModal: jest.fn(async () => {}),
    ...extra,
});

// Un DM antiguo de propuesta en embed clásico, sin dueño en la interacción.
const dmAntiguo = (userId, customId, extra = {}) =>
    interaccion(userId, customId, {
        guildId: null,
        guild: null,
        message: {
            id: `dm-${++n}`,
            content: "",
            embeds: [{ data: { title: "🤝 Te ofrecen un préstamo", description: "en embed" } }],
            interaction: null,
        },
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
    miembros.clear();
    db.prepare("DELETE FROM prestamos_jugadores").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'pf-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'pf-%'").run();
    db.prepare("DELETE FROM preferencias_dm WHERE userId LIKE 'pf-%'").run();
});
afterEach(() => {
    jest.restoreAllMocks();
    if (fetchOriginal === undefined) delete global.fetch;
    else global.fetch = fetchOriginal;
});

beforeEach(sinAnimacionTienda);

test("la ficha dibuja la cabecera con los avatares y enseña cantidades, vencimiento y Pagar todo con su importe", async () => {
    const ana = nuevoUsuario(100000);
    const luis = nuevoUsuario();
    ponerMiembro(ana, "Hada");
    ponerMiembro(luis, "Gnomo");
    const p = activo(ana, luis, { cantidad: 2000, interes: 5, dias: 14 });
    const payload = paneles.pantallaPrestamo(luis, p.id);
    comprobarV2(payload);
    expect(metaDe(payload)).toMatchObject({
        tipo: "imagen",
        prefijo: "prestamo-ficha",
        etiqueta: "ficha del préstamo",
    });
    const t = texto(payload);
    expect(t).toContain("### 💰 Cantidades");
    expect(t).toContain("**Prestado:** 2000 🪙 al **5 %** → devolver **2100** 🪙");
    expect(t).toContain("**Pagado:** 0 🪙 · **Falta:** **2100** 🪙");
    expect(t).toContain("-# Vence <t:");
    expect(t).toContain("Al vencer se cobra solo del banco y luego del efectivo");
    const pagarTodo = botones(payload).find((b) => b.custom_id === `prest_pagartodo_${p.id}`);
    expect(pagarTodo).toMatchObject({ label: "💸 Pagar todo (2100)", style: 3 });
    expect(ids(payload)).toEqual([`prest_pagartodo_${p.id}`, `prest_pagarparte_${p.id}`, "prest_inicio"]);
    expect(payload.components[0].components.filter((c) => c.toJSON().type === 1)).toHaveLength(2);

    const datosDibujo = [];
    jest.spyOn(dibujo, "renderizarPrestamo").mockImplementation(async (datos) => {
        datosDibujo.push(datos);
        return Buffer.from("89504e470d0a1a0a", "hex");
    });
    const prep = await prepararImagen(interaccion(luis), payload);
    expect(prep.conImagen).toBe(true);
    expect(datosDibujo[0]).toMatchObject({
        titulo: `PRÉSTAMO #${p.id}`,
        detalle: "De Hada a ti",
        estado: "ACTIVO",
        estadoClave: "activo",
        nombreA: "Hada",
        nombreB: "Gnomo",
        avatarA: null,
        avatarB: null,
    });
    const conImagen = comprobarV2(prep.payload);
    expect(conImagen.files).toHaveLength(1);
    expect(conImagen.files[0].name).toMatch(/^prestamo-ficha-/);
    expect(JSON.stringify(conImagen.components.map((c) => c.toJSON()))).toContain('"type":12');
    expect(texto(conImagen)).not.toContain(`## 🤝 Préstamo #${p.id}`);
    expect(texto(conImagen)).toContain("**Falta:** **2100** 🪙");

    // Visto por quien presta, el detalle es el contrario.
    const vistaPrestamista = await prepararImagen(interaccion(ana), paneles.pantallaPrestamo(ana, p.id));
    expect(datosDibujo[1]).toMatchObject({ detalle: "De ti a Gnomo" });
    expect(vistaPrestamista.conImagen).toBe(true);

    // Sin dibujo, la ficha conserva todo el texto: partes, estado, cantidades y vencimiento.
    const sinDibujo = comprobarV2(paneles.pantallaPrestamo(luis, p.id, "", { sinDibujo: true }));
    expect(metaDe(sinDibujo)).toBeNull();
    const tSin = texto(sinDibujo);
    expect(tSin).toContain(`## 🤝 Préstamo #${p.id}`);
    expect(tSin).toContain(`De <@${ana}> a <@${luis}> · 🟢 activo`);
    expect(tSin).toContain("**Prestado:** 2000 🪙 al **5 %**");
    expect(tSin).toContain("-# Vence <t:");
});

test("la ficha se responde antes de dibujar y, si falla el dibujo o el avatar, sale sin imagen con todo el texto", async () => {
    const ana = nuevoUsuario(100000);
    const luis = nuevoUsuario();
    ponerMiembro(ana, "Hada", { avatarUrl: "https://cdn.example/hada.png" });
    ponerMiembro(luis, "Gnomo");
    const p = activo(ana, luis, { cantidad: 2000, interes: 5, dias: 14 });

    const orden = [];
    jest.spyOn(dibujo, "renderizarPrestamo").mockImplementation(async () => {
        orden.push("dibujo");
        throw new Error("resvg roto");
    });
    global.fetch = jest.fn(async () => {
        orden.push("avatar");
        throw new Error("avatar caído");
    });
    const i = interaccion(luis, `prest_ver_${p.id}`, {
        deferUpdate: jest.fn(async () => {
            orden.push("defer");
        }),
    });
    await comando.handleButton(null, i);
    expect(orden[0]).toBe("defer");
    expect(orden).toEqual(expect.arrayContaining(["defer", "avatar", "dibujo"]));
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    const sinImagen = comprobarV2(editado(i), { edicion: true });
    expect(sinImagen.files).toBeUndefined();
    expect(JSON.stringify(sinImagen.components.map((c) => c.toJSON()))).not.toContain('"type":12');
    const t = texto(sinImagen);
    expect(t).toContain(`## 🤝 Préstamo #${p.id}`);
    expect(t).toContain(`De <@${ana}> a <@${luis}> · 🟢 activo`);
    expect(t).toContain("**Prestado:** 2000 🪙 al **5 %** → devolver **2100** 🪙");
    expect(t).toContain("**Pagado:** 0 🪙 · **Falta:** **2100** 🪙");
    expect(t).toContain("Vence <t:");
    expect(t).toContain("Al vencer se cobra solo del banco y luego del efectivo");
    expect(botones(sinImagen).find((b) => b.custom_id === `prest_pagartodo_${p.id}`).label).toBe("💸 Pagar todo (2100)");

    // Avatar caído: se dibuja con la inicial y la respuesta sale con imagen.
    const conAvatarCaido = [];
    jest.spyOn(dibujo, "renderizarPrestamo").mockImplementation(async (datos) => {
        conAvatarCaido.push(datos);
        return Buffer.from("89504e470d0a1a0a", "hex");
    });
    const i2 = interaccion(luis, `prest_ver_${p.id}`);
    await comando.handleButton(null, i2);
    const conImagen = comprobarV2(editado(i2), { edicion: true });
    expect(conImagen.files).toHaveLength(1);
    expect(conAvatarCaido[0]).toMatchObject({ nombreA: "Hada", avatarA: null });
});

test("el DM de propuesta lleva su cabecera dibujada y, si el dibujo falla, se envía sin imagen sin esperar avatares", async () => {
    const ana = nuevoUsuario(100000);
    const luis = nuevoUsuario();
    const p = proponer(ana, luis);

    const payload = paneles.dmPropuesta(p, { nombrePrestamista: "Hada" });
    comprobarV2(payload);
    expect(metaDe(payload)).toMatchObject({
        tipo: "imagen",
        prefijo: "prestamo-propuesta",
        etiqueta: "cabecera de la propuesta de préstamo",
        datos: { titulo: "PROPUESTA DE PRÉSTAMO", detalle: "De Hada a ti", icono: "dm" },
    });
    const t = texto(payload);
    expect(t).toContain("### 🤝 Te ofrecen un préstamo");
    expect(t).toContain("Hada te presta **1000** 🪙 a tu banco.");
    expect(t).toContain("Devolverás **1100** 🪙 (**10 %** de interés) en **7** días.");
    expect(t).toContain("La propuesta caduca en 24 horas.");
    expect(ids(payload)).toEqual([`prest_aceptar_${p.id}`, `prest_rechazar_${p.id}`]);

    const cabeceras = [];
    const renderCabecera = jest.spyOn(dibujo, "renderizarCabecera");
    renderCabecera.mockImplementation(async (datos) => {
        cabeceras.push(datos);
        return Buffer.from("89504e470d0a1a0a", "hex");
    });
    const prep = await prepararImagen({ guild: null }, payload);
    expect(prep.conImagen).toBe(true);
    expect(cabeceras[0]).toMatchObject({ titulo: "PROPUESTA DE PRÉSTAMO", detalle: "De Hada a ti", icono: "dm" });
    const conImagen = comprobarV2(prep.payload);
    expect(conImagen.files).toHaveLength(1);
    expect(conImagen.files[0].name).toMatch(/^prestamo-propuesta-/);
    expect(JSON.stringify(conImagen.components.map((c) => c.toJSON()))).toContain('"type":12');

    const sinDibujo = comprobarV2(paneles.dmPropuesta(p, { nombrePrestamista: "Hada", sinDibujo: true }));
    expect(metaDe(sinDibujo)).toBeNull();
    expect(texto(sinDibujo)).toContain("Hada te presta **1000** 🪙 a tu banco.");

    // Al enviar el DM se dibuja la cabecera; si falla el dibujo, el DM sale sin imagen y no espera a ningún avatar.
    const intentar = jest.spyOn(avisosDm, "intentarDm").mockResolvedValue("ok");
    limpiarCachesImagen();
    renderCabecera.mockRejectedValue(new Error("resvg roto"));
    const lento = new Promise(() => {});
    global.fetch = jest.fn(() => lento);
    const inicio = Date.now();
    const llego = await envios.enviarPropuesta({}, p, { prestamista: { displayName: "Hada" } });
    expect(llego).toBe(true);
    expect(Date.now() - inicio).toBeLessThan(500);
    expect(global.fetch).not.toHaveBeenCalled();
    const enviadoSinImagen = comprobarV2(intentar.mock.calls[0][2], { edicion: false });
    expect(enviadoSinImagen.files).toBeUndefined();
    expect(texto(enviadoSinImagen)).toContain("Hada te presta **1000** 🪙 a tu banco.");

    // Si Discord falla al subir la imagen, se reintenta el DM sin imagen.
    limpiarCachesImagen();
    renderCabecera.mockResolvedValue(Buffer.from("89504e470d0a1a0a", "hex"));
    intentar.mockResolvedValueOnce("error").mockResolvedValueOnce("ok");
    expect(await envios.enviarPropuesta({}, p, { prestamista: { displayName: "Hada" } })).toBe(true);
    expect(intentar.mock.calls[1][2].files).toHaveLength(1);
    expect(intentar.mock.calls[2][2].files).toBeUndefined();
});

test("pulsar dos veces aceptar o pagar todo no mueve el dinero dos veces y otra persona no puede usar tus botones", async () => {
    const ana = nuevoUsuario(100000);
    const luis = nuevoUsuario();
    const fuera = nuevoUsuario();
    const aviso = jest.spyOn(avisosDm, "enviarAviso").mockResolvedValue(true);
    jest.spyOn(dibujo, "renderizarPrestamo").mockResolvedValue(Buffer.from("89504e470d0a1a0a", "hex"));

    const propuesta = proponer(ana, luis);
    const a1 = dmAntiguo(luis, `prest_aceptar_${propuesta.id}`);
    const a2 = dmAntiguo(luis, `prest_aceptar_${propuesta.id}`);
    await Promise.all([comando.handleButton(null, a1), comando.handleButton(null, a2)]);
    expect(dinero.cuenta(luis).banco).toBe(11000);
    expect(dinero.cuenta(ana).banco).toBe(99000);
    expect(prestamos.obtener(propuesta.id).estado).toBe("activo");
    expect(aviso).toHaveBeenCalledTimes(1);
    const textosAceptar = [texto(editado(a1)), texto(editado(a2))];
    expect(textosAceptar.filter((x) => x.includes("Aceptado"))).toHaveLength(1);
    expect(textosAceptar.some((x) => x.includes("ya no está pendiente"))).toBe(true);

    const abierto = activo(ana, luis);
    dinero.pagar(luis, 2000);
    const p1 = interaccion(luis, `prest_pagartodo_${abierto.id}`);
    const p2 = interaccion(luis, `prest_pagartodo_${abierto.id}`);
    await Promise.all([comando.handleButton(null, p1), comando.handleButton(null, p2)]);
    expect(dinero.efectivo(luis)).toBe(900);
    expect(prestamos.obtener(abierto.id).estado).toBe("devuelto");
    const textosPagar = [texto(editado(p1)), texto(editado(p2))];
    expect(textosPagar.filter((x) => x.includes("Has pagado **1100**"))).toHaveLength(1);
    expect(textosPagar.some((x) => x.includes("ya no está abierto"))).toBe(true);
    expect(aviso).toHaveBeenCalledTimes(1);

    // Otra persona no puede usar los botones de la ficha de Luis.
    const ajeno = interaccion(fuera, `prest_ver_${abierto.id}`, {
        message: { id: `msg-${++n}`, flags: FLAG_V2, interaction: { user: { id: luis } }, attachments: [] },
    });
    await comando.handleButton(null, ajeno);
    expect(ajeno.deferUpdate).not.toHaveBeenCalled();
    expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió este mensaje/);

    // Tampoco puede aceptar una propuesta de otra persona desde un DM sin dueño.
    const otra = proponer(ana, luis);
    const intruso = dmAntiguo(fuera, `prest_aceptar_${otra.id}`);
    await comando.handleButton(null, intruso);
    expect(texto(editado(intruso))).toContain("no es tuyo");
    expect(prestamos.obtener(otra.id).estado).toBe("propuesto");
    expect(dinero.cuenta(fuera).banco).toBe(10000);
});

test("préstamos de antes del cambio (cerrados, en deuda o sin vencimiento) y nombres largos se ven bien", async () => {
    const ana = nuevoUsuario(100000);
    const luis = nuevoUsuario();
    const meter = (extra = {}) =>
        db
            .prepare(
                `INSERT INTO prestamos_jugadores
                 (guildId, prestamista, prestatario, cantidad, interes_pct, total, pagado, plazo_dias, estado, creado_en,
                  aceptado_en, vence_en, cerrado_en, avisado)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
            )
            .run(
                G,
                extra.prestamista ?? ana,
                extra.prestatario ?? luis,
                extra.cantidad ?? 1000,
                extra.interes ?? 10,
                extra.total ?? 1100,
                extra.pagado ?? 0,
                extra.plazo ?? 7,
                extra.estado ?? "activo",
                extra.creado ?? AHORA,
                extra.aceptado ?? null,
                extra.vence ?? null,
                extra.cerrado ?? null,
            ).lastInsertRowid;

    const sinVence = meter({ estado: "activo", aceptado: AHORA - DIA, vence: null });
    const deuda = meter({ estado: "deuda", aceptado: AHORA - 10 * DIA, vence: AHORA - 3 * DIA, pagado: 300 });
    const devuelto = meter({ estado: "devuelto", pagado: 1100, aceptado: AHORA - 8 * DIA, vence: null, cerrado: null });
    const rechazado = meter({ estado: "rechazado", cerrado: AHORA - DIA });
    for (const id of [sinVence, deuda, devuelto, rechazado]) {
        const sinDibujo = comprobarV2(paneles.pantallaPrestamo(luis, id, "", { sinDibujo: true }));
        const t = texto(sinDibujo);
        expect(t).toContain("### 💰 Cantidades");
        expect(t).toContain(`#${id}`);
    }
    expect(texto(paneles.pantallaPrestamo(luis, sinVence, "", { sinDibujo: true }))).toContain("Plazo: **7** días");
    expect(texto(paneles.pantallaPrestamo(luis, deuda, "", { sinDibujo: true }))).toContain("Vence <t:");
    expect(texto(paneles.pantallaPrestamo(luis, rechazado, "", { sinDibujo: true }))).toContain("Cerrado <t:");
    expect(texto(paneles.pantallaPrestamo(luis, devuelto, "", { sinDibujo: true }))).toContain("Plazo: **7** días");

    // Nombre largo, con menciones, markdown y emojis: se limpia y el dibujo recorta.
    ponerMiembro(ana, `***<@123456789> @everyone Hada ${"L".repeat(120)} 🌟`, { avatarUrl: "https://cdn.example/a.png" });
    ponerMiembro(luis, "Gnomo");
    global.fetch = jest.fn(async () => {
        throw new Error("avatar caído");
    });
    const datos = [];
    jest.spyOn(dibujo, "renderizarPrestamo").mockImplementation(async (d) => {
        datos.push(d);
        return Buffer.from("89504e470d0a1a0a", "hex");
    });
    const payload = paneles.pantallaPrestamo(luis, deuda);
    expect(texto(payload)).toContain("### 💰 Cantidades");
    const listo = await prepararImagen(interaccion(luis), payload);
    expect(listo.conImagen).toBe(true);
    expect(datos[0].detalle).not.toContain("<@123456789>");
    expect(datos[0].detalle).not.toContain("@everyone");
    expect(datos[0].detalle).toContain("Hada");
    expect(datos[0].avatarA).toBeNull();
    const conImagen = comprobarV2(listo.payload);
    expect(conImagen.files).toHaveLength(1);
});

test("el DM escapa el nombre de quien presta y los mensajes publicados antiguos se convierten al pulsarlos", async () => {
    const ana = nuevoUsuario(100000);
    const luis = nuevoUsuario();
    const p = proponer(ana, luis);
    const dmRaro = comprobarV2(paneles.dmPropuesta(p, { nombrePrestamista: "***<@999> @everyone Ana_*", sinDibujo: true }));
    const t = texto(dmRaro);
    expect(t).not.toContain("<@999>");
    expect(t).not.toContain("@everyone");
    expect(t).toContain("te presta **1000** 🪙");

    jest.spyOn(dibujo, "renderizarPrestamo").mockResolvedValue(Buffer.from("89504e470d0a1a0a", "hex"));
    const viejo = dmAntiguo(luis, `prest_rechazar_${p.id}`);
    await comando.handleButton(null, viejo);
    expect(viejo.deferUpdate).toHaveBeenCalledTimes(1);
    const conv = comprobarV2(editado(viejo), { edicion: true });
    expect(conv.flags & EPHEMERAL).toBe(0);
    expect(texto(conv)).toContain("Propuesta rechazada.");
    expect(prestamos.obtener(p.id).estado).toBe("rechazado");
});
