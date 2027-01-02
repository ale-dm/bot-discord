// 🤝 /prestamo y el DM de propuesta en Components V2 (#1314): todas las pantallas y acciones salen en V2, los mensajes
// publicados antes pasan al formato nuevo (o a un mensaje privado si Discord no deja editarlos) y pulsar dos veces no
// cobra ni entrega dos veces. Los DM de propuesta enviados antes del cambio no tienen dueño en la interacción.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const avisosDm = require("../src/systems/avisosDm");
const prestamos = require("../src/systems/prestamosJugadores");
const comando = require("../src/commands/economia/prestamo");
const { pantallaPrestamo } = require("../src/paneles/prestamosJugadores");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids, texto } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-prestamos-v2";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

const nuevoUsuario = (banco = 10000, efectivo = 0) => {
    const id = `p2-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET saldo = ?, enMano = ? WHERE userId = ?").run(banco, efectivo, id);
    return id;
};

const proponer = (prestamista, prestatario, extra = {}) =>
    prestamos.proponer({ guildId: G, prestamista, prestatario, cantidad: 1000, interes: 10, dias: 7, ...extra }).prestamo;

const activo = (prestamista, prestatario) => {
    const p = proponer(prestamista, prestatario);
    expect(prestamos.aceptar(p.id, prestatario).ok).toBe(true);
    return prestamos.obtener(p.id);
};

const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    client: {},
    // Un mensaje publicado antes del cambio, en embed clásico.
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

// Un DM de propuesta enviado con `user.send`: no tiene metadata de interacción ni servidor.
const dm = (userId, customId, extra = {}) =>
    interaccion(userId, customId, {
        guildId: null,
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
};

beforeEach(() => {
    db.prepare("DELETE FROM prestamos_jugadores").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'p2-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'p2-%'").run();
    db.prepare("DELETE FROM preferencias_dm WHERE userId LIKE 'p2-%'").run();
});

afterEach(() => {
    jest.restoreAllMocks();
});

beforeEach(sinAnimacionTienda);

test("/prestamo ver responde en privado con la portada por secciones en Components V2", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    proponer(luis, ana);
    const i = interaccion(ana, "prestamo", { isButton: () => false });
    i.options = { getSubcommand: () => "ver" };
    await comando.run(null, i);
    expect(i.deferReply).toHaveBeenCalledTimes(1);
    expect(i.deferReply.mock.calls[0][0].flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(i.reply).not.toHaveBeenCalled();
    const payload = i.editReply.mock.calls[0][0];
    comprobarV2(payload, { edicion: true });
    expect(texto(payload)).toContain("## PRÉSTAMOS");
    expect(texto(payload)).toContain("🗂️ Secciones");
    expect(texto(payload)).toContain("🧙 Préstamo del Duende");
    expect(texto(payload)).toContain("No tienes ningún préstamo del Duende.");
    expect(texto(payload)).toContain("🤝 Entre jugadores");
    expect(texto(payload)).toContain("1 recibido");
    expect(ids(payload)).toContain("prest_entre");
    expect(ids(payload)).not.toContain("prest_sel");
});

test("/prestamo proponer manda el DM de propuesta en V2 y avisa si los DM están cerrados", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const intentar = jest.spyOn(avisosDm, "intentarDm").mockResolvedValue("ok");
    const i = interaccion(ana, "prestamo", { isButton: () => false });
    i.options = {
        getSubcommand: () => "proponer",
        getUser: () => ({ id: luis, bot: false }),
        getInteger: (nombre) => ({ cantidad: 500, interes: 5, dias: 3 })[nombre],
    };
    await comando.run(null, i);
    const propuestaDm = intentar.mock.calls[0][2];
    comprobarV2(propuestaDm);
    expect(texto(propuestaDm)).toContain("### 🤝 Te ofrecen un préstamo");
    expect(texto(propuestaDm)).toContain(`${ana} te presta **500** 🪙`);
    expect(ids(propuestaDm)).toEqual([expect.stringMatching(/^prest_aceptar_\d+$/), expect.stringMatching(/^prest_rechazar_\d+$/)]);
    expect(i.reply).not.toHaveBeenCalled();
    const respuesta = i.editReply.mock.calls[0][0];
    comprobarV2(respuesta, { edicion: true });
    expect(respuesta.flags & EPHEMERAL).toBe(0);
    expect(texto(respuesta)).toContain("Propuesta enviada por DM");

    intentar.mockResolvedValueOnce("cerrado");
    const otra = interaccion(ana, "prestamo", { isButton: () => false });
    otra.options = {
        getSubcommand: () => "proponer",
        getUser: () => ({ id: luis, bot: false }),
        getInteger: (nombre) => ({ cantidad: 100, interes: 0, dias: 1 })[nombre],
    };
    await comando.run(null, otra);
    expect(otra.editReply).toHaveBeenCalledTimes(1);
    expect(texto(otra.editReply.mock.calls[0][0])).toMatch(/DM cerrados/);
    expect(prestamos.deUsuario(luis).recibidos).toHaveLength(2);
});

test("los botones, desplegables y formularios de un panel antiguo pasan a V2", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const propuesta = proponer(ana, luis);
    const abierto = activo(ana, luis);

    const inicio = interaccion(ana, "prest_inicio");
    await comando.handleButton(null, inicio);
    expect(inicio.deferUpdate).toHaveBeenCalledTimes(1);
    const panel = inicio.editReply.mock.calls[0][0];
    comprobarV2(panel, { edicion: true });
    expect(texto(panel)).toContain("### 🤝 Entre jugadores");
    expect(texto(panel)).toContain(`### #${propuesta.id} · A <@${luis}>`);

    const elegir = interaccion(ana, "prest_sel", { values: [String(propuesta.id)] });
    await comando.handleSelect(null, elegir);
    comprobarV2(elegir.editReply.mock.calls[0][0], { edicion: true });
    expect(texto(elegir.editReply.mock.calls[0][0])).toContain("### 💰 Cantidades");
    expect(ids(elegir.editReply.mock.calls[0][0])).toContain(`prest_cancelar_${propuesta.id}`);

    const cancelar = interaccion(ana, `prest_cancelar_${propuesta.id}`);
    await comando.handleButton(null, cancelar);
    comprobarV2(cancelar.editReply.mock.calls[0][0], { edicion: true });
    expect(texto(cancelar.editReply.mock.calls[0][0])).toContain("Propuesta cancelada.");
    expect(prestamos.obtener(propuesta.id).estado).toBe("cancelado");

    const pagarParte = interaccion(luis, `prest_pagarparte_${abierto.id}`);
    await comando.handleButton(null, pagarParte);
    expect(pagarParte.showModal).toHaveBeenCalledTimes(1);
    expect(pagarParte.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`prest_modal_pagar_${abierto.id}`);

    dinero.pagar(luis, 500);
    const modal = interaccion(luis, `prest_modal_pagar_${abierto.id}`, {
        fields: { getTextInputValue: () => "100" },
    });
    await comando.handleModal(null, modal);
    comprobarV2(modal.editReply.mock.calls[0][0], { edicion: true });
    expect(texto(modal.editReply.mock.calls[0][0])).toContain("Has pagado **100** 🪙");
    expect(prestamos.obtener(abierto.id)).toMatchObject({ pagado: 100, falta: 1000 });
});

test("aceptar o rechazar un DM enviado antes del cambio funciona para su destinatario y para nadie más", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const fuera = nuevoUsuario();
    const aviso = jest.spyOn(avisosDm, "enviarAviso").mockResolvedValue(true);

    const propuesta = proponer(ana, luis);
    const aceptar = dm(luis, `prest_aceptar_${propuesta.id}`);
    await comando.handleButton(null, aceptar);
    comprobarV2(aceptar.editReply.mock.calls[0][0], { edicion: true });
    expect(texto(aceptar.editReply.mock.calls[0][0])).toContain("Aceptado");
    expect(prestamos.obtener(propuesta.id).estado).toBe("activo");
    expect(dinero.cuenta(luis).banco).toBe(11000);
    expect(dinero.cuenta(ana).banco).toBe(9000);
    expect(aviso).toHaveBeenCalledWith(
        {},
        ana,
        "prestamo_jugador",
        expect.objectContaining({ content: expect.stringMatching(/ha aceptado/) }),
    );

    const otra = proponer(ana, luis);
    const rechazarAntiguo = dm(luis, `prest_rechazar_${otra.id}`, {
        editReply: jest.fn(async () => {
            throw new Error("Discord: Components V2 no se puede editar en este mensaje");
        }),
    });
    await comando.handleButton(null, rechazarAntiguo);
    expect(rechazarAntiguo.editReply).toHaveBeenCalledTimes(1);
    expect(rechazarAntiguo.followUp).toHaveBeenCalledTimes(1);
    const privado = rechazarAntiguo.followUp.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain("Propuesta rechazada.");
    expect(prestamos.obtener(otra.id).estado).toBe("rechazado");

    const tercera = proponer(ana, luis);
    const ajeno = dm(fuera, `prest_aceptar_${tercera.id}`);
    await comando.handleButton(null, ajeno);
    comprobarV2(ajeno.editReply.mock.calls[0][0], { edicion: true });
    expect(texto(ajeno.editReply.mock.calls[0][0])).toContain("no es tuyo");
    expect(prestamos.obtener(tercera.id).estado).toBe("propuesto");
    expect(dinero.cuenta(luis).banco).toBe(11000);
    expect(dinero.cuenta(fuera).banco).toBe(10000);
});

test("otra persona no puede usar tus botones, desplegables ni formularios", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const fuera = nuevoUsuario();
    const propuesta = proponer(ana, luis);
    const bloqueado = activo(ana, luis);
    const panelDeAna = { message: { interaction: { user: { id: ana } } } };
    const fichaDeLuis = { message: { interaction: { user: { id: luis } } } };

    const cancelar = interaccion(fuera, `prest_cancelar_${propuesta.id}`, panelDeAna);
    await comando.handleButton(null, cancelar);
    expect(cancelar.update).not.toHaveBeenCalled();
    expect(cancelar.reply).toHaveBeenCalledTimes(1);
    expect(cancelar.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió este mensaje/);
    expect(prestamos.obtener(propuesta.id).estado).toBe("propuesto");

    const sel = interaccion(fuera, "prest_sel", { ...panelDeAna, values: [String(propuesta.id)] });
    await comando.handleSelect(null, sel);
    expect(sel.update).not.toHaveBeenCalled();
    expect(sel.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió este mensaje/);

    const modal = interaccion(fuera, `prest_modal_pagar_${bloqueado.id}`, {
        ...fichaDeLuis,
        fields: { getTextInputValue: () => "100" },
    });
    await comando.handleModal(null, modal);
    expect(modal.update).not.toHaveBeenCalled();
    expect(modal.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió este mensaje/);
    expect(prestamos.obtener(bloqueado.id).pagado).toBe(0);
});

test("pulsar dos veces seguidas no cobra ni entrega dos veces", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const aviso = jest.spyOn(avisosDm, "enviarAviso").mockResolvedValue(true);
    const propuesta = proponer(ana, luis);
    const a1 = dm(luis, `prest_aceptar_${propuesta.id}`);
    const a2 = dm(luis, `prest_aceptar_${propuesta.id}`);
    await Promise.all([comando.handleButton(null, a1), comando.handleButton(null, a2)]);
    expect(dinero.cuenta(luis).banco).toBe(11000);
    expect(dinero.cuenta(ana).banco).toBe(9000);
    expect(prestamos.obtener(propuesta.id).estado).toBe("activo");
    expect(aviso).toHaveBeenCalledTimes(1);
    const textosAceptar = [texto(a1.editReply.mock.calls[0][0]), texto(a2.editReply.mock.calls[0][0])];
    expect(textosAceptar.filter((t) => t.includes("Aceptado"))).toHaveLength(1);
    expect(textosAceptar.some((t) => t.includes("ya no está pendiente"))).toBe(true);

    const abierto = activo(ana, luis);
    dinero.pagar(luis, 2000);
    const p1 = interaccion(luis, `prest_pagartodo_${abierto.id}`);
    const p2 = interaccion(luis, `prest_pagartodo_${abierto.id}`);
    await Promise.all([comando.handleButton(null, p1), comando.handleButton(null, p2)]);
    expect(dinero.efectivo(luis)).toBe(900);
    expect(dinero.cuenta(ana).banco).toBe(9100);
    expect(prestamos.obtener(abierto.id).estado).toBe("devuelto");
    const textosPagar = [texto(p1.editReply.mock.calls[0][0]), texto(p2.editReply.mock.calls[0][0])];
    expect(textosPagar.filter((t) => t.includes("Has pagado **1100**"))).toHaveLength(1);
    expect(textosPagar.some((t) => t.includes("ya no está abierto"))).toBe(true);
});

test("si Discord no deja editar un mensaje antiguo de /prestamo, la pantalla se abre en un mensaje privado V2", async () => {
    const ana = nuevoUsuario();
    const luis = nuevoUsuario();
    const p = proponer(ana, luis);
    const rechaza = jest.fn(async () => {
        throw new Error("Discord: Components V2 no se puede editar en este mensaje");
    });
    const inicio = interaccion(ana, "prest_inicio", { editReply: rechaza });
    await comando.handleButton(null, inicio);
    expect(inicio.deferUpdate).toHaveBeenCalledTimes(1);
    expect(inicio.editReply).toHaveBeenCalledTimes(1);
    expect(inicio.update).not.toHaveBeenCalled();
    expect(inicio.followUp).toHaveBeenCalledTimes(1);
    const privado = inicio.followUp.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain("### 🤝 Entre jugadores");

    const sel = interaccion(ana, "prest_sel", { values: [String(p.id)], editReply: rechaza });
    await comando.handleSelect(null, sel);
    expect(sel.followUp).toHaveBeenCalledTimes(1);
    comprobarV2(sel.followUp.mock.calls[0][0]);
    expect(texto(sel.followUp.mock.calls[0][0])).toContain("### 💰 Cantidades");
});

test("la ficha de error sale en V2", () => {
    comprobarV2(pantallaPrestamo("p2-nadie", 999999));
});
