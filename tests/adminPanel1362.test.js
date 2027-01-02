// ⚽ Panel admin (#1362): ⚽ Apuestas en Components V2 por secciones (resumen de pendientes, quinielas abiertas y
// caducados) y una fila por acción con su botón; crear quiniela por deporte en filas paginadas; avisos en su
// pantalla; liquidación con el mismo comportamiento, resultado V2 paginado con vuelta y errores claros. Conserva
// ids de siempre, permisos, reglas, formularios, cobros y auditoría.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const guildSettings = require("../src/systems/guildSettings");
const liquidacion = require("../src/systems/apuestas/liquidacion");
const enviosApuestas = require("../src/discord/envios/apuestas");
const retos = require("../src/juegos/retos/retos");
const quinielaServicio = require("../src/juegos/apuestas/quiniela");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;
let n = 0;
const nuevoServidor = () => `g-admin-1362-${++n}`;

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
        getRadioGroup: (id) => valores[id] ?? "",
        getSelectedChannels: () => new Map(),
        getSelectedRoles: () => new Map(),
        getSelectedUsers: () => new Map(),
        getStringSelectValues: () => null,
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
        message: { id: "msg-1362", flags: FLAG_V2, attachments: [], components: [] },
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
    return { payload, i };
}

async function cerrar(customId, extra = {}) {
    const { payload } = await pulsar(customId, extra);
    comprobarV2(payload, customId);
    return payload;
}

const siguientePagina = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;

const limpiar = () => {
    for (const tabla of ["quiniela_apuestas", "quiniela_partidos", "quinielas", "apuestas_usuario", "apuestas_partidos"])
        db.prepare(`DELETE FROM ${tabla}`).run();
};

const hace = (horas) => new Date(Date.now() - horas * 3600 * 1000).toISOString();
const dentro = (horas) => new Date(Date.now() + horas * 3600 * 1000).toISOString();

function partido(matchId, deporte = "laliga", { estado = "abierto", inicio = dentro(24) } = {}) {
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, ?, ?, 2, 3, 4)",
    ).run(matchId, `Local ${matchId}`, `Visitante ${matchId}`, inicio, estado, deporte);
}

function apuesta(userId, matchId, cantidad = 100) {
    db.prepare("INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', ?, 2, 0)").run(
        userId,
        matchId,
        cantidad,
    );
}

function quiniela(deporte, jornada, estado = "abierta") {
    return Number(
        db
            .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES (?, ?, ?, ?)")
            .run(deporte, jornada, estado, new Date().toISOString()).lastInsertRowid,
    );
}

const resumenBase = (extra = {}) => ({
    pagadas: 2,
    fallidas: 1,
    total: 3,
    partidosProcesados: { laliga: 1 },
    quinielasCerradas: 1,
    premiosQuiniela: 500,
    caducados: 0,
    reembolsos: 0,
    pagos: [{ userId: "u1", premio: 400, descripcion: "Local vs Visitante" }],
    partidos: [
        {
            deporte: "laliga",
            home: "Betis",
            away: "Sevilla",
            marcador: "2-1",
            apostantes: 2,
            ganadores: ["u1"],
            repartido: 400,
        },
    ],
    quinielas: [
        {
            deporte: "laliga",
            jornada: "Jornada 10",
            jugadores: 3,
            minimo: 5,
            maxAciertos: 8,
            partidos: 10,
            ganadores: ["u1", "u2"],
            premioUnitario: 250,
        },
    ],
    retos: [],
    retosCerrados: [],
    ...extra,
});

beforeEach(() => {
    limpiar();
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-cabecera"));
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("⚽ Apuestas por secciones", () => {
    test("sin partidos: resumen vacío, límites, premios y avisos en V2 y dentro de los límites", async () => {
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_apu_home", { guildId: g });
        const t = texto(p);
        expect(t).toContain("⏳ Apuestas pendientes");
        expect(t).toContain("Ninguna.");
        expect(t).toContain("🧾 Quinielas abiertas");
        expect(t).toContain("↩️ Caducados (7 días)");
        expect(t).toContain("0 partidos sin resultado (reembolsados)");
        expect(t).toContain("🚦 Límites por jugador");
        expect(t).toContain("Tope diario (partidos y quiniela): sin límite");
        expect(t).toContain("🏆 Premios de la liga");
        expect(t).toContain("📢 Avisos");
        expect(t).toContain("Resultados: no se publican (solo DM a quien cobra)");
        expect(t).not.toContain("Sección abierta");
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_apu_liquidar",
                "paneladmin_apu_limites",
                "paneladmin_apu_premios",
                "paneladmin_apu_crear",
                "paneladmin_apu_avisos",
                "paneladmin_apu_home",
                "paneladmin_home",
            ]),
        );
        expect(JSON.parse(JSON.stringify(p)).components[0].components.filter((c) => c.type === 9)).toHaveLength(5);
    });

    test("con los 7 deportes pendientes, quinielas abiertas y un caducado se ve todo el resumen", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, {
            "apuestas.tope_diario": 20000,
            "apuestas.max_partido": 150,
            "liga.premio_1": 1500,
            "liga.premio_2": 700,
            "liga.premio_3": 0,
        });
        const deportes = ["laliga", "premier", "champions", "mundial", "eurocopa", "copa_rey", "europa"];
        for (const [k, deporte] of deportes.entries()) {
            partido(`m-${deporte}`, deporte);
            apuesta(`u-${deporte}`, `m-${deporte}`, 100 + k);
            quiniela(deporte, `Jornada ${k + 1}`);
        }
        partido("m-caducado", "laliga", { estado: "caducado", inicio: hace(24) });
        const p = await cerrar("paneladmin_apu_home", { guildId: g });
        const t = texto(p);
        for (const [k, deporte] of deportes.entries()) {
            expect(t).toContain(`Jornada ${k + 1}: **0** jugadores, bote 0 🪙`);
            expect(t).toMatch(new RegExp(`${deporte}|LaLiga|Premier|Champions|Mundial|Eurocopa|Copa del Rey|Europa League`));
        }
        expect(t).toContain("**1** apuestas en 1 partidos (100 🪙)");
        expect(t).toContain("1 partidos sin resultado (reembolsados)");
        expect(t).toContain("Tope diario (partidos y quiniela): **20.000** 🪙");
        expect(t).toContain("Máximo por partido: **150** 🪙");
        expect(t).toContain("1.º **1500** 🪙 · 2.º **700** 🪙 · 3.º **0** 🪙");
    });

    test("sin cabecera dibujada (falla el dibujo) sale igual en V2 con el título de texto", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValueOnce(new Error("resvg caído"));
        const g = nuevoServidor();
        const p = await cerrar("paneladmin_apu_home", { guildId: g });
        expect(texto(p)).toContain("## ⚽ Apuestas");
        expect(ids(p)).toContain("paneladmin_apu_liquidar");
    });
});

describe("🧾 Crear quiniela por deporte en filas", () => {
    test("los 7 deportes salen en filas, paginados de 6 en 6, y el botón de cada uno crea y audita", async () => {
        const g = nuevoServidor();
        const crear = jest.spyOn(quinielaServicio, "crearQuiniela").mockResolvedValue({
            ok: true,
            mensaje: "✅ Quiniela **Jornada 12** creada (Champions) con 10 partidos.",
        });
        const p1 = await cerrar("paneladmin_apu_crear", { guildId: g });
        expect(texto(p1)).toContain("Página 1/2");
        expect(texto(p1)).toContain("Champions");
        expect(siguientePagina(p1)).toBe("paneladmin_apu_crear_p_1");
        expect(ids(p1).filter((id) => id.startsWith("paneladmin_apu_quiniela_"))).toHaveLength(6);

        const p2 = await cerrar("paneladmin_apu_crear_p_1", { guildId: g });
        expect(texto(p2)).toContain("Página 2/2");
        const todos = [...ids(p1), ...ids(p2)].filter((id) => id.startsWith("paneladmin_apu_quiniela_"));
        expect(todos).toEqual(
            ["laliga", "premier", "champions", "mundial", "eurocopa", "copa_rey", "europa"].map((k) => `paneladmin_apu_quiniela_${k}`),
        );
        const fuera = await cerrar("paneladmin_apu_crear_p_99", { guildId: g });
        expect(texto(fuera)).toBe(texto(p2));

        const { payload: res, i } = await pulsar("paneladmin_apu_quiniela_champions", { guildId: g });
        comprobarV2(res, "resultado crear quiniela");
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(crear).toHaveBeenCalledWith("champions", ADMIN);
        expect(texto(res)).toContain("Jornada 12");
        expect(ids(res)).toContain("paneladmin_apu_home");
        expect(auditoria(g, "quiniela.create")).toBe(1);

        crear.mockResolvedValueOnce({ ok: false, mensaje: "⚠️ Ya existe una quiniela activa para esta competición." });
        const fallo = await cerrar("paneladmin_apu_quiniela_laliga", { guildId: g });
        expect(texto(fallo)).toContain("Ya existe una quiniela activa");
        expect(auditoria(g, "quiniela.create")).toBe(1);
    });

    test("una quiniela ya abierta se avisa en la fila del deporte sin desactivar el botón", async () => {
        const g = nuevoServidor();
        quiniela("laliga", "Jornada 12");
        const p = await cerrar("paneladmin_apu_crear", { guildId: g });
        expect(texto(p)).toContain("Ya hay una quiniela abierta esta jornada.");
        expect(botones(p).find((b) => b.custom_id === "paneladmin_apu_quiniela_laliga").disabled).toBeFalsy();
    });
});

describe("📢 Avisos de apuestas en filas", () => {
    test("canal, no publicar, recordatorio y destacado con sus botones de siempre", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, { "apuestas.canal_resultados": "", "apuestas.destacado": true });
        let p = await cerrar("paneladmin_apu_avisos", { guildId: g });
        expect(texto(p)).toContain("No se publican en ningún canal");
        expect(texto(p)).toContain("⭐ Partido destacado del día");
        let porId = new Map(botones(p).map((b) => [b.custom_id, b]));
        expect(porId.get("paneladmin_apu_canal_quitar").disabled).toBe(true);
        expect(porId.get("paneladmin_apu_destacado").label).toBe("⭐ Quitar el destacado");

        guildSettings.setSetting(g, "apuestas.canal_resultados", "123456789012345678");
        p = await cerrar("paneladmin_apu_avisos", { guildId: g });
        expect(texto(p)).toContain("Los resultados se publican en <#123456789012345678>.");
        porId = new Map(botones(p).map((b) => [b.custom_id, b]));
        expect(porId.get("paneladmin_apu_canal_quitar").disabled).toBe(false);
        expect(ids(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_apu_canal",
                "paneladmin_apu_canal_quitar",
                "paneladmin_apu_recordatorio",
                "paneladmin_apu_destacado",
                "paneladmin_apu_home",
            ]),
        );

        const prompt = await pulsar("paneladmin_apu_canal", { guildId: g });
        expect(JSON.stringify(prompt.i.reply.mock.calls[0][0])).toContain("paneladmin_apu_canal_select");
    });

    test("quitar canal y alternar el destacado auditan y vuelven a la portada V2", async () => {
        const g = nuevoServidor();
        guildSettings.setManySettings(g, { "apuestas.canal_resultados": "123456789012345678", "apuestas.destacado": true });
        const quitado = await cerrar("paneladmin_apu_canal_quitar", { guildId: g });
        expect(guildSettings.getSettings(g).apuestas.canal_resultados).toBe("");
        expect(ids(quitado)).toContain("paneladmin_apu_liquidar");
        expect(auditoria(g, "apuestas.canal.quitar")).toBe(1);

        const destacado = await cerrar("paneladmin_apu_destacado", { guildId: g });
        expect(guildSettings.getSettings(g).apuestas.destacado).toBe(false);
        expect(ids(destacado)).toContain("paneladmin_apu_avisos");
        expect(auditoria(g, "apuestas.destacado")).toBe(1);
        // Pulsarlo dos veces seguidas deja el estado inicial y audita cada cambio, como antes.
        await cerrar("paneladmin_apu_destacado", { guildId: g });
        expect(guildSettings.getSettings(g).apuestas.destacado).toBe(true);
        expect(auditoria(g, "apuestas.destacado")).toBe(2);
    });

    test("los botones de límites, premios y recordatorio abren los mismos formularios de siempre", async () => {
        const g = nuevoServidor();
        for (const [botonId, modalId] of [
            ["paneladmin_apu_limites", "paneladmin_apu_limites_modal"],
            ["paneladmin_apu_premios", "paneladmin_apu_premios_modal"],
            ["paneladmin_apu_recordatorio", "paneladmin_apu_recordatorio_modal"],
        ]) {
            const i = interaccion({ customId: botonId, guildId: g });
            await paneladmin.handleButton(i.client, i);
            expect(i.showModal.mock.calls[0][0].data.custom_id).toBe(modalId);
        }
    });

    test("los formularios guardan con auditoría y devuelven la portada V2 con aviso; los valores malos avisan sin guardar", async () => {
        const g = nuevoServidor();
        const formulario = async (customId, valores) => {
            const i = interaccion({ customId, guildId: g, fields: campos(valores) });
            await paneladmin.handleModal(i.client, i);
            return i;
        };
        const lim = await formulario("paneladmin_apu_limites_modal", { tope: "20000", partido: "0" });
        const limP = respuestaDe(lim);
        comprobarV2(limP, "límites guardados");
        expect(texto(limP)).toContain("✅ Límites actualizados.");
        expect(texto(limP)).toContain("Tope diario (partidos y quiniela): **20.000** 🪙");
        expect(auditoria(g, "apuestas.limites")).toBe(1);

        const prem = await formulario("paneladmin_apu_premios_modal", { p1: "1500", p2: "700", p3: "0" });
        const premP = respuestaDe(prem);
        comprobarV2(premP, "premios guardados");
        expect(texto(premP)).toContain("✅ Premios de la liga actualizados.");
        expect(auditoria(g, "apuestas.liga_premios")).toBe(1);

        const rec = await formulario("paneladmin_apu_recordatorio_modal", { activo: "1", minutos: "45", horas_quiniela: "3" });
        const recP = respuestaDe(rec);
        comprobarV2(recP, "recordatorio guardado");
        expect(texto(recP)).toContain("✅ Recordatorio actualizado.");
        expect(guildSettings.getSettings(g).apuestas).toMatchObject({
            recordatorio: true,
            recordatorio_min: 45,
            recordatorio_quiniela_horas: 3,
        });
        expect(auditoria(g, "apuestas.recordatorio")).toBe(1);

        const malo = await formulario("paneladmin_apu_limites_modal", { tope: "-1", partido: "0" });
        expect(malo.reply.mock.calls[0][0].content).toMatch(/números enteros/);
        expect(auditoria(g, "apuestas.limites")).toBe(1);
        const malRec = await formulario("paneladmin_apu_recordatorio_modal", { activo: "1", minutos: "2" });
        expect(malRec.reply.mock.calls[0][0].content).toMatch(/entre 5 y 1440/);
        expect(auditoria(g, "apuestas.recordatorio")).toBe(1);
    });
});

describe("💸 Liquidar ahora", () => {
    test("hace las mismas llamadas en el mismo orden, audita igual y pinta el resultado V2 con vuelta", async () => {
        const g = nuevoServidor();
        const resumen = resumenBase({
            caducados: 1,
            reembolsos: 2,
            retosCerrados: [{ creador: "u1", rival: "u2", partido: "Local vs Visitante", ganador: "u1", premio: 10 }],
        });
        const orden = [];
        const liquidar = jest.spyOn(liquidacion, "liquidarApuestas").mockImplementation(async (opts) => {
            orden.push(["liquidar", opts]);
            return resumen;
        });
        const avisar = jest.spyOn(enviosApuestas, "avisarGanadores").mockImplementation(async (...args) => orden.push(["avisar", ...args]));
        const anunciar = jest
            .spyOn(enviosApuestas, "anunciarResultados")
            .mockImplementation(async (...args) => orden.push(["anunciar", ...args]));
        const actualizar = jest.spyOn(retos, "actualizarMensajes").mockImplementation(async (...args) => orden.push(["retos", ...args]));

        const { payload, i } = await pulsar("paneladmin_apu_liquidar", { guildId: g });
        comprobarV2(payload, "resultado de liquidar");
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EPHEMERAL });
        expect(auditoria(g, "apuestas.liquidar")).toBe(1);
        expect(orden).toEqual([
            ["liquidar", { origen: "manual:admin" }],
            ["avisar", i.client, resumen.pagos],
            ["anunciar", i.client, resumen],
            ["retos", i.client, resumen.retosCerrados],
        ]);
        expect(liquidar).toHaveBeenCalledTimes(1);
        expect(avisar).toHaveBeenCalledTimes(1);
        expect(anunciar).toHaveBeenCalledTimes(1);
        expect(actualizar).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);

        const t = texto(payload);
        expect(t).toContain("💸 Pago de apuestas deportivas");
        expect(t).toContain("🏆 **Apuestas ganadoras:** 2");
        expect(t).toContain("❌ **Apuestas perdedoras:** 1");
        expect(t).toContain("📊 **Total procesadas:** 3");
        expect(t).toContain("🗓️ **Partidos finalizados:** 1");
        expect(t).toContain("🧾 **Quinielas cerradas:** 1");
        expect(t).toContain("🎁 **Premios quiniela repartidos:** 500");
        expect(t).toContain("↩️ **Sin resultado (más de 3 días):** 1 · **apuestas reembolsadas:** 2");
        expect(t).toContain("⚔️ **Retos a partidos cerrados:** 1");
        expect(t).toContain("**Deportes procesados:**\n• LaLiga 🇪🇸: **1** partidos");
        expect(t).toContain("✅ Procesamiento completado.");
        expect(t).not.toContain("Betis");
        expect(t).not.toContain("Quiniela Jornada 10");
        expect(t).not.toContain("Partidos cerrados");
        expect(ids(payload)).not.toEqual(expect.arrayContaining([expect.stringMatching(/^paneladmin_apu_liq_p_/)]));
        expect(ids(payload)).toContain("paneladmin_apu_home");
        expect(botones(payload).find((b) => b.custom_id === "paneladmin_apu_home").label).toBe("◀ Apuestas");
        expect(payload.components[0].toJSON().accent_color).toBe(0x27ae60);
    });

    test("sin nada pendiente muestra el resumen de siempre en azul y sin paginar", async () => {
        const g = nuevoServidor();
        const vacio = resumenBase({
            total: 0,
            pagadas: 0,
            fallidas: 0,
            partidosProcesados: {},
            quinielasCerradas: 0,
            premiosQuiniela: 0,
            caducados: 0,
            reembolsos: 0,
            partidos: [],
            quinielas: [],
        });
        jest.spyOn(liquidacion, "liquidarApuestas").mockResolvedValue(vacio);
        jest.spyOn(enviosApuestas, "avisarGanadores").mockResolvedValue();
        jest.spyOn(enviosApuestas, "anunciarResultados").mockResolvedValue();
        jest.spyOn(retos, "actualizarMensajes").mockResolvedValue();
        const p = await cerrar("paneladmin_apu_liquidar", { guildId: g });
        const t = texto(p);
        expect(t).toContain("📊 **Total procesadas:** 0");
        expect(t).toContain("📋 No había apuestas pendientes de pago.");
        expect(t).not.toContain("✅ Procesamiento completado.");
        expect(t).not.toContain("Deportes procesados");
        expect(p.components[0].toJSON().accent_color).toBe(0x2980b9);
    });

    test("liquidación en curso, error y doble pulsación salen en V2 con vuelta y sin envíos", async () => {
        const g = nuevoServidor();
        const avisar = jest.spyOn(enviosApuestas, "avisarGanadores").mockResolvedValue();
        const anunciar = jest.spyOn(enviosApuestas, "anunciarResultados").mockResolvedValue();
        jest.spyOn(retos, "actualizarMensajes").mockResolvedValue();
        const liquidar = jest.spyOn(liquidacion, "liquidarApuestas");

        liquidar.mockResolvedValueOnce(null);
        const curso = await cerrar("paneladmin_apu_liquidar", { guildId: g });
        expect(texto(curso)).toMatch(/Ya hay una liquidación en marcha, prueba en un momento\./);
        expect(ids(curso)).toContain("paneladmin_apu_home");
        expect(avisar).not.toHaveBeenCalled();
        expect(anunciar).not.toHaveBeenCalled();

        liquidar.mockRejectedValueOnce(new Error("Falta ODDS_API_KEY en .env"));
        const error = await cerrar("paneladmin_apu_liquidar", { guildId: g });
        expect(texto(error)).toContain("Falta ODDS_API_KEY en .env");
        expect(ids(error)).toContain("paneladmin_apu_home");
        expect(avisar).not.toHaveBeenCalled();
        expect(auditoria(g, "apuestas.liquidar")).toBe(2);

        liquidar.mockResolvedValueOnce(resumenBase());
        const a = await cerrar("paneladmin_apu_liquidar", { guildId: g });
        liquidar.mockResolvedValueOnce(resumenBase());
        const b = await cerrar("paneladmin_apu_liquidar", { guildId: g });
        expect(texto(a)).toContain("Pago de apuestas deportivas");
        expect(texto(b)).toContain("Pago de apuestas deportivas");
        expect(auditoria(g, "apuestas.liquidar")).toBe(4);
        expect(avisar).toHaveBeenCalledTimes(2);
        expect(anunciar).toHaveBeenCalledTimes(2);
    });

    test("un resultado con muchos partidos no se pagina ni añade detalle de partidos o quinielas", async () => {
        const g = nuevoServidor();
        const partidos = Array.from({ length: 45 }, (_, k) => ({
            deporte: k % 2 ? "premier" : "laliga",
            home: `Equipo local ${k} ${"x".repeat(10)}`,
            away: `Equipo visitante ${k}`,
            marcador: "2-1",
            apostantes: 2,
            ganadores: [`u${k}`],
            repartido: 200,
        }));
        jest.spyOn(liquidacion, "liquidarApuestas").mockResolvedValue(resumenBase({ partidos }));
        jest.spyOn(enviosApuestas, "avisarGanadores").mockResolvedValue();
        jest.spyOn(enviosApuestas, "anunciarResultados").mockResolvedValue();
        jest.spyOn(retos, "actualizarMensajes").mockResolvedValue();

        const p = await cerrar("paneladmin_apu_liquidar", { guildId: g });
        const t = texto(p);
        expect(t).toContain("💸 Pago de apuestas deportivas");
        expect(t).toContain("✅ Procesamiento completado.");
        expect(t).not.toContain("Equipo local 0");
        expect(t).not.toContain("Betis");
        expect(t).not.toContain("Página");
        expect(ids(p)).not.toEqual(expect.arrayContaining([expect.stringMatching(/^paneladmin_apu_liq_p_/)]));
        expect(botones(p).some((b) => b.label === "▶" || b.label === "◀")).toBe(false);
    });

    test("la API de fuera no responde: la liquidación real termina sin romper y sale en V2", async () => {
        const g = nuevoServidor();
        partido("api-caida", "laliga", { inicio: hace(5) });
        apuesta("u1", "api-caida", 100);
        const anteriorKey = process.env.ODDS_API_KEY;
        const anteriorFetch = global.fetch;
        process.env.ODDS_API_KEY = "clave-de-prueba";
        global.fetch = jest.fn(async () => {
            throw new Error("sin respuesta");
        });
        jest.spyOn(enviosApuestas, "avisarGanadores").mockResolvedValue();
        jest.spyOn(enviosApuestas, "anunciarResultados").mockResolvedValue();
        jest.spyOn(retos, "actualizarMensajes").mockResolvedValue();
        try {
            const { payload, i } = await pulsar("paneladmin_apu_liquidar", { guildId: g });
            comprobarV2(payload, "API sin respuesta");
            expect(i.deferReply).toHaveBeenCalled();
            const t = texto(payload);
            expect(t).toContain("📊 **Total procesadas:** 0");
            expect(t).toContain("No había apuestas pendientes de pago.");
            expect(ids(payload)).toContain("paneladmin_apu_home");
            expect(db.prepare("SELECT pagado FROM apuestas_usuario WHERE match_id = 'api-caida'").get().pagado).toBe(0);
        } finally {
            if (anteriorKey === undefined) delete process.env.ODDS_API_KEY;
            else process.env.ODDS_API_KEY = anteriorKey;
            global.fetch = anteriorFetch;
        }
    });
});

describe("🔒 Ids de siempre, mensajes anteriores y permisos", () => {
    test("un mensaje anterior al cambio pasa a V2 y sus botones viejos siguen funcionando", async () => {
        const g = nuevoServidor();
        const viejo = { id: "msg-viejo-1362", flags: 0, content: "Panel antiguo", embeds: [{ data: { title: "Viejo" } }] };
        const crear = jest.spyOn(quinielaServicio, "crearQuiniela").mockResolvedValue({ ok: true, mensaje: "✅ Quiniela creada." });
        const home = await cerrar("paneladmin_apu_home", { guildId: g, message: viejo });
        expect(ids(home)).toContain("paneladmin_apu_liquidar");
        const avisos = await cerrar("paneladmin_apu_avisos", { guildId: g, message: viejo });
        expect(ids(avisos)).toContain("paneladmin_apu_destacado");
        const quiniela = await cerrar("paneladmin_apu_quiniela_laliga", { guildId: g, message: viejo });
        expect(crear).toHaveBeenCalled();
        expect(texto(quiniela)).toContain("Quiniela creada.");
        expect(ids(quiniela)).toContain("paneladmin_apu_home");
    });

    test("sin permiso de admin no se abre ninguna pantalla ni se ejecuta ninguna acción", async () => {
        const g = nuevoServidor();
        const liquidar = jest.spyOn(liquidacion, "liquidarApuestas").mockResolvedValue(resumenBase());
        const modal = interaccion({
            customId: "paneladmin_apu_limites_modal",
            guildId: g,
            admin: false,
            fields: campos({ tope: "1", partido: "1" }),
        });
        await paneladmin.handleModal(modal.client, modal);
        expect(ultimo(modal.reply).content).toBe("No tienes permisos.");
        expect(auditoria(g, "apuestas.limites")).toBe(0);

        for (const customId of [
            "paneladmin_apu_home",
            "paneladmin_apu_avisos",
            "paneladmin_apu_crear",
            "paneladmin_apu_crear_p_1",
            "paneladmin_apu_limites",
            "paneladmin_apu_premios",
            "paneladmin_apu_recordatorio",
            "paneladmin_apu_canal",
            "paneladmin_apu_canal_quitar",
            "paneladmin_apu_destacado",
            "paneladmin_apu_liquidar",
            "paneladmin_apu_quiniela_laliga",
        ]) {
            const i = interaccion({ customId, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
            expect(i.deferReply).not.toHaveBeenCalled();
            expect(i.showModal).not.toHaveBeenCalled();
        }
        expect(liquidar).not.toHaveBeenCalled();
    });
});
