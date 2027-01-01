// #1257: 💰 Economía por secciones que se abren en Components V2. Portada corta, las cinco secciones con sus
// acciones y datos, préstamo y aviso, economía ajena y oculta, límites de Discord (40 componentes, 4.000
// caracteres) y customId sin repetir, acciones que vuelven a su sección, botones antiguos y animación del donut.
const { GifReader } = require("omggif");
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { fmtNumero } = require("../src/core/formato");
const dinero = require("../src/systems/dinero");
const prestamos = require("../src/systems/prestamos");
const privacidad = require("../src/systems/privacidadEconomia");
const economia = require("../src/paneles/economia");
const { EXPLICACION, lineasEvolucion } = require("../src/paneles/economiaCampos");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilDinero = require("../src/perfil/dinero");
const negociosPanel = require("../src/paneles/negocios");
const encargosPanel = require("../src/paneles/encargos");
const invitacionesPanel = require("../src/paneles/invitaciones");
const limitePanel = require("../src/paneles/limitePerdidas");
const seguroPanel = require("../src/paneles/seguroAntirrobo");
const depositoPanel = require("../src/paneles/deposito");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

const G = "g-eco-1257";
// Reloj fijado al 29/12/2026 para que los tests no dependan del día en que se ejecutan; los timers siguen siendo reales.
const RELOJ = Date.UTC(2026, 11, 29, 12, 0);
const TIMERS_REALES = [
    "hrtime",
    "nextTick",
    "performance",
    "queueMicrotask",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "requestIdleCallback",
    "cancelIdleCallback",
    "setImmediate",
    "clearImmediate",
    "setInterval",
    "clearInterval",
    "setTimeout",
    "clearTimeout",
];
const fijarReloj = () => jest.useFakeTimers({ now: RELOJ, doNotFake: TIMERS_REALES });
let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});
function guildDe(id = G, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Bosque Encantado",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => null,
    };
}

function cuenta(id, { efectivo = 1000, banco = 2000, negro = 0, ttcl = 0 } = {}) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ?, negro = ? WHERE userId = ?").run(efectivo, banco, negro, id);
    if (ttcl > 0) db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(id, ttcl);
    return id;
}
function datosCompletos(id) {
    cuenta(id, { efectivo: 8295, banco: 48200, negro: 2400, ttcl: 12.5 });
    db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, 150, '{}')").run(
        id,
        new Date().toISOString(),
    );
    db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, -100, '{}')").run(
        id,
        new Date().toISOString(),
    );
    const hoy = new Date().toISOString().slice(0, 10);
    db.prepare("INSERT OR REPLACE INTO patrimonio_diario (userId, dia, total) VALUES (?, ?, 50000), (?, ?, 55000)").run(
        id,
        "2026-12-01",
        id,
        hoy,
    );
    db.prepare("INSERT OR REPLACE INTO patrimonio_usuario (userId, ultimo_ciclo) VALUES (?, ?)").run(id, Date.now());
    return id;
}

function interaccion(customId, extra = {}) {
    const respuesta = nuevo("resp");
    const userId = extra.user?.id || "u";
    return {
        customId,
        guild: guildDe(),
        guildId: G,
        channelId: "canal-muestra",
        user: { id: userId, username: userId, tag: userId, ...(extra.user || {}) },
        member: { id: userId, roles: { cache: new Map() } },
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: `nombre-${id}` })) } },
        message: {
            id: nuevo("msg"),
            flags: FLAG_V2,
            interaction: { user: { id: userId } },
            components: [],
            attachments: [],
        },
        isFromMessage: () => true,
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: respuesta } })),
        editReply: jest.fn(async () => ({ id: respuesta })),
        reply: jest.fn(async () => ({ id: respuesta })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

function comprobar(payload, nombre) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if ("content" in payload) expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
    if ("embeds" in payload) expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, largo: id.length <= 100 }).toEqual({ nombre, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    return payload;
}

beforeEach(() => {
    fijarReloj();
    limpiarCachesImagen();
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

test("las líneas de evolución avisan de pocos días con dd/mm y los días, y no si está completo", () => {
    expect(lineasEvolucion({ barras: "▁▃", desde: "2026-12-02", dias: 2, neto: 50, parcial: true })).toEqual([
        "`▁▃`",
        "Cambio neto (2 días): **+50** 🪙",
        "⚠️ Pocos días de datos: desde el 02/12 (2 de 30 días).",
    ]);
    expect(lineasEvolucion({ barras: "▁", desde: null, dias: 1, neto: 0, parcial: false })).toEqual([
        "`▁`",
        "Cambio neto (1 día): **0** 🪙",
    ]);
});

test("la portada y las cinco secciones caben en 40 componentes con préstamo y aviso", async () => {
    const u = datosCompletos(nuevo("lleno"));
    prestamos.aceptar(u, 1000, G);
    const guild = guildDe(G, [miembro(u, "DuendeDePrueba")]);
    const aviso = "🏦 Has ingresado **2.000** 🪙.";
    const cuentas = {};
    for (const seccion of [null, "mover", "retos", "seguridad", "evolucion", "fuera"]) {
        const payload = await economia.buildEconomia({
            viewerId: u,
            nombre: "DuendeDePrueba",
            guildId: G,
            guild,
            aviso,
            seccion,
        });
        const prep = await prepararImagen(interaccion("", { guild, user: { id: u } }), payload, { animada: false });
        expect(prep.conImagen).toBe(true);
        comprobar(prep.payload, seccion || "portada");
        cuentas[seccion || "portada"] = contarLimites(prep.payload).componentes;
        expect(texto(prep.payload)).toContain(aviso);
    }
    expect(cuentas.seguridad).toBe(37);
    expect(Math.max(...Object.values(cuentas))).toBeLessThanOrEqual(40);
});

test("la portada lleva las cinco secciones, el préstamo con Devolver y las pestañas y Más", async () => {
    const u = datosCompletos(nuevo("portada"));
    prestamos.aceptar(u, 1000, G);
    const p = comprobar(
        await economia.buildEconomia({ viewerId: u, nombre: "DuendeDePrueba", guildId: G, guild: guildDe(G, [miembro(u)]) }),
        "portada",
    );
    const t = texto(p);
    expect(t).toContain("### 🗂️ Secciones");
    expect(t).toContain("-# Elige qué parte de tu economía quieres ver.");
    for (const [titulo, resumen] of [
        ["💸 Mover y guardar", "Ingresar, sacar y transferir."],
        ["🎯 Retos y ajustes", "Encargos, invitaciones y negocios."],
        ["🛡️ Seguridad y ahorro", "Límite de pérdidas, seguro, depósito y ocultar."],
        ["📈 Evolución y patrimonio", "Últimos 30 días (📜 Movimientos), patrimonio y próximo cobro."],
        ["🧾 Fuera del gráfico", "ℹ️ Dinero negro, casino, objetos y cartera."],
    ]) {
        expect(t).toContain(`### ${titulo}\n-# ${resumen}`);
    }
    expect(ids(p)).toEqual(
        expect.arrayContaining([
            `perfil_ecosec_${u}_${u}_mover`,
            `perfil_ecosec_${u}_${u}_retos`,
            `perfil_ecosec_${u}_${u}_seguridad`,
            `perfil_ecosec_${u}_${u}_evolucion`,
            `perfil_ecosec_${u}_${u}_fuera`,
        ]),
    );
    expect(t).toContain("### 🧙 Préstamo del Duende\n-# Devuelve **");
    expect(ids(p)).toContain("dinero_prestamo_devolver");
    expect(ids(p)).toContain(`perfil_eco_${u}_${u}`);
    expect(ids(p)).toContain(`perfil_mas_${u}_${u}`);
    expect(botones(p).filter((b) => b.label === "Abrir ▸").length).toBe(5);
});

test("cada sección enseña sus acciones y datos, con el préstamo fijo y ◀ Secciones", async () => {
    const u = datosCompletos(nuevo("secciones"));
    prestamos.aceptar(u, 1000, G);
    const guild = guildDe(G, [miembro(u)]);
    const abrir = (seccion) => economia.buildEconomia({ viewerId: u, nombre: "DuendeDePrueba", guildId: G, guild, seccion });
    const mover = comprobar(await abrir("mover"), "mover");
    expect(texto(mover)).toContain("### 💸 Mover y guardar\n-# Sección abierta");
    expect(ids(mover)).toEqual(
        expect.arrayContaining([
            "dinero_ingresar_sec_mover",
            "dinero_sacar_sec_mover",
            "dinero_transferir_sec_mover",
            `perfil_ecosec_${u}_${u}`,
            "dinero_prestamo_devolver_sec_mover",
        ]),
    );
    const retos = comprobar(await abrir("retos"), "retos");
    expect(ids(retos)).toEqual(
        expect.arrayContaining(["encargos_ver_sec_retos", `perfil_eco_invitaciones_${u}_${u}_sec_retos`, "dinero_negocios_sec_retos"]),
    );
    const seguridad = comprobar(await abrir("seguridad"), "seguridad");
    expect(ids(seguridad)).toEqual(
        expect.arrayContaining([
            "dinero_limite_sec_seguridad",
            "dinero_seguro_sec_seguridad",
            "dinero_deposito_sec_seguridad",
            `dinero_privada_1_sec_seguridad`,
            `perfil_ecosec_${u}_${u}`,
        ]),
    );
    expect(texto(seguridad)).toContain("### 🙈 Ocultar mi economía y rankings");
    privacidad.fijar(u, true);
    const ocultaPropia = await abrir("seguridad");
    expect(texto(ocultaPropia)).toContain("### 👁️ Enseñar mi economía y rankings");
    expect(ids(ocultaPropia)).toContain("dinero_privada_0_sec_seguridad");
    privacidad.fijar(u, false);
    const evolucion = comprobar(await abrir("evolucion"), "evolucion");
    const tEvo = texto(evolucion);
    expect(tEvo).toContain("### 📈 Últimos 30 días");
    expect(tEvo).toContain("Cambio neto (2 días): **+5000** 🪙");
    expect(tEvo).toContain("### 🏦 Patrimonio");
    expect(tEvo).toContain("### ⏳ Próximo cobro de patrimonio");
    expect(ids(evolucion)).toContain(`dinero_mov_todo_0_${u}_sec_evolucion`);
    const fuera = comprobar(await abrir("fuera"), "fuera");
    const tFuera = texto(fuera);
    expect(tFuera).toContain("### 🥷 Dinero negro\n-# **2400** 🪙");
    expect(tFuera).toContain("Ganado **+150** 🪙 · perdido **-100** 🪙");
    expect(tFuera).toContain("### 🎒 Objetos");
    expect(tFuera).toContain("Cartera cripto");
    expect(ids(fuera)).toContain("dinero_info");
    // Con imagen no se repite el total de cripto que pinta el donut.
    expect(tFuera).not.toContain("Total ≈");
});

test("lo vacío no se enseña: sin dinero negro, cartera, próximo cobro ni 30 días", async () => {
    const u = cuenta(nuevo("vacio"), { efectivo: 50, banco: 0, negro: 0, ttcl: 0 });
    const guild = guildDe(G, [miembro(u)]);
    const abrir = (seccion) => economia.buildEconomia({ viewerId: u, nombre: "u", guildId: G, guild, seccion });
    const evolucion = await abrir("evolucion");
    const tEvo = texto(evolucion);
    expect(tEvo).not.toContain("📈 Últimos 30 días");
    expect(tEvo).not.toContain("⏳ Próximo cobro de patrimonio");
    expect(tEvo).toContain("📜 Movimientos");
    expect(ids(evolucion)).toContain(`dinero_mov_todo_0_${u}_sec_evolucion`);
    const fuera = await abrir("fuera");
    const tFuera = texto(fuera);
    expect(tFuera).not.toContain("Dinero negro");
    expect(tFuera).not.toContain("Cartera cripto");
    // El resto de datos de Fuera sigue saliendo aunque sea a cero.
    expect(tFuera).toContain("### 🎰 Casino");
    expect(tFuera).toContain("### 🎒 Objetos");
});

test("sin imagen salen en texto las cifras que pinta el donut y todas las acciones siguen", async () => {
    const u = datosCompletos(nuevo("texto"));
    const p = comprobar(await economia.buildEconomia({ viewerId: u, nombre: "Duende", guildId: G, sinDibujo: true }), "sin imagen");
    expect(metaDe(p)).toBeNull();
    const t = texto(p);
    expect(t).toContain("## 💰 Economía · Duende");
    for (const cifra of [8295, 48200, 56495, 57745]) expect(t).toContain(fmtNumero(cifra));
    expect(t).toContain("**🏦 Patrimonio neto**");
    expect(t).toContain("🏪 ");
    expect(t).toContain("💹 ");
    const mover = await economia.buildEconomia({ viewerId: u, nombre: "Duende", guildId: G, sinDibujo: true, seccion: "mover" });
    expect(ids(mover)).toContain("dinero_ingresar_sec_mover");
    expect(texto(mover)).toContain("### 💸 Mover y guardar\n-# Sección abierta");
});

test("economía ajena: solo Evolución y Fuera, sin acciones ni Más; oculta como siempre", async () => {
    const duena = datosCompletos(nuevo("duena"));
    prestamos.aceptar(duena, 1000, G);
    const viewer = nuevo("mira");
    const guild = guildDe(G, [miembro(duena, "Duende")]);
    const construir = (extra = {}) =>
        economia.buildEconomia({ viewerId: viewer, targetId: duena, nombre: "Duende", guildId: G, guild, ...extra });
    const ajena = comprobar(await construir(), "economía ajena");
    const t = texto(ajena);
    expect(t).toContain("-# Elige qué parte de su economía quieres ver.");
    expect(ids(ajena)).toEqual(
        expect.arrayContaining([`perfil_ecosec_${viewer}_${duena}_evolucion`, `perfil_ecosec_${viewer}_${duena}_fuera`]),
    );
    expect(ids(ajena)).not.toContain(`perfil_ecosec_${viewer}_${duena}_mover`);
    expect(ids(ajena)).not.toContain(`perfil_ecosec_${viewer}_${duena}_retos`);
    expect(ids(ajena)).not.toContain(`perfil_ecosec_${viewer}_${duena}_seguridad`);
    expect(ids(ajena)).not.toContain(`perfil_mas_${viewer}_${duena}`);
    for (const accion of [
        "dinero_ingresar",
        "dinero_sacar",
        "dinero_transferir",
        "encargos_ver",
        "dinero_privada",
        "perfil_eco_invitaciones",
    ]) {
        expect(ids(ajena).some((id) => id.startsWith(accion))).toBe(false);
    }
    // Un customId manipulado no abre secciones de acciones ni da datos que no puede ver.
    for (const seccion of ["mover", "retos", "seguridad"]) {
        const manipulada = await construir({ seccion });
        expect(ids(manipulada)).toEqual(expect.arrayContaining([`perfil_ecosec_${viewer}_${duena}_evolucion`]));
        expect(ids(manipulada)).not.toContain(`perfil_ecosec_${viewer}_${duena}_${seccion}`);
        expect(ids(manipulada).some((id) => id.startsWith("dinero_ingresar"))).toBe(false);
    }
    const evolucion = comprobar(await construir({ seccion: "evolucion" }), "evolución ajena");
    expect(texto(evolucion)).not.toContain("Próximo cobro de patrimonio");
    expect(ids(evolucion)).toContain(`dinero_mov_todo_0_${duena}_sec_evolucion`);
    // El préstamo ajeno se ve, pero sin el botón de devolverlo.
    expect(texto(ajena)).toContain("### 🧙 Préstamo del Duende");
    expect(ids(ajena)).not.toContain("dinero_prestamo_devolver");
    expect(ids(evolucion)).not.toContain("dinero_prestamo_devolver_sec_evolucion");

    privacidad.fijar(duena, true);
    const oculta = comprobar(await construir(), "economía oculta");
    expect(texto(oculta)).toContain("ha ocultado su economía. 🙈");
    expect(texto(oculta)).not.toContain(fmtNumero(48200));
    expect(ids(oculta)).not.toContain(`perfil_ecosec_${viewer}_${duena}_evolucion`);
});

test("abrir y cerrar secciones edita el mismo mensaje y vuelve a la portada; dos clics seguidos no duplican", async () => {
    const u = datosCompletos(nuevo("nav"));
    const guild = guildDe(G, [miembro(u)]);
    const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [] };
    const abrirSeccion = (seccion) => {
        const i = interaccion(seccion ? `perfil_ecosec_${u}_${u}_${seccion}` : `perfil_ecosec_${u}_${u}`, {
            guild,
            user: { id: u },
            message: msg,
        });
        return i;
    };
    const i1 = abrirSeccion("mover");
    await perfilCmd.handleButton(null, i1);
    expect(i1.deferUpdate).toHaveBeenCalledTimes(1);
    const primera = comprobar(i1.editReply.mock.calls[0][0], "abrir mover");
    expect(texto(primera)).toContain("### 💸 Mover y guardar\n-# Sección abierta");
    expect(texto(primera)).not.toContain("### 🗂️ Secciones");
    expect(primera.files[0].name).toMatch(/^perfil-economia-[0-9a-f]{12}\.png$/);
    const nombre = primera.files[0].name;
    msg.attachments = [{ id: "att-nav", name: nombre }];
    const i2 = abrirSeccion("mover");
    await perfilCmd.handleButton(null, i2);
    const segunda = comprobar(i2.editReply.mock.calls[0][0], "abrir mover dos veces");
    expect(segunda.files).toBeUndefined();
    expect(segunda.attachments).toEqual([{ id: "att-nav", filename: nombre }]);
    expect(texto(segunda)).toBe(texto(primera));
    const cerrar = abrirSeccion(null);
    await perfilCmd.handleButton(null, cerrar);
    const portada = comprobar(cerrar.editReply.mock.calls[0][0], "cerrar sección");
    expect(texto(portada)).toContain("### 🗂️ Secciones");
    expect(texto(portada)).not.toContain("Sección abierta");
});

test("el customId manipulado en la economía de otra persona no abre secciones de acciones", async () => {
    const duena = datosCompletos(nuevo("objetivo"));
    const viewer = nuevo("curiosa");
    const i = interaccion(`perfil_ecosec_${viewer}_${duena}_mover`, {
        guild: guildDe(G, [miembro(duena, "Duende")]),
        user: { id: viewer },
        message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: viewer } }, attachments: [] },
    });
    await perfilCmd.handleButton(null, i);
    const payload = comprobar(i.editReply.mock.calls[0][0], "sección manipulada ajena");
    expect(texto(payload)).toContain("### 🗂️ Secciones");
    expect(ids(payload)).toEqual(
        expect.arrayContaining([`perfil_ecosec_${viewer}_${duena}_evolucion`, `perfil_ecosec_${viewer}_${duena}_fuera`]),
    );
    expect(ids(payload)).not.toContain(`perfil_ecosec_${viewer}_${duena}_mover`);
    expect(ids(payload).some((id) => id.startsWith("dinero_ingresar"))).toBe(false);
    expect(ids(payload).some((id) => id.startsWith("dinero_transferir"))).toBe(false);
});

test("las acciones vuelven a la sección desde la que se abrieron", async () => {
    const u = datosCompletos(nuevo("acciones"));
    const guild = guildDe(G, [miembro(u)]);
    const base = (customId, extra = {}) =>
        interaccion(customId, {
            guild,
            user: { id: u, username: "Duende" },
            message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [] },
            ...extra,
        });
    const campos = (texto) => ({ getStringSelectValues: () => null, getTextInputValue: () => String(texto) });

    // Ingresar desde Mover y guardar.
    const botonIngreso = base("dinero_ingresar_sec_mover");
    await perfilDinero.handleButton(null, botonIngreso);
    expect(botonIngreso.showModal.mock.calls[0][0].data.custom_id).toBe("dinero_modal_ingresar_sec_mover");
    const modalIngreso = base("dinero_modal_ingresar_sec_mover", { fields: campos(500) });
    await perfilDinero.handleModal(null, modalIngreso);
    const trasIngresar = comprobar(modalIngreso.editReply.mock.calls[0][0], "ingresar desde sección");
    expect(texto(trasIngresar)).toContain("### 💸 Mover y guardar\n-# Sección abierta");
    expect(texto(trasIngresar)).toContain("🏦 Has ingresado");
    expect(texto(trasIngresar)).not.toContain("### 🗂️ Secciones");

    // Sacar desde Mover y guardar.
    const botonSaca = base("dinero_sacar_sec_mover");
    await perfilDinero.handleButton(null, botonSaca);
    expect(botonSaca.showModal.mock.calls[0][0].data.custom_id).toBe("dinero_modal_sacar_sec_mover");
    const modalSaca = base("dinero_modal_sacar_sec_mover", { fields: campos(100) });
    await perfilDinero.handleModal(null, modalSaca);
    const trasSacar = comprobar(modalSaca.editReply.mock.calls[0][0], "sacar desde sección");
    expect(texto(trasSacar)).toContain("### 💸 Mover y guardar\n-# Sección abierta");
    expect(texto(trasSacar)).toContain("💵 Has sacado");

    // Transferir desde Mover y guardar.
    const destino = cuenta(nuevo("destino"), { efectivo: 0, banco: 0 });
    const botonTransf = base("dinero_transferir_sec_mover");
    await perfilDinero.handleButton(null, botonTransf);
    const elegir = comprobar(botonTransf.editReply.mock.calls[0][0], "elegir destinatario desde sección");
    expect(ids(elegir)).toEqual(expect.arrayContaining(["dinero_transferir_a_sec_mover", `perfil_ecosec_${u}_${u}_mover`]));
    const sel = base("dinero_transferir_a_sec_mover", { values: [destino], users: { first: () => ({ id: destino, bot: false }) } });
    await perfilDinero.handleSelect(null, sel);
    expect(sel.showModal.mock.calls[0][0].data.custom_id).toBe(`dinero_modal_transferir_${destino}_sec_mover`);
    const modalTransf = base(`dinero_modal_transferir_${destino}_sec_mover`, { fields: campos(100) });
    await perfilDinero.handleModal(null, modalTransf);
    const trasTransferir = comprobar(modalTransf.editReply.mock.calls[0][0], "transferir desde sección");
    expect(texto(trasTransferir)).toContain("### 💸 Mover y guardar\n-# Sección abierta");
    expect(texto(trasTransferir)).toContain("💸 Has transferido");
    expect(dinero.efectivo(destino)).toBe(100);

    // Ocultar desde Seguridad y ahorro.
    const ocultar = base("dinero_privada_1_sec_seguridad");
    await perfilDinero.handleButton(null, ocultar);
    const trasOcultar = comprobar(ocultar.editReply.mock.calls[0][0], "ocultar desde sección");
    expect(texto(trasOcultar)).toContain("### 🛡️ Seguridad y ahorro\n-# Sección abierta");
    expect(privacidad.oculta(u)).toBe(true);
    expect(texto(trasOcultar)).toContain("Enseñar mi economía y rankings");
    privacidad.fijar(u, false);

    // Devolver el préstamo desde Retos y ajustes.
    prestamos.aceptar(u, 100, G);
    const devolver = base("dinero_prestamo_devolver_sec_retos");
    await perfilDinero.handleButton(null, devolver);
    const trasDevolver = comprobar(devolver.editReply.mock.calls[0][0], "devolver desde sección");
    expect(texto(trasDevolver)).toContain("### 🎯 Retos y ajustes\n-# Sección abierta");
    expect(texto(trasDevolver)).toContain("Has devuelto el préstamo");
});

test("◀ Economía de las subpantallas vuelve a la sección desde la que se abren", async () => {
    const u = datosCompletos(nuevo("vuelven"));
    const guild = guildDe(G, [miembro(u, "Duende")]);
    const casos = [
        ["negocios", negociosPanel.buildNegocios(u), u, u, "retos", "🎯 Retos y ajustes"],
        ["encargos", encargosPanel.pantallaEncargos(G, u), u, u, "retos", "🎯 Retos y ajustes"],
        ["invitaciones", invitacionesPanel.pantallaInvitaciones(G, u), u, u, "retos", "🎯 Retos y ajustes"],
        ["límite", limitePanel.buildLimite(u), u, u, "seguridad", "🛡️ Seguridad y ahorro"],
        ["seguro", seguroPanel.buildSeguro(u, G), u, u, "seguridad", "🛡️ Seguridad y ahorro"],
        ["depósito", depositoPanel.buildDeposito(u, G), u, u, "seguridad", "🛡️ Seguridad y ahorro"],
        ["movimientos propios", economia.buildMovimientos(u, u), u, u, "evolucion", "📈 Evolución y patrimonio"],
        ["movimientos ajenos", economia.buildMovimientos("mira", u), "mira", u, "evolucion", "📈 Evolución y patrimonio"],
    ];
    for (const [nombre, payload, viewer, target, seccion, titulo] of casos) {
        const backId = `perfil_ecosec_${viewer}_${target}_${seccion}`;
        expect({ nombre, tieneVuelta: ids(payload).includes(backId) }).toEqual({ nombre, tieneVuelta: true });
        const i = interaccion(backId, {
            guild,
            user: { id: viewer },
            message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: viewer } }, attachments: [] },
        });
        await perfilCmd.handleButton(null, i);
        expect(i.reply).not.toHaveBeenCalled();
        const salida = comprobar(i.editReply.mock.calls[0][0], `volver de ${nombre}`);
        expect(texto(salida)).toContain(`### ${titulo}\n-# Sección abierta`);
    }
});

test("los botones de mensajes antiguos y el ℹ️ privado siguen funcionando", async () => {
    const u = datosCompletos(nuevo("antiguo"));
    prestamos.aceptar(u, 100, G);
    const guild = guildDe(G, [miembro(u)]);
    const base = (customId, extra = {}) =>
        interaccion(customId, {
            guild,
            user: { id: u, username: "Duende" },
            message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [] },
            ...extra,
        });
    const campos = (texto) => ({ getStringSelectValues: () => null, getTextInputValue: () => String(texto) });
    const modal = base("dinero_modal_ingresar", { fields: campos(200) });
    await perfilDinero.handleModal(null, modal);
    const trasAntiguo = comprobar(modal.editReply.mock.calls[0][0], "ingresar antiguo");
    expect(texto(trasAntiguo)).toContain("### 🗂️ Secciones");
    expect(ids(trasAntiguo)).toContain(`perfil_ecosec_${u}_${u}_mover`);

    const info = base("dinero_info");
    await perfilDinero.handleButton(null, info);
    expect(info.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(info.reply.mock.calls[0][0].content).toBe(EXPLICACION);
    expect(info.reply.mock.calls[0][0].allowedMentions).toEqual({ parse: [] });
    const privada = base("dinero_privada_0");
    await perfilDinero.handleButton(null, privada);
    expect(privacidad.oculta(u)).toBe(false);

    const volver = base("dinero_panel");
    await perfilDinero.handleButton(null, volver);
    expect(texto(volver.editReply.mock.calls[0][0])).toContain("### 🗂️ Secciones");
});

test("el donut se anima una sola vez al entrar y queda fijo al abrir o cerrar secciones; si falla o tarda sale fijo", async () => {
    const u = datosCompletos(nuevo("animada"));
    const guild = guildDe(G, [miembro(u, "Duende")]);
    const payload = await economia.buildEconomia({ viewerId: u, nombre: "Duende", guildId: G, guild });
    const meta = metaDe(payload);
    expect(meta.gif).toEqual(expect.any(Function));
    expect(meta.prefijoAnimada).toBe("perfil-economia-animada");
    expect(meta.limiteAnimacionMs).toBe(2000);
    const plan = perfilDibujo.planDe("economia");
    expect(plan[0]).toEqual({ t: 0, delay: 60 });
    expect(plan.at(-1)).toEqual({ t: 1500, delay: 1300 });
    expect(plan.reduce((s, f) => s + f.delay, 0)).toBe(2800);
    const prep = await meta.preparar(interaccion("", { guild, user: { id: u } }));
    expect(perfilDibujo.dibujarEconomia(prep.dibujo, { tiempoMs: plan.at(-1).t })).toBe(perfilDibujo.dibujarEconomia(prep.dibujo));
    expect(perfilDibujo.dibujarEconomia(prep.dibujo, { tiempoMs: 0 })).not.toBe(perfilDibujo.dibujarEconomia(prep.dibujo));

    const ctx = interaccion("", { guild, user: { id: u } });
    const animada = await prepararImagen(ctx, payload, { animada: true });
    expect(animada.conImagen).toBe(true);
    expect(animada.payload.files[0].name).toMatch(/^perfil-economia-animada-[0-9a-f]{12}\.gif$/);
    const gif = animada.payload.files[0].attachment;
    expect(gif.slice(0, 6).toString()).toBe("GIF89a");
    expect(gif.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
    const lector = new GifReader(gif);
    expect(lector.loopCount()).toBeNull();
    expect(lector.numFrames()).toBeGreaterThan(1);
    const fija = await prepararImagen(interaccion("", { guild, user: { id: u } }), payload, { animada: false });
    expect(fija.payload.files[0].name).toMatch(/^perfil-economia-[0-9a-f]{12}\.png$/);

    // Por el comando, la pestaña 💰 Economía anima; abrir una sección sale fija.
    const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [] };
    const tab = interaccion(`perfil_eco_${u}_${u}`, { guild, user: { id: u }, message: msg });
    await perfilCmd.handleButton(null, tab);
    expect(tab.editReply.mock.calls[0][0].files[0].name).toMatch(/^perfil-economia-animada-[0-9a-f]{12}\.gif$/);
    const seccion = interaccion(`perfil_ecosec_${u}_${u}_mover`, { guild, user: { id: u }, message: msg });
    await perfilCmd.handleButton(null, seccion);
    expect(seccion.editReply.mock.calls[0][0].files[0].name).toMatch(/^perfil-economia-[0-9a-f]{12}\.png$/);

    // Si la animación falla, sale la fija.
    limpiarCachesImagen();
    jest.spyOn(perfilDibujo, "generarGifEconomia").mockRejectedValue(new Error("gif roto"));
    const rota = await prepararImagen(interaccion("", { guild, user: { id: u } }), payload, { animada: true });
    expect(rota.conImagen).toBe(true);
    expect(rota.payload.files[0].name).toMatch(/^perfil-economia-[0-9a-f]{12}\.png$/);

    // Si tarda más de 2 s, también sale la fija.
    limpiarCachesImagen();
    jest.spyOn(perfilDibujo, "generarGifEconomia").mockImplementation(() => new Promise(() => {}));
    jest.spyOn(perfilDibujo, "renderizarEconomia").mockResolvedValue(Buffer.from("png-fijo"));
    jest.useFakeTimers({ now: RELOJ });
    const lentaPromesa = prepararImagen(interaccion("", { guild, user: { id: u } }), payload, { animada: true });
    await jest.advanceTimersByTimeAsync(2100);
    const lenta = await lentaPromesa;
    expect(lenta.conImagen).toBe(true);
    expect(lenta.payload.files[0].name).toMatch(/^perfil-economia-[0-9a-f]{12}\.png$/);
});
