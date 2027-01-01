// #1263: las subpantallas de 💰 Economía (Movimientos, Negocios, Seguro, Depósito, Límite, Encargos e Invitaciones)
// redistribuidas en bloques y filas, con su explicación en ℹ️ privado, origen `_sec_<sección>` conservado y los
// botones antiguos funcionando. BD en memoria, sin Discord ni servicios reales.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const encargosSistema = require("../src/systems/encargos");
const invitacionesSistema = require("../src/systems/invitaciones");
const limite = require("../src/systems/limitePerdidas");
const negocios = require("../src/systems/negocios");
const guildSettings = require("../src/systems/guildSettings");
const privacidad = require("../src/systems/privacidadEconomia");
const economia = require("../src/paneles/economia");
const negociosPanel = require("../src/paneles/negocios");
const seguroPanel = require("../src/paneles/seguroAntirrobo");
const depositoPanel = require("../src/paneles/deposito");
const limitePanel = require("../src/paneles/limitePerdidas");
const encargosPanel = require("../src/paneles/encargos");
const invitacionesPanel = require("../src/paneles/invitaciones");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilDinero = require("../src/perfil/dinero");
const perfilEncargos = require("../src/perfil/encargos");
const perfilInvitaciones = require("../src/perfil/invitaciones");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

const G = "g-eco-1263";
const DIA = 24 * 3600 * 1000;
const AHORA = Date.UTC(2026, 11, 29, 10, 0);
// Reloj fijado a AHORA para que los tests no dependan del día en que se ejecutan; los timers siguen siendo reales.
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
const fijarReloj = () => jest.useFakeTimers({ now: AHORA, doNotFake: TIMERS_REALES });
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

function cuenta(id, { efectivo = 1000, banco = 0, negro = 0 } = {}) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ?, negro = ? WHERE userId = ?").run(efectivo, banco, negro, id);
    return id;
}

function interaccion(customId, extra = {}) {
    const userId = extra.user?.id || "u";
    return {
        customId,
        guild: guildDe(G, [miembro(userId)]),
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
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "0", getRadioGroup: () => "dia" },
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevo("resp") } })),
        editReply: jest.fn(async () => ({ id: nuevo("resp") })),
        reply: jest.fn(async () => ({ id: nuevo("resp") })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

function comprobar(payload, nombre, { conImagen = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if ("content" in payload) expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
    if ("embeds" in payload) expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    if (conImagen) expect({ nombre, imagen: cuenta.componentes + 1 <= 40 }).toEqual({ nombre, imagen: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, id, largo: id.length <= 100 }).toEqual({ nombre, id, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    return payload;
}

async function conImagenReal(payload, nombre, userId) {
    const guild = guildDe(G, [miembro(userId, "Duende")]);
    const prep = await prepararImagen(interaccion("", { guild, user: { id: userId } }), payload);
    expect({ nombre, conImagen: prep.conImagen }).toEqual({ nombre, conImagen: true });
    return comprobar(prep.payload, `${nombre} con imagen`);
}

beforeEach(() => {
    fijarReloj();
    limpiarCachesImagen();
    jest.restoreAllMocks();
    jest.spyOn(perfilDibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
    jest.spyOn(perfilDibujo, "renderizarMovimientos").mockResolvedValue(Buffer.from("png-movimientos"));
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

function sembrarMovimientos(id, { cantidad = 10, largo = 0 } = {}) {
    const ins = db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'casino')");
    for (let i = 0; i < cantidad; i++) {
        const descripcion = largo ? `Movimiento ${i} ${"x".repeat(largo)}` : `Movimiento ${i}`;
        ins.run(id, new Date(AHORA - i * 60000).toISOString(), descripcion, i % 2 ? -25 : 50);
    }
}

describe("Movimientos", () => {
    test("gráfica, página, lista, desplegables y botones; sin repetir lo que pinta la imagen", async () => {
        const u = cuenta(nuevo("mov"));
        sembrarMovimientos(u, { cantidad: 25 });
        const hoy = "2026-12-29";
        for (let i = 0; i < 30; i++) {
            const dia = new Date(Date.parse(`${hoy}T12:00:00Z`) - i * DIA).toISOString().slice(0, 10);
            db.prepare("INSERT OR REPLACE INTO patrimonio_diario (userId, dia, total) VALUES (?, ?, ?)").run(u, dia, 1000 + i * 10);
        }
        const p = economia.buildMovimientos(u, u, "todo", 0, { origen: "evolucion" });
        const meta = metaDe(p);
        expect(meta.tipo).toBe("imagen");
        comprobar(p, "movimientos");
        const t = texto(p);
        expect(t).toContain("-# Página 1 de 3 · 25 movimientos");
        expect(t).toContain("Movimiento 0 · **+50**");
        expect(t).not.toContain("Cambio neto");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                `dinero_filtro_${u}_sec_evolucion`,
                `dinero_filtro_${u}_2_sec_evolucion`,
                `dinero_mov_todo_1_${u}_sec_evolucion`,
                `perfil_ecosec_${u}_${u}_evolucion`,
                "dinero_exportar_todo",
            ]),
        );
        expect(botones(p).find((b) => b.label === "◀").disabled).toBe(true);
        const conImagen = await conImagenReal(p, "movimientos", u);
        expect(texto(conImagen)).toContain("📜 Movimientos");
        expect(meta.datos.puntos).toHaveLength(30);

        const respaldo = economia.buildMovimientos(u, u, "todo", 0, { sinDibujo: true, origen: "evolucion" });
        expect(texto(respaldo)).toContain("Cambio neto (30 días)");
        expect(ids(respaldo)).toContain(`perfil_ecosec_${u}_${u}_evolucion`);
    });

    test("paginar y filtrar conserva el origen; ajeno no exporta; oculta no enseña nada", async () => {
        const u = cuenta(nuevo("mov2"));
        const mira = cuenta(nuevo("mira"));
        sembrarMovimientos(u, { cantidad: 25 });
        const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const pag = interaccion(`dinero_mov_todo_1_${u}_sec_evolucion`, { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, pag);
        const pPag = comprobar(pag.editReply.mock.calls[0][0], "movimientos página 2");
        expect(texto(pPag)).toContain("Página 2 de 3 · 25 movimientos");
        expect(ids(pPag)).toEqual(expect.arrayContaining([`dinero_mov_todo_2_${u}_sec_evolucion`, `perfil_ecosec_${u}_${u}_evolucion`]));
        const filtro = interaccion(`dinero_filtro_${u}_sec_evolucion`, {
            user: { id: u },
            message: msg,
            values: ["casino"],
        });
        await perfilDinero.handleSelect(null, filtro);
        const pFiltro = comprobar(filtro.editReply.mock.calls[0][0], "movimientos filtrado");
        const crudoFiltro = economia.buildMovimientos(u, u, "casino", 0, { origen: "evolucion" });
        expect(metaDe(crudoFiltro).titulo).toContain("Casino");
        expect(ids(pFiltro)).toEqual(
            expect.arrayContaining([
                `dinero_filtro_${u}_sec_evolucion`,
                `perfil_ecosec_${u}_${u}_evolucion`,
                `dinero_mov_casino_1_${u}_sec_evolucion`,
            ]),
        );

        const ajena = economia.buildMovimientos(mira, u, "todo", 0, { origen: "evolucion" });
        comprobar(ajena, "movimientos ajenos");
        expect(ids(ajena)).toContain(`perfil_ecosec_${mira}_${u}_evolucion`);
        expect(ids(ajena).some((id) => id.startsWith("dinero_exportar_"))).toBe(false);
        expect(ids(ajena)).toContain(`dinero_mov_todo_1_${u}_sec_evolucion`);

        privacidad.fijar(u, true);
        const oculta = economia.buildMovimientos(mira, u, "todo", 0, { origen: "evolucion" });
        comprobar(oculta, "movimientos ocultos");
        expect(texto(oculta)).toMatch(/ha ocultado su economía/);
        expect(JSON.stringify(oculta)).not.toContain("Movimiento 0");
        expect(JSON.stringify(oculta)).not.toContain("perfil-movimientos");
        expect(ids(oculta)).toContain(`perfil_ecosec_${mira}_${u}_evolucion`);
        privacidad.fijar(u, false);
    });
});

describe("Negocios", () => {
    test("bloques, desplegable y botones; ℹ️ privado y origen tras comprar o vender", async () => {
        const u = cuenta(nuevo("neg"), { banco: 200000, negro: 500 });
        const p = negociosPanel.buildNegocios(u, null, { origen: "retos" });
        comprobar(p, "negocios");
        const t = texto(p);
        expect(t).toContain("### 🏪 Tus negocios");
        expect(t).toContain("Todavía no tienes ningún negocio.");
        expect(t).toContain("### 📊 Tu dinero");
        expect(t).toContain("🥷 Dinero negro **500** 🪙");
        expect(t).toContain("📅 Capacidad de hoy: usada **0** de **0** 🪙");
        expect(t).not.toContain("Los negocios se compran");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "dinero_negocio_elegir_sec_retos",
                "dinero_negocio_depositar_sec_retos",
                `perfil_ecosec_${u}_${u}_retos`,
                `perfil_negociosinfo_${u}_${u}`,
            ]),
        );
        await conImagenReal(p, "negocios", u);

        const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const elegir = interaccion("dinero_negocio_elegir_sec_retos", {
            user: { id: u },
            message: msg,
            values: ["comprar_lavanderia"],
        });
        await perfilDinero.handleSelect(null, elegir);
        const tras = comprobar(elegir.editReply.mock.calls[0][0], "negocios compra");
        expect(texto(tras)).toContain("### 🏪 Tus negocios");
        expect(texto(tras)).toContain("Lavandería");
        expect(ids(tras)).toContain("dinero_negocio_elegir_sec_retos");
        expect(ids(tras)).toContain(`perfil_ecosec_${u}_${u}_retos`);
        expect(dinero.banco(u)).toBe(185000);

        // Dos clics iguales no cobran dos veces: el segundo dice que ya lo tiene.
        const repetido = interaccion("dinero_negocio_elegir_sec_retos", {
            user: { id: u },
            message: msg,
            values: ["comprar_lavanderia"],
        });
        await perfilDinero.handleSelect(null, repetido);
        expect(dinero.banco(u)).toBe(185000);
        expect(texto(repetido.editReply.mock.calls[0][0])).toContain("Ya tienes Lavandería");

        const info = interaccion(`perfil_negociosinfo_${u}_${u}`, { user: { id: u } });
        await perfilCmd.handleButton(null, info);
        expect(info.reply.mock.calls[0][0].content).toBe(negociosPanel.EXPLICACION);
        expect(info.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    });

    test("botón antiguo sin origen funciona y vuelve a Retos", async () => {
        const u = cuenta(nuevo("neg-viejo"), { banco: 1000 });
        const i = interaccion("dinero_negocios", { user: { id: u } });
        await perfilDinero.handleButton(null, i);
        const p = comprobar(i.editReply.mock.calls[0][0], "negocios antiguo");
        expect(ids(p)).toContain("dinero_negocio_elegir");
        expect(ids(p)).toContain(`perfil_ecosec_${u}_${u}_retos`);
    });
});

describe("Seguro", () => {
    test("estado, prima, límites y gastable; renovar conserva origen y no cobra dos veces seguidas", async () => {
        const u = cuenta(nuevo("seg"), { efectivo: 8000, banco: 1000 });
        guildSettings.setManySettings(G, {
            "economia.seguro_precio": 2000,
            "economia.seguro_horas": 24,
            "economia.seguro_cooldown_h": 1,
            "economia.seguro_tope_dias": 7,
        });
        const p = seguroPanel.buildSeguro(u, G, null, { origen: "seguridad" });
        comprobar(p, "seguro");
        const t = texto(p);
        expect(t).toContain("### 🛡️ Tu seguro");
        expect(t).toContain("Estado: **Sin seguro**");
        expect(t).toContain("Prima: **2000** 🪙 · duración: **24 h**");
        expect(t).toContain("Límites: una compra cada **1 h** · como mucho **7 días** por delante");
        expect(t).toContain("Tu dinero gastable: **8000** 🪙");
        expect(t).not.toContain("Mientras está activo");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "dinero_seguro_comprar_sec_seguridad",
                `perfil_ecosec_${u}_${u}_seguridad`,
                `perfil_seguroinfo_${u}_${u}`,
            ]),
        );
        await conImagenReal(p, "seguro", u);

        const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const compra = interaccion("dinero_seguro_comprar_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, compra);
        const tras = comprobar(compra.editReply.mock.calls[0][0], "seguro comprado");
        expect(texto(tras)).toContain("Estado: **Activo** hasta");
        expect(ids(tras)).toContain(`perfil_ecosec_${u}_${u}_seguridad`);
        expect(ids(tras)).toContain("dinero_seguro_comprar_sec_seguridad");
        expect(dinero.efectivo(u)).toBe(6000);

        const otra = interaccion("dinero_seguro_comprar_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, otra);
        expect(dinero.efectivo(u)).toBe(6000);
        expect(texto(otra.editReply.mock.calls[0][0])).toContain("Acabas de comprarlo");

        const info = interaccion(`perfil_seguroinfo_${u}_${u}`, { user: { id: u } });
        await perfilCmd.handleButton(null, info);
        expect(info.reply.mock.calls[0][0].content).toBe(seguroPanel.EXPLICACION);

        const viejo = interaccion("dinero_seguro_comprar", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, viejo);
        expect(dinero.efectivo(u)).toBe(6000);
    });
});

describe("Depósito", () => {
    test("límites, plazos, activo, confirmación y cancelación conservan origen y las cantidades", async () => {
        const u = cuenta(nuevo("dep"), { efectivo: 1000, banco: 60000 });
        guildSettings.setManySettings(G, {
            "economia.deposito_min": 1000,
            "economia.deposito_max": 100000,
            "economia.deposito_pct_7": 1,
            "economia.deposito_pct_30": 3,
            "economia.deposito_pct_90": 6,
        });
        const p = depositoPanel.buildDeposito(u, G, null, { origen: "seguridad" });
        comprobar(p, "deposito nuevo");
        const t = texto(p);
        expect(t).toContain("### 🪙 Límites");
        expect(t).toContain("De **1000** a **100.000** 🪙");
        expect(t).toContain("Tienes en el banco: **60.000** 🪙");
        expect(t).not.toContain("7 días** ·");
        expect(botones(p).map((b) => b.label)).toEqual(
            expect.arrayContaining(["7 días · 1 %", "30 días · 3 %", "90 días · 6 %", "◀ Economía", "ℹ️"]),
        );
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "dinero_deposito_abrir_7_sec_seguridad",
                `perfil_ecosec_${u}_${u}_seguridad`,
                `perfil_depositoinfo_${u}_${u}`,
            ]),
        );
        await conImagenReal(p, "deposito", u);

        const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const abrir = interaccion("dinero_deposito_abrir_7_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, abrir);
        expect(abrir.showModal.mock.calls[0][0].data.custom_id).toBe("dinero_deposito_modal_7_sec_seguridad");

        const modal = interaccion("dinero_deposito_modal_7_sec_seguridad", {
            user: { id: u },
            message: msg,
            fields: { getStringSelectValues: () => null, getTextInputValue: () => "5000" },
        });
        await perfilDinero.handleModal(null, modal);
        const activo = comprobar(modal.editReply.mock.calls[0][0], "deposito activo");
        const ta = texto(activo);
        expect(ta).toContain("### 📈 Depósito en curso");
        expect(ta).toContain("Importe: **5000** 🪙 · interés: **+50** 🪙 (1 %) · al vencer: **5050** 🪙");
        expect(ta).toContain("plazo: **7 días**");
        expect(ids(activo)).toEqual(
            expect.arrayContaining([
                "dinero_deposito_cancelar_sec_seguridad",
                `perfil_ecosec_${u}_${u}_seguridad`,
                `perfil_depositoinfo_${u}_${u}`,
            ]),
        );
        expect(dinero.banco(u)).toBe(55000);

        const cancelar = interaccion("dinero_deposito_cancelar_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, cancelar);
        const confirmar = comprobar(cancelar.editReply.mock.calls[0][0], "confirmar cancelar");
        const tc = texto(confirmar);
        expect(tc).toContain("vuelven **5000** 🪙 al banco");
        expect(tc).toContain("pierdes **50** 🪙 de interés (1 %)");
        expect(ids(confirmar)).toEqual(
            expect.arrayContaining(["dinero_deposito_confirmar_sec_seguridad", "dinero_deposito_sec_seguridad"]),
        );

        const noSeguir = interaccion("dinero_deposito_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, noSeguir);
        const volvio = comprobar(noSeguir.editReply.mock.calls[0][0], "volver al depósito activo");
        expect(texto(volvio)).toContain("### 📈 Depósito en curso");
        expect(ids(volvio)).toContain("dinero_deposito_cancelar_sec_seguridad");

        const si = interaccion("dinero_deposito_confirmar_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, si);
        const trasCancelar = comprobar(si.editReply.mock.calls[0][0], "depósito cancelado");
        expect(texto(trasCancelar)).toContain("### 🪙 Límites");
        expect(texto(trasCancelar)).toContain("Depósito cancelado");
        expect(ids(trasCancelar)).toContain("dinero_deposito_abrir_7_sec_seguridad");
        expect(dinero.banco(u)).toBe(60000);

        // Segundo clic en confirmar (mensaje antiguo): ya no hay depósito y no devuelve otra vez.
        const repetido = interaccion("dinero_deposito_confirmar", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, repetido);
        expect(dinero.banco(u)).toBe(60000);
        expect(texto(repetido.editReply.mock.calls[0][0])).toContain("No tienes ningún depósito activo");

        const info = interaccion(`perfil_depositoinfo_${u}_${u}`, { user: { id: u } });
        await perfilCmd.handleButton(null, info);
        expect(info.reply.mock.calls[0][0].content).toBe(depositoPanel.EXPLICACION);
    });
});

describe("Límite de pérdidas", () => {
    test("límite, perdido y pendiente; ✏️ y 🗑️ conservan origen y ℹ️ es privado", async () => {
        const u = cuenta(nuevo("lim"));
        const vacio = limitePanel.buildLimite(u, null, { origen: "seguridad" });
        comprobar(vacio, "límite sin");
        expect(texto(vacio)).toContain("### 🛡️ Tu límite\n-# Sin límite");
        expect(texto(vacio)).not.toContain("Poner tú mismo un tope");
        await conImagenReal(vacio, "límite sin", u);

        const ahora = Date.now();
        limite.fijar(u, 500, "dia", ahora);
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Casino', -120, 'casino')").run(
            u,
            new Date(ahora).toISOString(),
        );
        limite.fijar(u, 900, "dia", ahora);
        const con = limitePanel.buildLimite(u, "⏳ Aviso de prueba", { origen: "seguridad" });
        comprobar(con, "límite con");
        const t = texto(con);
        expect(t).toContain("**500** 🪙 por día");
        expect(t).toContain("Perdido por día: **120** 🪙");
        expect(t).toMatch(/⏳ Cambio pendiente: pasará a \*\*900\*\* 🪙 por día/);
        expect(t).toContain("Aviso de prueba");
        expect(ids(con)).toEqual(
            expect.arrayContaining([
                "dinero_limite_editar_sec_seguridad",
                "dinero_limite_quitar_sec_seguridad",
                `perfil_ecosec_${u}_${u}_seguridad`,
                `perfil_limiteinfo_${u}_${u}`,
            ]),
        );

        const msg = { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const editar = interaccion("dinero_limite_editar_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, editar);
        expect(editar.showModal.mock.calls[0][0].data.custom_id).toBe("dinero_modal_limite_sec_seguridad");
        const modal = interaccion("dinero_modal_limite_sec_seguridad", {
            user: { id: u, tag: "u#1" },
            message: msg,
            fields: { getTextInputValue: () => "100", getRadioGroup: () => "dia" },
        });
        await perfilDinero.handleModal(null, modal);
        const trasEditar = comprobar(modal.editReply.mock.calls[0][0], "límite editado");
        expect(texto(trasEditar)).toContain("**100** 🪙 por día");
        expect(ids(trasEditar)).toEqual(
            expect.arrayContaining(["dinero_limite_editar_sec_seguridad", `perfil_ecosec_${u}_${u}_seguridad`]),
        );

        const quitar = interaccion("dinero_limite_quitar_sec_seguridad", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, quitar);
        const trasQuitar = comprobar(quitar.editReply.mock.calls[0][0], "límite quitado");
        expect(texto(trasQuitar)).toContain("⏳ Cambio pendiente");
        expect(ids(trasQuitar)).toContain(`perfil_ecosec_${u}_${u}_seguridad`);
        const estado = limite.estado(u);
        expect(estado.pendiente.limite).toBe(0);
        const quitar2 = interaccion("dinero_limite_quitar", { user: { id: u }, message: msg });
        await perfilDinero.handleButton(null, quitar2);
        expect(limite.estado(u).pendiente.aplicaEn).toBe(estado.pendiente.aplicaEn);

        const info = interaccion(`perfil_limiteinfo_${u}_${u}`, { user: { id: u } });
        await perfilCmd.handleButton(null, info);
        expect(info.reply.mock.calls[0][0].content).toBe(limitePanel.EXPLICACION);
    });
});

describe("Encargos", () => {
    test("un bloque por encargo, caducidad, ℹ️ y origen conservado; botones antiguos siguen", async () => {
        const u = cuenta(nuevo("enc"));
        const lista = encargosSistema.deLaSemana(G, u, AHORA).encargos;
        encargosSistema.registrar(G, u, lista[0].categoria, lista[0].meta, AHORA);
        const p = encargosPanel.pantallaEncargos(G, u, "", { origen: "retos" });
        comprobar(p, "encargos");
        const t = texto(p);
        expect(t).toContain("### 🟢 Fácil · ");
        expect(t).toContain("### 🟡 Media · ");
        expect(t).toContain("### 🔴 Difícil · ");
        expect(t).toContain(`${lista[0].meta}/${lista[0].meta} · ✅ cobrado`);
        expect(t).toContain("0/");
        expect(t).toContain("Caducan ");
        expect(t).not.toContain("Tres retos nuevos");
        expect(ids(p)).toEqual(expect.arrayContaining([`perfil_ecosec_${u}_${u}_retos`, `perfil_encargosinfo_${u}_${u}`]));
        await conImagenReal(p, "encargos", u);

        const info = interaccion(`perfil_encargosinfo_${u}_${u}`, { user: { id: u } });
        await perfilCmd.handleButton(null, info);
        expect(info.reply.mock.calls[0][0].content).toBe(encargosPanel.EXPLICACION);

        const viejo = interaccion("encargos_ver", { user: { id: u }, message: { interaction: { user: { id: u } } } });
        await perfilEncargos.handleButton(null, viejo);
        const pViejo = comprobar(viejo.editReply.mock.calls[0][0], "encargos antiguo");
        expect(ids(pViejo)).toContain(`perfil_ecosec_${u}_${u}_retos`);

        // Cobrar antiguo no paga y conserva su origen si lo lleva.
        const antes = dinero.efectivo(u);
        const cobrar = interaccion("encargos_cobrar_0_sec_retos", { user: { id: u }, message: { interaction: { user: { id: u } } } });
        await perfilEncargos.handleButton(null, cobrar);
        expect(dinero.efectivo(u)).toBe(antes);
        expect(texto(cobrar.editReply.mock.calls[0][0])).toContain("se cobran solos");
    });
});

describe("Invitaciones", () => {
    test("resumen, recompensa, invitados y ranking separados; ℹ️ privado y origen", async () => {
        const u = cuenta(nuevo("inv"));
        invitacionesSistema.registrar(
            { guildId: G, invitadoId: "inv-luis", invitadorId: u, codigo: "c", cuentaCreada: AHORA - 400 * DIA },
            AHORA,
        );
        invitacionesSistema.registrar({ guildId: G, invitadoId: "inv-x", invitadorId: u, codigo: "c", cuentaCreada: AHORA }, AHORA);
        const p = invitacionesPanel.pantallaInvitaciones(G, u, null, { origen: "retos" });
        comprobar(p, "invitaciones");
        const t = texto(p);
        expect(t).toContain("### 📊 Resumen");
        expect(t).toContain("⏳ 1 pendientes");
        expect(t).toContain("### 🎁 Recompensa");
        expect(t).toContain("**500** 🪙 a los 7 días y nivel 5 · hitos: 5 (2500), 10 (5000), 25 (15.000)");
        expect(t).toContain("### 👥 Tus últimos invitados");
        expect(t).toContain("<@inv-luis>");
        expect(t).toContain("### 🏆 Los que más invitan");
        expect(t).toContain("Nadie todavía.");
        expect(t).not.toContain("Invita con un enlace");
        expect(ids(p)).toEqual(expect.arrayContaining([`perfil_ecosec_${u}_${u}_retos`, `perfil_invitacionesinfo_${u}_${u}`]));
        await conImagenReal(p, "invitaciones", u);

        const info = interaccion(`perfil_invitacionesinfo_${u}_${u}`, { user: { id: u } });
        await perfilCmd.handleButton(null, info);
        expect(info.reply.mock.calls[0][0].content).toBe(invitacionesPanel.EXPLICACION);

        const vieja = interaccion(`perfil_eco_invitaciones_${u}_${u}`, {
            user: { id: u },
            message: { id: "privado", flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] },
            isFromMessage: () => false,
        });
        await perfilInvitaciones.handleButton(null, vieja);
        expect(vieja.deferReply).toHaveBeenCalledTimes(1);
        const pVieja = comprobar(vieja.editReply.mock.calls[0][0], "invitaciones antiguas");
        expect(ids(pVieja)).toContain(`perfil_ecosec_${u}_${u}_retos`);
    });
});

test("el ℹ️ de las subpantallas es privado, se puede pulsar dos veces y otra persona no lo ve", async () => {
    const u = cuenta(nuevo("info"));
    const otro = cuenta(nuevo("otro"));
    for (const [accion, explicacion] of [
        ["negociosinfo", negociosPanel.EXPLICACION],
        ["seguroinfo", seguroPanel.EXPLICACION],
        ["depositoinfo", depositoPanel.EXPLICACION],
        ["limiteinfo", limitePanel.EXPLICACION],
        ["encargosinfo", encargosPanel.EXPLICACION],
        ["invitacionesinfo", invitacionesPanel.EXPLICACION],
    ]) {
        const id = `perfil_${accion}_${u}_${u}`;
        const i = interaccion(id, { user: { id: u } });
        await perfilCmd.handleButton(null, i);
        await perfilCmd.handleButton(null, i);
        expect(i.reply).toHaveBeenCalledTimes(2);
        expect(i.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(i.reply.mock.calls[0][0].content).toBe(explicacion);
        const ajena = interaccion(id, { user: { id: otro } });
        await perfilCmd.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió el panel/);
        expect(ajena.reply.mock.calls[0][0].content).not.toBe(explicacion);
    }
});

test("peor caso: movimientos largos, negocios, encargos, invitados e ids largos caben en 40 y 4.000 sin repetir ids", async () => {
    const u = "1234567890123456789";
    const largo = "x".repeat(600);
    cuenta(u, { efectivo: 9999999, banco: 9999999, negro: 9999999 });
    sembrarMovimientos(u, { cantidad: 25, largo: 600 });
    const hoy = "2026-12-29";
    for (let i = 0; i < 30; i++) {
        const dia = new Date(Date.parse(`${hoy}T12:00:00Z`) - i * DIA).toISOString().slice(0, 10);
        db.prepare("INSERT OR REPLACE INTO patrimonio_diario (userId, dia, total) VALUES (?, ?, ?)").run(u, dia, 99999999);
    }
    for (const tipo of Object.keys(negocios.CATALOGO)) {
        db.prepare(
            "INSERT OR REPLACE INTO negocios_usuario (userId, tipo, guildId, pagado, comprado_en, ultimo_ingreso_dia, nivel) VALUES (?, ?, ?, 15000, ?, '2026-01-01', 1)",
        ).run(u, tipo, G, AHORA);
    }
    db.prepare("INSERT OR REPLACE INTO blanqueo_dia (userId, dia, depositado) VALUES (?, '2026-12-29', 7500)").run(u);
    for (let i = 0; i < 12; i++) {
        db.prepare(
            "INSERT OR REPLACE INTO invitaciones (guildId, invitadoId, invitadorId, codigo, entro_en, estado, motivo) VALUES (?, ?, ?, 'c', ?, ?, ?)",
        ).run(G, `123456789012345${i}${largo.slice(0, 80)}`, u, AHORA - i, i % 2 ? "pendiente" : "invalida", largo);
    }
    const aviso = `Aviso ${largo}`;
    const pantallas = [
        ["movimientos", economia.buildMovimientos(u, u, "todo", 0, { origen: "evolucion" }), u],
        ["movimientos página 3", economia.buildMovimientos(u, u, "todo", 2, { origen: "evolucion" }), u],
        ["negocios", negociosPanel.buildNegocios(u, aviso, { origen: "retos" }), u],
        ["seguro", seguroPanel.buildSeguro(u, G, aviso, { origen: "seguridad" }), u],
        ["depósito", depositoPanel.buildDeposito(u, G, aviso, { origen: "seguridad" }), u],
        ["límite", limitePanel.buildLimite(u, aviso, { origen: "seguridad" }), u],
        ["encargos", encargosPanel.pantallaEncargos(G, u, aviso, { origen: "retos" }), u],
        ["invitaciones", invitacionesPanel.pantallaInvitaciones(G, u, null, { origen: "retos" }), u],
    ];
    for (const [nombre, payload, userId] of pantallas) {
        comprobar(payload, nombre);
        if (metaDe(payload)?.tipo === "imagen" || metaDe(payload)?.tipo === "cabecera") {
            await conImagenReal(payload, nombre, userId);
        }
    }
    const mov = texto(pantallas[0][1]);
    expect(mov.length).toBeLessThan(4000);
    expect(mov).not.toContain(largo.slice(0, 250));
    const inv = texto(pantallas[7][1]);
    expect(inv.length).toBeLessThan(4000);
    // Sin aviso gigante, los datos de cada pantalla siguen ahí.
    for (const [nombre, payload] of pantallas) {
        const t = texto(payload);
        expect({ nombre, largo: t.length <= 4000 }).toEqual({ nombre, largo: true });
    }
    const enNegocios = texto(pantallas[2][1]);
    for (const nombre of Object.values(negocios.CATALOGO).map((c) => c.nombre)) expect(enNegocios).toContain(nombre);
    expect(texto(pantallas[6][1])).toContain("🟢 Fácil");
    expect(texto(pantallas[6][1])).toContain("🔴 Difícil");
});

test("la vuelta de una subpantalla con origen llega a la sección correcta y un customId inválido no rompe", async () => {
    const u = cuenta(nuevo("vuelta"));
    const i = interaccion(`perfil_ecosec_${u}_${u}_seguridad`, { user: { id: u } });
    await perfilCmd.handleButton(null, i);
    const p = comprobar(i.editReply.mock.calls[0][0], "volver a seguridad");
    expect(texto(p)).toContain("### 🛡️ Seguridad y ahorro\n-# Sección abierta");
    const roto = economia.buildMovimientos(u, u, "todo", 0, { origen: "inventada" });
    comprobar(roto, "origen inválido");
    expect(ids(roto)).toContain(`perfil_ecosec_${u}_${u}_evolucion`);
});

test("el perfil ajeno no lleva botones de dinero ni info; oculta no enseña movimientos", async () => {
    const u = cuenta(nuevo("propia"));
    const mira = cuenta(nuevo("curiosa"));
    sembrarMovimientos(u, { cantidad: 3 });
    const ajeno = economia.buildMovimientos(mira, u, "todo", 0, { origen: "evolucion" });
    expect(ids(ajeno).some((id) => id.startsWith("perfil_") && id.endsWith("info_" + mira + "_" + mira))).toBe(false);
    expect(ids(ajeno).some((id) => id.startsWith("dinero_exportar_"))).toBe(false);
    expect(ids(ajeno)).toContain(`perfil_ecosec_${mira}_${u}_evolucion`);
});
