// 🔨 /subastas en Components V2 (#1313, #1322): la lista por filas con cabecera dibujada, el botón Abrir en las tres
// vistas, la portada de secciones, los mensajes publicados en embed que pasan a V2 (o a un mensaje privado si Discord
// no deja editarlos), la respuesta antes de dibujar con respaldo sin imagen, la propiedad y el doble clic.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const subastas = require("../src/systems/subastas");
const comando = require("../src/commands/economia/subastas");
const { pantallaSubastas } = require("../src/paneles/subastas");
const dibujo = require("../src/paneles/tiendaDibujo");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { ids, texto, botones } = require("./helpers/v2");
const { sinAnimacionTienda } = require("./helpers/animacionTienda");

const G = "g-subastas-v2";
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;

const nuevoUsuario = (efectivo = 5000) => {
    const id = `sv2-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const nuevoObjeto = (nombre = `Objeto ${++n}`, tipo = "coleccionable") =>
    db.prepare("INSERT INTO objeto (nombre, descripcion, tipo) VALUES (?, ?, ?)").run(nombre, "Una descripción", tipo).lastInsertRowid;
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
    limpiarCachesImagen();
    db.prepare("DELETE FROM subasta_pujas").run();
    db.prepare("DELETE FROM subastas").run();
    db.prepare("DELETE FROM inventario WHERE userId LIKE 'sv2-%'").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE 'sv2-%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE 'sv2-%'").run();
    db.prepare("DELETE FROM impuestos_bote WHERE guildId = ?").run(G);
});
afterEach(() => jest.restoreAllMocks());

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

beforeEach(sinAnimacionTienda);

test("/subastas responde en privado con la lista por filas en Components V2", async () => {
    const vendedor = nuevoUsuario();
    const s = nuevaSubasta(vendedor);
    const u = nuevoUsuario();
    const i = interaccion(u, "subastas", { isButton: () => false });
    await comando.run(null, i);
    expect(i.deferReply).toHaveBeenCalledTimes(1);
    expect(i.deferReply.mock.calls[0][0].flags & EPHEMERAL).toBe(EPHEMERAL);
    const payload = editado(i);
    comprobarV2(payload, { edicion: true });
    expect(i.update).not.toHaveBeenCalled();
    expect(i.reply).not.toHaveBeenCalled();
    expect(texto(payload)).toContain("## CASA DE SUBASTAS");
    expect(texto(payload)).toContain(`### #${s.id} ·`);
    expect(texto(payload)).toContain("Se puja con efectivo");
    expect(botones(payload).find((b) => b.custom_id === `subastas_ver_${s.id}`).label).toBe("Abrir ▸");
    expect(ids(payload)).toEqual(
        expect.arrayContaining([
            "subastas_vista_activas",
            "subastas_vista_pujas",
            "subastas_vista_mias",
            "subastas_nueva",
            "subastas_info",
            "subastas_portada",
        ]),
    );
});

test("se responde antes de dibujar y la cabecera dibujada se manda en la lista", async () => {
    const vendedor = nuevoUsuario();
    nuevaSubasta(vendedor);
    const u = nuevoUsuario();
    const orden = [];
    jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        return Buffer.from("png-de-prueba");
    });
    const i = interaccion(u, "subastas", { isButton: () => false, guild: { id: G, name: "Bosque" } });
    i.deferReply.mockImplementation(async () => {
        orden.push("defer");
    });
    await comando.run(null, i);
    expect(orden).toEqual(["defer", "dibujo"]);
    const payload = editado(i);
    comprobarV2(payload, { edicion: true });
    expect(payload.files).toHaveLength(1);
    expect(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v))).toContain('"type":12');
});

test("si el dibujo de la cabecera falla, la lista sale sin imagen con el texto", async () => {
    const vendedor = nuevoUsuario();
    const s = nuevaSubasta(vendedor);
    const u = nuevoUsuario();
    const orden = [];
    jest.spyOn(dibujo, "renderizarCabecera").mockImplementation(async () => {
        orden.push("dibujo");
        throw new Error("sin fuente");
    });
    const i = interaccion(u, "subastas_vista_activas", {
        guild: { id: G, name: "Bosque" },
        deferUpdate: jest.fn(async () => {
            orden.push("defer");
        }),
    });
    await comando.handleButton(null, i);
    expect(orden).toEqual(["defer", "dibujo"]);
    const payload = editado(i);
    comprobarV2(payload, { edicion: true });
    expect(payload.files).toBeUndefined();
    expect(texto(payload)).toContain("## CASA DE SUBASTAS");
    expect(texto(payload)).toContain(`### #${s.id} ·`);
});

test("las vistas, páginas, secciones, ficha y elegir objeto de un panel anterior pasan a V2", async () => {
    const vendedor = nuevoUsuario();
    const otroVendedor = nuevoUsuario();
    const u = nuevoUsuario();
    for (let k = 0; k < 3; k++) nuevaSubasta(vendedor);
    for (let k = 0; k < 3; k++) nuevaSubasta(otroVendedor);
    const s = subastas.abiertas().find((x) => x.vendedor === vendedor);
    for (let k = 0; k < 26; k++) dar(u, nuevoObjeto());
    subastas.pujar(s.id, u.id, 100);

    const botonesLista = [
        ["subastas_vista_activas", (p) => expect(texto(p)).toContain("### 🔨 Abiertas")],
        ["subastas_vista_pujas", (p) => expect(texto(p)).toContain("### 🙋 Mis pujas")],
        ["subastas_vista_mias", (p) => expect(texto(p)).toContain("### 📦 Mis subastas")],
        ["subastas_pag_activas_1", (p) => expect(texto(p)).toMatch(/página 2 de 2/i)],
        [
            "subastas_portada",
            (p) =>
                expect(ids(p)).toEqual(expect.arrayContaining(["subastas_vista_activas", "subastas_vista_pujas", "subastas_vista_mias"])),
        ],
        ["subastas_nueva", (p) => expect(ids(p)).toContain("subastas_sel_objeto")],
        ["subastas_objetos_1", (p) => expect(ids(p)).toContain("subastas_objetos_0")],
    ];
    for (const [customId, comprobar] of botonesLista) {
        const i = interaccion(u, customId);
        await comando.handleButton(null, i);
        expect({ id: customId, deferUpdate: i.deferUpdate.mock.calls.length }).toEqual({ id: customId, deferUpdate: 1 });
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        const payload = editado(i);
        comprobarV2(payload, { edicion: true });
        comprobar(payload);
    }

    const ver = interaccion(u, `subastas_ver_${s.id}`);
    await comando.handleButton(null, ver);
    const ficha = editado(ver);
    comprobarV2(ficha, { edicion: true });
    expect(texto(ficha)).toContain(`## 🔨 #${s.id} · ${s.nombre}`);
    expect(texto(ficha)).toContain("Una puja en los 2 últimos minutos alarga el cierre 2 minutos");
    expect(ids(ficha)).toEqual(expect.arrayContaining([`subastas_pujar_${s.id}`, `subastas_ver_${s.id}`, "subastas_vista_activas"]));
    expect(ids(ficha)).not.toContain(`subastas_cancelar_${s.id}`);

    const inexistente = interaccion(u, "subastas_ver_999999");
    await comando.handleButton(null, inexistente);
    comprobarV2(editado(inexistente), { edicion: true });
    expect(texto(editado(inexistente))).toContain("❌ Esa subasta no existe.");

    const cerrada = nuevaSubasta(otroVendedor);
    db.prepare("UPDATE subastas SET estado = 'cerrada' WHERE id = ?").run(cerrada.id);
    const pujarCerrada = interaccion(u, `subastas_pujar_${cerrada.id}`);
    await comando.handleButton(null, pujarCerrada);
    comprobarV2(editado(pujarCerrada), { edicion: true });
    expect(texto(editado(pujarCerrada))).toContain("❌ Esta subasta ya está cerrada.");

    const pujar = interaccion(u, `subastas_pujar_${s.id}`);
    await comando.handleButton(null, pujar);
    expect(pujar.showModal).toHaveBeenCalledTimes(1);
    expect(pujar.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`subastas_modal_puja_${s.id}`);

    const noEsTuya = interaccion(u, `subastas_cancelar_${s.id}`);
    await comando.handleButton(null, noEsTuya);
    comprobarV2(editado(noEsTuya), { edicion: true });
    expect(texto(editado(noEsTuya))).toContain("❌ Esta subasta no es tuya.");
});

test("ℹ️ Info responde en privado con la explicación en V2 sin editar el mensaje", async () => {
    const u = nuevoUsuario();
    const i = interaccion(u, "subastas_info");
    await comando.handleButton(null, i);
    expect(i.reply).toHaveBeenCalledTimes(1);
    const payload = i.reply.mock.calls[0][0];
    comprobarV2(payload);
    expect(payload.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(payload)).toContain("Cómo funcionan las subastas");
    expect(i.deferUpdate).not.toHaveBeenCalled();
    expect(i.editReply).not.toHaveBeenCalled();
});

test("Abrir lleva a la subasta correcta en las tres vistas, también en páginas que no son la primera", async () => {
    const v1 = nuevoUsuario(1000);
    const v2 = nuevoUsuario(1000);
    const u = nuevoUsuario(50000);
    const abiertas = [];
    for (let k = 0; k < 3; k++) abiertas.push(nuevaSubasta(v1));
    for (let k = 0; k < 3; k++) abiertas.push(nuevaSubasta(v2));
    for (const s of abiertas) subastas.pujar(s.id, u, 100);
    const abrirTodas = async (userId, vista, esperadas) => {
        const vistas = new Set();
        for (let pagina = 0; pagina < 4; pagina++) {
            const p = pantallaSubastas(userId, vista, pagina);
            const filas = ids(p).filter((x) => x.startsWith("subastas_ver_"));
            if (!filas.length) break;
            for (const id of filas) {
                const sid = Number(id.slice("subastas_ver_".length));
                vistas.add(sid);
                const i = interaccion(userId, id);
                await comando.handleButton(null, i);
                expect(texto(editado(i))).toContain(`## 🔨 #${sid}`);
            }
        }
        expect([...vistas].sort((a, b) => a - b)).toEqual([...esperadas].sort((a, b) => a - b));
    };
    await abrirTodas(
        u,
        "activas",
        abiertas.map((s) => s.id),
    );
    expect(ids(pantallaSubastas(u, "pujas", 1))).toEqual(expect.arrayContaining([expect.stringMatching(/^subastas_ver_/)]));
    await abrirTodas(
        u,
        "pujas",
        abiertas.map((s) => s.id),
    );
    const mias = [];
    for (let k = 0; k < 5; k++) mias.push(nuevaSubasta(u));
    for (const s of mias) db.prepare("UPDATE subastas SET estado = 'cerrada', precio_final = 100 WHERE id = ?").run(s.id);
    for (let k = 0; k < 4; k++) mias.push(nuevaSubasta(u));
    expect(ids(pantallaSubastas(u, "mias", 1))).toEqual(expect.arrayContaining([expect.stringMatching(/^subastas_ver_/)]));
    await abrirTodas(
        u,
        "mias",
        mias.map((s) => s.id),
    );
});

test("sin subastas se ve un aviso en cada vista", () => {
    const vacio = "sv2-vacio";
    const avisos = {
        activas: "No hay subastas abiertas",
        pujas: "No has pujado en ninguna subasta abierta",
        mias: "No has subastado nada todavía",
    };
    for (const [vista, aviso] of Object.entries(avisos)) {
        const payload = pantallaSubastas(vacio, vista);
        comprobarV2(payload);
        expect(texto(payload)).toContain(aviso);
        expect(ids(payload).filter((x) => x.startsWith("subastas_ver_"))).toEqual([]);
    }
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
    comprobarV2(editado(selMalo), { edicion: true });
    expect(texto(editado(selMalo))).toContain("❌ Ya no tienes ese objeto.");

    const campos = (valores) => ({ getTextInputValue: (id) => valores[id] ?? "" });
    const pujaBaja = interaccion(u, `subastas_modal_puja_${s.id}`, { fields: campos({ cantidad: "1" }) });
    await comando.handleModal(null, pujaBaja);
    comprobarV2(editado(pujaBaja), { edicion: true });
    expect(texto(editado(pujaBaja))).toContain("❌ La puja mínima es de");
    expect(dinero.efectivo(u)).toBe(1000);

    const pujaBien = interaccion(u, `subastas_modal_puja_${s.id}`, { fields: campos({ cantidad: "100" }) });
    await comando.handleModal(null, pujaBien);
    comprobarV2(editado(pujaBien), { edicion: true });
    expect(texto(editado(pujaBien))).toContain("💰 ¡Pujado! Vas ganando con **100** 🪙");
    expect(dinero.efectivo(u)).toBe(900);

    const crearMal = interaccion(u, `subastas_modal_crear_${objeto}`, {
        fields: campos({ precio: "100", incremento: "10", horas: "12" }),
    });
    await comando.handleModal(null, crearMal);
    comprobarV2(editado(crearMal), { edicion: true });
    expect(texto(editado(crearMal))).toContain("❌ La subasta dura 24 o 48 horas.");
    expect(tiene(u, objeto)).toBe(1);

    const crearBien = interaccion(u, `subastas_modal_crear_${objeto}`, {
        fields: campos({ precio: "150", incremento: "20", horas: "48" }),
    });
    await comando.handleModal(null, crearBien);
    comprobarV2(editado(crearBien), { edicion: true });
    expect(texto(editado(crearBien))).toContain("🔨 ¡Subasta abierta!");
    expect(texto(editado(crearBien))).toContain("**Salida:** 150 🪙");
    const nuevaId = db.prepare("SELECT id FROM subastas WHERE vendedor = ? AND objetoId = ?").pluck().get(u, objeto);
    expect(ids(editado(crearBien))).toEqual(expect.arrayContaining([`subastas_ver_${nuevaId}`, "subastas_vista_mias"]));
    expect(tiene(u, objeto)).toBe(0);
});

test("si una subasta se cierra o se borra entre la lista y Abrir, la ficha avisa sin romper", async () => {
    const vendedor = nuevoUsuario();
    const u = nuevoUsuario();
    const cerrada = nuevaSubasta(vendedor);
    db.prepare("UPDATE subastas SET estado = 'desierta' WHERE id = ?").run(cerrada.id);
    const i1 = interaccion(u, `subastas_ver_${cerrada.id}`);
    await comando.handleButton(null, i1);
    expect(texto(editado(i1))).toContain("⚪ sin pujas");

    const borrada = nuevaSubasta(vendedor);
    db.prepare("DELETE FROM subastas WHERE id = ?").run(borrada.id);
    const i2 = interaccion(u, `subastas_ver_${borrada.id}`);
    await comando.handleButton(null, i2);
    const p2 = editado(i2);
    comprobarV2(p2, { edicion: true });
    expect(texto(p2)).toContain("❌ Esa subasta no existe.");

    const sinObjeto = nuevaSubasta(vendedor);
    db.prepare("DELETE FROM objeto WHERE id = ?").run(sinObjeto.objetoId);
    expect(texto(pantallaSubastas(u, "activas"))).not.toContain(`### #${sinObjeto.id} ·`);
    const i3 = interaccion(u, `subastas_ver_${sinObjeto.id}`);
    await comando.handleButton(null, i3);
    expect(texto(editado(i3))).toContain("❌ Esa subasta no existe.");
});

test("datos de antes del cambio: nombres raros, tipo desconocido y estados viejos se pintan sin romper", () => {
    const vendedor = nuevoUsuario();
    const raro = "***<@123456789> @everyone ⚔️\n# falso ***";
    const objetoId = nuevoObjeto(raro, "tipo-raro");
    const s = nuevaSubasta(vendedor, { objetoId });
    const u = nuevoUsuario();
    const p = pantallaSubastas(u, "activas");
    comprobarV2(p);
    const t = texto(p);
    expect(t).toContain(`### #${s.id} · 📦`);
    expect(t).not.toContain("<@123456789>");
    expect(t).not.toContain("@everyone");
    expect(t).not.toContain("\n# falso");
    db.prepare("UPDATE subastas SET estado = 'cerrada', precio_final = NULL, ganador = NULL WHERE id = ?").run(s.id);
    const mias = pantallaSubastas(vendedor, "mias");
    comprobarV2(mias);
    expect(texto(mias)).toContain("✅ vendida");
});

test("si Discord no deja editar un mensaje antiguo, la pantalla se abre en un mensaje privado V2", async () => {
    const vendedor = nuevoUsuario();
    const u = nuevoUsuario();
    const s = nuevaSubasta(vendedor);
    const rechaza = () =>
        jest.fn(async () => {
            throw new Error("Discord: Components V2 no se puede editar en este mensaje");
        });

    const ver = interaccion(u, `subastas_ver_${s.id}`, { editReply: rechaza() });
    await comando.handleButton(null, ver);
    expect(ver.deferUpdate).toHaveBeenCalledTimes(1);
    expect(ver.update).not.toHaveBeenCalled();
    expect(ver.editReply).toHaveBeenCalledTimes(1);
    expect(ver.followUp).toHaveBeenCalledTimes(1);
    const privado = ver.followUp.mock.calls[0][0];
    comprobarV2(privado);
    expect(privado.flags & EPHEMERAL).toBe(EPHEMERAL);
    expect(texto(privado)).toContain(`## 🔨 #${s.id}`);
    expect(ids(privado)).toContain(`subastas_pujar_${s.id}`);

    const lista = interaccion(u, "subastas_vista_activas", { editReply: rechaza() });
    await comando.handleButton(null, lista);
    expect(lista.editReply).toHaveBeenCalledTimes(1);
    expect(lista.followUp).toHaveBeenCalledTimes(1);
    comprobarV2(lista.followUp.mock.calls[0][0]);
    expect(texto(lista.followUp.mock.calls[0][0])).toContain(`### #${s.id} ·`);

    const selMalo = interaccion(u, "subastas_sel_objeto", { values: ["999999"], editReply: rechaza() });
    await comando.handleSelect(null, selMalo);
    expect(selMalo.followUp).toHaveBeenCalledTimes(1);
    comprobarV2(selMalo.followUp.mock.calls[0][0]);
    expect(texto(selMalo.followUp.mock.calls[0][0])).toContain("❌ Ya no tienes ese objeto.");

    const modal = interaccion(u, `subastas_modal_puja_${s.id}`, {
        editReply: rechaza(),
        fields: { getTextInputValue: () => "100" },
    });
    await comando.handleModal(null, modal);
    expect(modal.followUp).toHaveBeenCalledTimes(1);
    const privadoModal = modal.followUp.mock.calls[0][0];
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
    expect(cancelar.deferUpdate).not.toHaveBeenCalled();
    expect(cancelar.reply).toHaveBeenCalledTimes(1);
    expect(cancelar.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió las subastas/);
    expect(subastas.obtener(s.id).estado).toBe("abierta");

    const abrir = interaccion(ajeno, `subastas_ver_${s.id}`, mensajeDeVendedor);
    await comando.handleButton(null, abrir);
    expect(abrir.deferUpdate).not.toHaveBeenCalled();
    expect(abrir.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió las subastas/);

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
    expect(modal.deferUpdate).not.toHaveBeenCalled();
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
    const textosPuja = [texto(editado(p1)), texto(editado(p2))];
    expect(textosPuja.filter((t) => t.includes("¡Pujado!"))).toHaveLength(1);
    expect(textosPuja.some((t) => t.includes("Ya vas ganando"))).toBe(true);

    const objeto = nuevoObjeto("Único");
    const cancelable = nuevaSubasta(vendedor, { objetoId: objeto });
    const c1 = interaccion(vendedor, `subastas_cancelar_${cancelable.id}`);
    const c2 = interaccion(vendedor, `subastas_cancelar_${cancelable.id}`);
    await Promise.all([comando.handleButton(null, c1), comando.handleButton(null, c2)]);
    expect(tiene(vendedor, objeto)).toBe(1);
    const textosCancelar = [texto(editado(c1)), texto(editado(c2))];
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
    const textosCrear = [texto(editado(n1)), texto(editado(n2))];
    expect(textosCrear.filter((t) => t.includes("¡Subasta abierta!"))).toHaveLength(1);
    expect(textosCrear.some((t) => t.includes("Ya no tienes ese objeto"))).toBe(true);
});
