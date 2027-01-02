// 🔨 /subastas en Components V2 (#1313): todas las pantallas y acciones salen en V2, los mensajes antiguos en embed
// pasan al formato nuevo (o a un mensaje privado si Discord no deja editarlos) y pulsar dos veces no cobra ni entrega dos veces.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const subastas = require("../src/systems/subastas");
const comando = require("../src/commands/economia/subastas");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids, texto } = require("./helpers/v2");

const G = "g-subastas-v2";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

const nuevoUsuario = (efectivo = 5000) => {
    const id = `sv2-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const nuevoObjeto = (nombre = `Objeto ${++n}`) =>
    db.prepare("INSERT INTO objeto (nombre, descripcion, tipo) VALUES (?, ?, ?)").run(nombre, "Una descripción", "coleccionable")
        .lastInsertRowid;
const dar = (userId, objetoId) =>
    db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, '2027-01-02')").run(userId, objetoId);
const nuevaSubasta = (vendedor, extra = {}) => {
    const objetoId = extra.objetoId ?? nuevoObjeto();
    dar(vendedor, objetoId);
    const r = subastas.crear({ guildId: G, userId: vendedor, objetoId, precio: 100, incremento: 10, horas: 24, ...extra });
    if (!r.ok) throw new Error(r.motivo);
    return r.subasta;
};
const tiene = (userId, objetoId) =>
    db.prepare("SELECT COUNT(*) FROM inventario WHERE userId = ? AND itemId = ?").pluck().get(userId, objetoId);
const pujasDe = (subastaId) => db.prepare("SELECT COUNT(*) FROM subasta_pujas WHERE subasta_id = ?").pluck().get(subastaId);

beforeEach(() => {
    db.prepare("DELETE FROM subasta_pujas").run();
    db.prepare("DELETE FROM subastas").run();
    db.prepare("DELETE FROM inventario WHERE userId LIKE 'sv2-%'").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'sv2-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'sv2-%'").run();
    db.prepare("DELETE FROM impuestos_bote WHERE guildId = ?").run(G);
});

const interaccion = (userId, customId, extra = {}) => ({
    guildId: G,
    customId,
    user: { id: userId, username: userId, tag: userId, displayName: userId },
    client: {},
    // Un mensaje publicado antes del cambio, en embed clásico.
    message: {
        id: `msg-${++n}`,
        content: "",
        embeds: [{ data: { title: "Panel antiguo de subastas", description: "en embed" } }],
        interaction: { user: { id: userId } },
    },
    isButton: () => true,
    values: [],
    fields: { getTextInputValue: () => "" },
    reply: jest.fn(async () => ({ resource: { message: { id: `resp-${++n}` } } })),
    update: jest.fn(async () => {}),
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

test("/subastas responde en privado con el panel en Components V2 y los mismos textos y botones", async () => {
    const vendedor = nuevoUsuario();
    const s = nuevaSubasta(vendedor);
    const u = nuevoUsuario();
    const i = interaccion(u, "subastas", { isButton: () => false });
    await comando.run(null, i);
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    comprobarV2(payload);
    expect(payload.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(payload)).toContain("## 🔨 Subastas · 🔨 Abiertas");
    expect(texto(payload)).toContain(`**#${s.id}**`);
    expect(texto(payload)).toContain("Comisión del 5 % al vendedor.");
    expect(ids(payload)).toEqual(
        expect.arrayContaining(["subastas_vista_activas", "subastas_vista_pujas", "subastas_vista_mias", "subastas_nueva"]),
    );
    expect(ids(payload)).toContain(`subastas_ver_${s.id}`);
});

test("las vistas, páginas, ficha y elegir objeto de un panel anterior pasan a V2", async () => {
    const vendedor = nuevoUsuario();
    const otroVendedor = nuevoUsuario();
    const u = nuevoUsuario();
    for (let k = 0; k < 3; k++) nuevaSubasta(vendedor);
    for (let k = 0; k < 3; k++) nuevaSubasta(otroVendedor);
    const s = subastas.abiertas().find((x) => x.vendedor === vendedor);
    for (let k = 0; k < 26; k++) dar(u, nuevoObjeto());
    subastas.pujar(s.id, u.id, 100);

    const botones = [
        ["subastas_vista_activas", (p) => expect(texto(p)).toContain("## 🔨 Subastas · 🔨 Abiertas")],
        ["subastas_vista_pujas", (p) => expect(texto(p)).toContain("## 🔨 Subastas · 🙋 Mis pujas")],
        ["subastas_vista_mias", (p) => expect(texto(p)).toContain("## 🔨 Subastas · 📦 Mis subastas")],
        ["subastas_pag_activas_1", (p) => expect(texto(p)).toContain("Página 2 de 2")],
        ["subastas_nueva", (p) => expect(ids(p)).toContain("subastas_sel_objeto")],
        ["subastas_objetos_1", (p) => expect(ids(p)).toContain("subastas_objetos_0")],
    ];
    for (const [customId, comprobar] of botones) {
        const i = interaccion(u, customId);
        await comando.handleButton(null, i);
        expect({ id: customId, update: i.update.mock.calls.length }).toEqual({ id: customId, update: 1 });
        const payload = i.update.mock.calls[0][0];
        comprobarV2(payload, { edicion: true });
        comprobar(payload);
        expect(i.reply).not.toHaveBeenCalled();
    }

    const ver = interaccion(u, `subastas_ver_${s.id}`);
    await comando.handleButton(null, ver);
    const ficha = ver.update.mock.calls[0][0];
    comprobarV2(ficha, { edicion: true });
    expect(texto(ficha)).toContain(`## 🔨 #${s.id} · ${s.nombre}`);
    expect(texto(ficha)).toContain("Una puja en los 2 últimos minutos alarga el cierre 2 minutos");
    expect(ids(ficha)).toEqual(expect.arrayContaining([`subastas_pujar_${s.id}`, `subastas_ver_${s.id}`, "subastas_vista_activas"]));
    expect(ids(ficha)).not.toContain(`subastas_cancelar_${s.id}`);

    const inexistente = interaccion(u, "subastas_ver_999999");
    await comando.handleButton(null, inexistente);
    comprobarV2(inexistente.update.mock.calls[0][0], { edicion: true });
    expect(texto(inexistente.update.mock.calls[0][0])).toContain("❌ Esa subasta no existe.");

    const cerrada = nuevaSubasta(otroVendedor);
    db.prepare("UPDATE subastas SET estado = 'cerrada' WHERE id = ?").run(cerrada.id);
    const pujarCerrada = interaccion(u, `subastas_pujar_${cerrada.id}`);
    await comando.handleButton(null, pujarCerrada);
    comprobarV2(pujarCerrada.update.mock.calls[0][0], { edicion: true });
    expect(texto(pujarCerrada.update.mock.calls[0][0])).toContain("❌ Esta subasta ya está cerrada.");

    const pujar = interaccion(u, `subastas_pujar_${s.id}`);
    await comando.handleButton(null, pujar);
    expect(pujar.showModal).toHaveBeenCalledTimes(1);
    expect(pujar.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`subastas_modal_puja_${s.id}`);

    const noEsTuya = interaccion(u, `subastas_cancelar_${s.id}`);
    await comando.handleButton(null, noEsTuya);
    comprobarV2(noEsTuya.update.mock.calls[0][0], { edicion: true });
    expect(texto(noEsTuya.update.mock.calls[0][0])).toContain("❌ Esta subasta no es tuya.");
});

test("elegir objeto, pujar y crear desde el formulario funcionan y sus errores salen en V2", async () => {
    const vendedor = nuevoUsuario();
    const u = nuevoUsuario(1000);
    const s = nuevaSubasta(vendedor);
    const objeto = nuevoObjeto("Reliquia");
    dar(u, objeto);

    const sel = interaccion(u, "subastas_sel_objeto", { values: [String(objeto)] });
    await comando.handleSelect(null, sel);
    expect(sel.showModal).toHaveBeenCalledTimes(1);
    expect(sel.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`subastas_modal_crear_${objeto}`);

    const selMalo = interaccion(u, "subastas_sel_objeto", { values: ["999999"] });
    await comando.handleSelect(null, selMalo);
    comprobarV2(selMalo.update.mock.calls[0][0], { edicion: true });
    expect(texto(selMalo.update.mock.calls[0][0])).toContain("❌ Ya no tienes ese objeto.");

    const campos = (valores) => ({ getTextInputValue: (id) => valores[id] ?? "" });
    const pujaBaja = interaccion(u, `subastas_modal_puja_${s.id}`, { fields: campos({ cantidad: "1" }) });
    await comando.handleModal(null, pujaBaja);
    comprobarV2(pujaBaja.update.mock.calls[0][0], { edicion: true });
    expect(texto(pujaBaja.update.mock.calls[0][0])).toContain("❌ La puja mínima es de");
    expect(dinero.efectivo(u)).toBe(1000);

    const pujaBien = interaccion(u, `subastas_modal_puja_${s.id}`, { fields: campos({ cantidad: "100" }) });
    await comando.handleModal(null, pujaBien);
    comprobarV2(pujaBien.update.mock.calls[0][0], { edicion: true });
    expect(texto(pujaBien.update.mock.calls[0][0])).toContain("💰 ¡Pujado! Vas ganando con **100** 🪙");
    expect(dinero.efectivo(u)).toBe(900);

    const crearMal = interaccion(u, `subastas_modal_crear_${objeto}`, {
        fields: campos({ precio: "100", incremento: "10", horas: "12" }),
    });
    await comando.handleModal(null, crearMal);
    comprobarV2(crearMal.update.mock.calls[0][0], { edicion: true });
    expect(texto(crearMal.update.mock.calls[0][0])).toContain("❌ La subasta dura 24 o 48 horas.");
    expect(tiene(u, objeto)).toBe(1);

    const crearBien = interaccion(u, `subastas_modal_crear_${objeto}`, {
        fields: campos({ precio: "150", incremento: "20", horas: "48" }),
    });
    await comando.handleModal(null, crearBien);
    comprobarV2(crearBien.update.mock.calls[0][0], { edicion: true });
    expect(texto(crearBien.update.mock.calls[0][0])).toContain("🔨 ¡Subasta abierta!");
    expect(texto(crearBien.update.mock.calls[0][0])).toContain("Salida **150** 🪙");
    const nuevaId = db.prepare("SELECT id FROM subastas WHERE vendedor = ? AND objetoId = ?").pluck().get(u, objeto);
    expect(ids(crearBien.update.mock.calls[0][0])).toEqual(expect.arrayContaining([`subastas_ver_${nuevaId}`, "subastas_vista_mias"]));
    expect(tiene(u, objeto)).toBe(0);
});

test("si Discord no deja editar un mensaje antiguo, la pantalla se abre en un mensaje privado V2", async () => {
    const vendedor = nuevoUsuario();
    const u = nuevoUsuario();
    const s = nuevaSubasta(vendedor);
    const rechaza = jest.fn(async () => {
        throw new Error("Discord: Components V2 no se puede editar en este mensaje");
    });

    const ver = interaccion(u, `subastas_ver_${s.id}`, { update: rechaza });
    await comando.handleButton(null, ver);
    expect(ver.update).toHaveBeenCalledTimes(1);
    expect(ver.reply).toHaveBeenCalledTimes(1);
    const privado = ver.reply.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain(`## 🔨 #${s.id}`);
    expect(ids(privado)).toContain(`subastas_pujar_${s.id}`);

    const selMalo = interaccion(u, "subastas_sel_objeto", { values: ["999999"], update: rechaza });
    await comando.handleSelect(null, selMalo);
    expect(selMalo.reply).toHaveBeenCalledTimes(1);
    comprobarV2(selMalo.reply.mock.calls[0][0]);
    expect(texto(selMalo.reply.mock.calls[0][0])).toContain("❌ Ya no tienes ese objeto.");

    const modal = interaccion(u, `subastas_modal_puja_${s.id}`, {
        update: rechaza,
        fields: { getTextInputValue: () => "100" },
    });
    await comando.handleModal(null, modal);
    expect(modal.reply).toHaveBeenCalledTimes(1);
    const privadoModal = modal.reply.mock.calls[0][0];
    comprobarV2(privadoModal);
    expect(privadoModal.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privadoModal)).toContain("💰 ¡Pujado! Vas ganando con **100** 🪙");
});

test("otra persona no puede usar tus botones, selects ni modales", async () => {
    const vendedor = nuevoUsuario();
    const ajeno = nuevoUsuario();
    const s = nuevaSubasta(vendedor);
    const mensajeDeVendedor = { message: { interaction: { user: { id: vendedor } } } };

    const cancelar = interaccion(ajeno, `subastas_cancelar_${s.id}`, mensajeDeVendedor);
    await comando.handleButton(null, cancelar);
    expect(cancelar.update).not.toHaveBeenCalled();
    expect(cancelar.reply).toHaveBeenCalledTimes(1);
    expect(cancelar.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió las subastas/);
    expect(subastas.obtener(s.id).estado).toBe("abierta");

    const sel = interaccion(ajeno, "subastas_sel_objeto", { ...mensajeDeVendedor, values: ["1"] });
    await comando.handleSelect(null, sel);
    expect(sel.showModal).not.toHaveBeenCalled();
    expect(sel.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió las subastas/);

    const modal = interaccion(ajeno, `subastas_modal_puja_${s.id}`, {
        ...mensajeDeVendedor,
        fields: { getTextInputValue: () => "100" },
    });
    await comando.handleModal(null, modal);
    expect(modal.update).not.toHaveBeenCalled();
    expect(modal.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió las subastas/);
    expect(pujasDe(s.id)).toBe(0);
});

test("pulsar dos veces seguidas no cobra ni entrega dos veces", async () => {
    const vendedor = nuevoUsuario();
    const u = nuevoUsuario(1000);
    const s = nuevaSubasta(vendedor);

    const p1 = interaccion(u, `subastas_modal_puja_${s.id}`, { fields: { getTextInputValue: () => "100" } });
    const p2 = interaccion(u, `subastas_modal_puja_${s.id}`, { fields: { getTextInputValue: () => "100" } });
    await Promise.all([comando.handleModal(null, p1), comando.handleModal(null, p2)]);
    expect(dinero.efectivo(u)).toBe(900);
    expect(pujasDe(s.id)).toBe(1);
    const textosPuja = [texto(p1.update.mock.calls[0][0]), texto(p2.update.mock.calls[0][0])];
    expect(textosPuja.filter((t) => t.includes("¡Pujado!"))).toHaveLength(1);
    expect(textosPuja.some((t) => t.includes("Ya vas ganando"))).toBe(true);

    const objeto = nuevoObjeto("Único");
    const cancelable = nuevaSubasta(vendedor, { objetoId: objeto });
    const c1 = interaccion(vendedor, `subastas_cancelar_${cancelable.id}`);
    const c2 = interaccion(vendedor, `subastas_cancelar_${cancelable.id}`);
    await Promise.all([comando.handleButton(null, c1), comando.handleButton(null, c2)]);
    expect(tiene(vendedor, objeto)).toBe(1);
    const textosCancelar = [texto(c1.update.mock.calls[0][0]), texto(c2.update.mock.calls[0][0])];
    expect(textosCancelar.filter((t) => t.includes("Subasta cancelada"))).toHaveLength(1);
    expect(textosCancelar.some((t) => t.includes("ya está cerrada"))).toBe(true);

    const objetoCrear = nuevoObjeto("Para crear");
    dar(u, objetoCrear);
    const campos = { getTextInputValue: (id) => ({ precio: "100", incremento: "10", horas: "24" })[id] ?? "" };
    const n1 = interaccion(u, `subastas_modal_crear_${objetoCrear}`, { fields: campos });
    const n2 = interaccion(u, `subastas_modal_crear_${objetoCrear}`, { fields: campos });
    await Promise.all([comando.handleModal(null, n1), comando.handleModal(null, n2)]);
    expect(tiene(u, objetoCrear)).toBe(0);
    const creadas = db.prepare("SELECT COUNT(*) FROM subastas WHERE vendedor = ?").pluck().get(u);
    expect(creadas).toBe(1);
    const textosCrear = [texto(n1.update.mock.calls[0][0]), texto(n2.update.mock.calls[0][0])];
    expect(textosCrear.filter((t) => t.includes("¡Subasta abierta!"))).toHaveLength(1);
    expect(textosCrear.some((t) => t.includes("Ya no tienes ese objeto"))).toBe(true);
});
