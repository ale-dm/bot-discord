// #999: 📌 Pendiente dentro de /perfil (solo en tu perfil y en privado). Reúne /trabajar, encargos,
// misiones del pase y racha sin cobrar ni consumir nada, y oculta lo desactivado o sin permiso.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const encargosSistema = require("../src/systems/encargos");
const paseSistema = require("../src/systems/pase/pase");
const { misionesDeHoy } = require("../src/systems/pase/misiones");
const xp = require("../src/systems/xpSystem");
const rachas = require("../src/systems/xp/rachas");
const trabajo = require("../src/systems/duende/trabajo");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfil = require("../src/paneles/perfil");
const { buildPendiente } = require("../src/paneles/perfil/pendiente");
const perfilCmd = require("../src/commands/progresion/perfil");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

const G = "g-perfil-pendiente";
const U = "u";
const OTRO = "otro";
// Miércoles 2026-10-28 12:00 de Madrid (invierno, UTC+1).
const AHORA = Date.UTC(2026, 9, 28, 11, 0);
const DIA = 86400 * 1000;
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => "https://cdn.example/a.png" },
});
const cache = new Map([miembro(U, "u"), miembro(OTRO, "otro")].map((m) => [m.id, m]));
const guild = {
    id: G,
    name: "Servidor de pruebas",
    memberCount: 2,
    members: { cache, fetch: jest.fn(async (id) => cache.get(id) || null) },
    roles: { cache: new Map() },
    iconURL: () => "https://cdn.example/icono.png",
};

function comprobar(payload, nombre, { edicion = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
        expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    } else {
        expect({ nombre, content: "content" in payload }).toEqual({ nombre, content: false });
        expect({ nombre, embeds: "embeds" in payload }).toEqual({ nombre, embeds: false });
    }
    expect({ nombre, allowedMentions: payload.allowedMentions }).toEqual({ nombre, allowedMentions: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    expect({ nombre, contenedor: payload.components[0].toJSON().type }).toEqual({ nombre, contenedor: 17 });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, largo: id.length <= 100 }).toEqual({ nombre, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    return payload;
}

const mensajePublico = (userId = U) => ({
    id: nuevoId("publico"),
    flags: FLAG_V2,
    interaction: { user: { id: userId } },
    components: [],
});

function interaccion(customId, extra = {}) {
    const id = nuevoId("resp");
    return {
        customId,
        guild,
        guildId: G,
        channelId: "canal-1",
        user: { id: U, username: "u", tag: "u" },
        member: { id: U, roles: { cache: new Map() }, permissions: { has: () => false } },
        client: { users: { fetch: jest.fn(async (uid) => ({ id: uid, username: uid })) } },
        message: mensajePublico(),
        options: { getUser: () => null, getString: () => null, getBoolean: () => false },
        reply: jest.fn(async () => ({ resource: { message: { id } } })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id })),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: id } })),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

function persona(id = U) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = 1200, saldo = 3000, negro = 0 WHERE userId = ?").run(id);
    return id;
}

function fijarPase(id, xpPase, { completadas = 1, temp = paseSistema.temporadaDe(AHORA).numero } = {}) {
    db.prepare("INSERT OR REPLACE INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)").run(G, temp, id, xpPase);
    const dia = paseSistema.diaDe(AHORA);
    misionesDeHoy(AHORA).forEach((m, i) => {
        db.prepare(
            `INSERT OR REPLACE INTO pase_misiones (guildId, temporada, userId, dia, mision, progreso, completada)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).run(G, temp, id, dia, m.id, i < completadas ? m.meta : 0, i < completadas ? 1 : 0);
    });
}

function fijarCooldownTrabajo(id = U, restanteSec = 1200) {
    db.prepare(
        `INSERT INTO action_limits (guildId, scope, userId, lastTs, day, dayCount) VALUES (?, 'trabajar', ?, ?, ?, 1)
         ON CONFLICT(guildId, scope, userId) DO UPDATE SET lastTs = excluded.lastTs, day = excluded.day, dayCount = excluded.dayCount`,
    ).run(G, String(id), AHORA - (1800 - restanteSec) * 1000, "2026-10-28");
}

function fijarRacha(id, dias, ultimoDia) {
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, streak_dias, streak_last_day)
         VALUES (?, ?, 0, 0, 0, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET streak_dias = excluded.streak_dias, streak_last_day = excluded.streak_last_day`,
    ).run(G, id, dias, ultimoDia);
}

const hoyMadrid = () => rachas.madridDateStr(new Date(AHORA));
const ayerMadrid = () => rachas.madridDateStr(new Date(AHORA - DIA));
const opcionesMas = (payload, ownerId = U) =>
    selects(payload)
        .find((s) => s.custom_id === `perfil_mas_${ownerId}_${ownerId}`)
        ?.options.map((o) => o.value);

beforeEach(() => {
    db.prepare("DELETE FROM encargos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_progreso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_misiones WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_recompensas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM action_limits WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM xp_users WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM historial WHERE userId IN (?, ?)").run(U, OTRO);
    db.prepare("DELETE FROM banco WHERE userId IN (?, ?)").run(U, OTRO);
    db.prepare("DELETE FROM usuarios WHERE id IN (?, ?)").run(U, OTRO);
    guildSettings.setSetting(G, "pase.activo", true);
    xp.setConfig(G, "streak_enabled", "1");
    for (const clave of ["perfil", "pase", "trabajar"])
        guildSettings.setCommandAcl(G, clave, { enabled: true, allowedChannels: [], allowedRoles: [] });
});

afterEach(() => {
    jest.useRealTimers();
});

test("📌 Pendiente sale en el desplegable Más solo en tu perfil, se abre en privado y sin botones de cobrar", async () => {
    persona(U);
    persona(OTRO);
    const propio = comprobar(await perfil.buildPerfil(guild, U, U), "perfil propio");
    expect(opcionesMas(propio)).toEqual(["pase", "pendiente", "ajustes"]);
    const perfilAjeno = comprobar(await perfil.buildPerfil(guild, U, OTRO), "perfil ajeno");
    expect(ids(perfilAjeno).some((id) => id.startsWith("perfil_mas_"))).toBe(false);

    const i = interaccion(`perfil_mas_${U}_${U}`, { values: ["pendiente"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, i);
    expect(i.update).not.toHaveBeenCalled();
    expect(i.deferReply).toHaveBeenCalledWith({ flags: MessageFlags.Ephemeral, withResponse: true });
    const payload = comprobar(i.editReply.mock.calls.at(-1)[0], "pendiente privado");
    expect(texto(payload)).toContain("/trabajar");
    const menu = selects(payload).find((s) => s.custom_id === `perfil_mas_${U}_${U}`);
    expect(menu.options.find((o) => o.value === "pendiente").default).toBe(true);
    const botonesLista = botones(payload);
    expect(botonesLista.map((b) => b.custom_id)).toEqual([
        `perfil_ver_${U}_${U}`,
        `perfil_eco_${U}_${U}`,
        `perfil_juegos_${U}_${U}`,
        `perfil_logros_${U}_${U}_0_0_tab`,
        `perfil_rank_${U}_${U}_nivel_0_tab`,
    ]);
    expect(botonesLista.some((b) => /cobrar|reclamar/i.test(`${b.label} ${b.custom_id}`))).toBe(false);
    expect(texto(payload)).toContain("Solo informa");

    // Pulsarlo dos veces seguidas abre dos privados y no toca el público.
    const otra = interaccion(`perfil_mas_${U}_${U}`, { values: ["pendiente"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, otra);
    expect(otra.deferReply).toHaveBeenCalledTimes(1);
    expect(otra.update).not.toHaveBeenCalled();
    comprobar(otra.editReply.mock.calls.at(-1)[0], "pendiente dos veces");

    // Otra persona no puede abrirlo desde tu desplegable ni el de su propio perfil ajeno.
    const ajena = interaccion(`perfil_mas_${U}_${U}`, { values: ["pendiente"], user: { id: OTRO, username: "otro" } });
    await perfilCmd.handleSelect(null, ajena);
    expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió/);
    expect(ajena.deferReply).not.toHaveBeenCalled();
    const dePerfilAjeno = interaccion(`perfil_mas_${U}_${OTRO}`, { values: ["pendiente"] });
    await perfilCmd.handleSelect(null, dePerfilAjeno);
    expect(dePerfilAjeno.reply.mock.calls[0][0].content).toMatch(/tu propio perfil/);
    expect(dePerfilAjeno.deferReply).not.toHaveBeenCalled();
});

test("/perfil seccion:pendiente entra directo, siempre en privado, y nadie ve el pendiente de otro", async () => {
    persona(U);
    const correr = async (extra = {}) => {
        const pollo = { id: nuevoId("resp") };
        const i = interaccion("perfil", {
            message: undefined,
            options: {
                getUser: (nombre) => (nombre === "usuario" && extra.usuario ? { id: extra.usuario } : null),
                getString: (nombre) => (nombre === "seccion" ? "pendiente" : null),
                getBoolean: () => false,
            },
            reply: jest.fn(async () => ({ resource: { message: { id: pollo.id } } })),
            ...extra.over,
        });
        delete i.deferReply;
        delete i.editReply;
        delete i.update;
        delete i.deferUpdate;
        await perfilCmd.run(null, i);
        return { i, id: pollo.id };
    };

    const { i, id } = await correr();
    const payload = comprobar(i.reply.mock.calls[0][0], "seccion pendiente");
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.withResponse).toBe(true);
    expect(perfilPrivado.esDePerfilPrivado(id)).toBe(true);
    expect(
        perfilCmd.data
            .toJSON()
            .options.find((o) => o.name === "seccion")
            .choices.map((c) => c.value),
    ).toContain("pendiente");

    const ajena = await correr({ usuario: OTRO });
    expect(ajena.i.reply.mock.calls[0][0].content).toMatch(/Solo puedes ver tu propio pendiente/);
    expect(ajena.i.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(ajena.i.reply.mock.calls[0][0].embeds).toBeUndefined();
    expect(ajena.i.reply).toHaveBeenCalledTimes(1);
});

test("las líneas coinciden con cada sistema: disponible, en espera y completado sin cobrar", () => {
    persona(U);
    fijarCooldownTrabajo(U, 1200);
    const SEIS = Date.UTC(2026, 9, 28, 6, 0);
    const eEnc = encargosSistema.deLaSemana(G, U, SEIS);
    db.prepare(
        "UPDATE encargos SET progreso = meta, completado_en = ?, reclamado_en = NULL WHERE guildId = ? AND userId = ? AND semana = ? AND slot = 0",
    ).run(SEIS, G, U, eEnc.semana);
    fijarPase(U, 600, { completadas: 1 });
    fijarRacha(U, 5, ayerMadrid());

    const fake = interaccion("irrelevante");
    const payload = comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "pendiente con datos");
    const t = texto(payload);
    const estadoTrabajo = trabajo.estado(G, U, AHORA);
    expect(estadoTrabajo).toMatchObject({ disponible: false, retrySeconds: 1200, disponibleEn: AHORA + 1200 * 1000 });
    expect(t).toContain("### 💼 /trabajar");
    expect(t).toContain("no disponible · vuelve <t:");
    expect(t).toContain(`<t:${Math.floor((AHORA + 1200 * 1000) / 1000)}:R>`);

    const semana = encargosSistema.deLaSemanaSinEscribir(G, U, AHORA);
    expect(semana).toEqual(encargosSistema.deLaSemana(G, U, AHORA));
    expect(t).toContain("### 📋 Encargos de la semana");
    expect(t).toContain("disponible · 1/3 hechos · 🎁 1 completado sin cobrar");
    expect(t).toContain(`<t:${Math.floor(semana.fin / 1000)}:R>`);

    const estadoPase = paseSistema.estado(G, U, AHORA);
    expect(estadoPase.pendientes.length).toBeGreaterThan(0);
    expect(t).toContain("### 🧩 Misiones del pase");
    expect(t).toContain(`disponible · 1/3 hechas · 🎁 ${estadoPase.pendientes.length} recompensa`);
    expect(t).toContain("### 🎁 Completado sin cobrar");
    expect(t).toContain(`1 encargo de la semana y ${estadoPase.pendientes.length} recompensa`);

    expect(xp.estadoRacha(G, U, AHORA)).toEqual({ habilitada: true, dias: 5, hoyCuenta: false });
    expect(t).toContain("### 🔥 Racha");
    expect(t).toContain("5 días · disponible hoy al ganar XP (hoy aún no cuenta)");

    // Con la racha ya contada hoy, avisa de que la próxima oportunidad es mañana.
    fijarRacha(U, 5, hoyMadrid());
    const yaCuenta = texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "racha ya cuenta"));
    expect(yaCuenta).toContain("5 días · hoy ya cuenta · próxima oportunidad <t:");
    expect(yaCuenta).not.toContain("hoy aún no cuenta");
});

test("todo disponible y todo en espera", () => {
    persona(U);
    const fake = interaccion("irrelevante");
    const todoDisponible = texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "todo disponible"));
    for (const parte of [
        "### 💼 /trabajar\n-# disponible",
        "### 📋 Encargos de la semana\n-# disponible",
        "### 🧩 Misiones del pase\n-# disponible",
    ])
        expect(todoDisponible).toContain(parte);
    expect(todoDisponible).toContain("### 🔥 Racha\n-# sin racha activa · disponible hoy al ganar XP (hoy aún no cuenta)");

    fijarCooldownTrabajo(U, 600);
    const eEnc = encargosSistema.deLaSemana(G, U, AHORA);
    db.prepare(
        "UPDATE encargos SET progreso = meta, completado_en = ?, reclamado_en = ? WHERE guildId = ? AND userId = ? AND semana = ?",
    ).run(AHORA, AHORA, G, U, eEnc.semana);
    fijarPase(U, 280, { completadas: 3 });
    db.prepare(
        "INSERT OR REPLACE INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, ?, 1, ?), (?, ?, ?, 2, ?)",
    ).run(G, estadoPaseTemporada(), U, AHORA, G, estadoPaseTemporada(), U, AHORA);
    fijarRacha(U, 3, hoyMadrid());
    const enEspera = texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "todo en espera"));
    expect(enEspera).toContain("### 💼 /trabajar");
    expect(enEspera).toContain("no disponible · vuelve <t:");
    expect(enEspera).toContain("### 📋 Encargos de la semana");
    expect(enEspera).toContain("todos hechos (3/3) · nuevos <t:");
    expect(enEspera).toContain("### 🧩 Misiones del pase");
    expect(enEspera).toContain("hechas hoy (3/3)");
    expect(enEspera).toContain("nuevas <t:");
    expect(enEspera).toContain("### 🔥 Racha");
    expect(enEspera).toContain("3 días · hoy ya cuenta · próxima oportunidad <t:");
    expect(enEspera).not.toContain("\n-# disponible");
    expect(enEspera).not.toContain("disponible hoy");
});

const estadoPaseTemporada = () => paseSistema.temporadaDe(AHORA).numero;

test("abrirla no cobra, no consume, no crea filas ni avanza nada, y se puede abrir dos veces seguidas", async () => {
    jest.useFakeTimers({ now: new Date(AHORA) });
    persona(U);
    fijarCooldownTrabajo(U, 900);
    const antesSaldo = dinero.cuenta(U);
    const antesHistorial = db.prepare("SELECT COUNT(*) AS n FROM historial WHERE userId = ?").get(U).n;
    const tablas = ["action_limits", "encargos", "pase_progreso", "pase_misiones", "pase_recompensas", "xp_users", "usuarios"];
    const foto = () =>
        Object.fromEntries(
            tablas.map((tabla) => [
                tabla,
                tabla === "action_limits" || tabla === "encargos" || tabla.startsWith("pase_") || tabla === "xp_users"
                    ? db.prepare(`SELECT * FROM ${tabla} WHERE guildId = ? ORDER BY 1, 2, 3`).all(G)
                    : tabla === "usuarios"
                      ? db.prepare("SELECT * FROM usuarios WHERE id = ?").all(U)
                      : [],
            ]),
        );
    const antes = foto();

    const i = interaccion("perfil", {
        message: undefined,
        options: {
            getUser: () => null,
            getString: (n) => (n === "seccion" ? "pendiente" : null),
            getBoolean: () => false,
        },
    });
    delete i.deferReply;
    delete i.editReply;
    delete i.update;
    delete i.deferUpdate;
    await perfilCmd.run(null, i);
    comprobar(i.reply.mock.calls[0][0], "pendiente primera apertura");

    const menu = interaccion(`perfil_mas_${U}_${U}`, { values: ["pendiente"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, menu);
    const menu2 = interaccion(`perfil_mas_${U}_${U}`, { values: ["pendiente"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, menu2);
    comprobar(menu2.editReply.mock.calls.at(-1)[0], "pendiente segunda apertura");

    expect(foto()).toEqual(antes);
    expect(dinero.cuenta(U)).toEqual(antesSaldo);
    expect(db.prepare("SELECT COUNT(*) AS n FROM historial WHERE userId = ?").get(U).n).toBe(antesHistorial);
    expect(db.prepare("SELECT COUNT(*) AS n FROM encargos WHERE guildId = ? AND userId = ?").get(G, U).n).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM pase_misiones WHERE guildId = ? AND userId = ?").get(G, U).n).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM pase_progreso WHERE guildId = ? AND userId = ?").get(G, U).n).toBe(0);
});

test("usuario sin datos, datos a medias y datos de antes del cambio", () => {
    const fake = interaccion("irrelevante");
    const sinDatos = comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "sin datos");
    // (el usuario no tiene fila en xp_users ni encargos; la pantalla sale igual)
    expect(texto(sinDatos)).toContain("### 💼 /trabajar\n-# disponible");
    expect(texto(sinDatos)).toContain("disponible · 0/3 hechos");
    expect(texto(sinDatos)).toContain("disponible · 0/3 hechas");
    expect(texto(sinDatos)).toContain("sin racha activa");
    expect(db.prepare("SELECT COUNT(*) AS n FROM encargos WHERE guildId = ? AND userId = ?").get(G, U).n).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM xp_users WHERE guildId = ? AND userId = ?").get(G, U).n).toBe(0);

    // Datos viejos: encargos de la semana anterior, misiones de otro día, racha rota y una temporada pasada.
    const semanaPasada = encargosSistema.semanaDe(AHORA - 7 * DIA);
    const viejo = encargosSistema.elegir(U, semanaPasada)[0];
    db.prepare(
        `INSERT INTO encargos (guildId, userId, semana, slot, encargo, categoria, dificultad, meta, recompensa, progreso, completado_en, reclamado_en)
         VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
        G,
        U,
        semanaPasada,
        viejo.encargo,
        viejo.categoria,
        viejo.dificultad,
        viejo.meta,
        viejo.recompensa,
        viejo.meta,
        AHORA - 8 * DIA,
        AHORA - 8 * DIA,
    );
    const tempVieja = estadoPaseTemporada() - 1;
    db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, 999)").run(G, tempVieja, U);
    db.prepare(
        "INSERT INTO pase_misiones (guildId, temporada, userId, dia, mision, progreso, completada) VALUES (?, ?, ?, ?, 'mensajes', 25, 1)",
    ).run(G, estadoPaseTemporada(), U, "2026-10-20");
    fijarRacha(U, 9, rachas.madridDateStr(new Date(AHORA - 5 * DIA)));

    const antes = db.prepare("SELECT * FROM encargos WHERE guildId = ? ORDER BY semana, slot").all(G);
    const aMedias = comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "datos viejos");
    expect(texto(aMedias)).toContain("### 📋 Encargos de la semana");
    expect(texto(aMedias)).toContain("disponible · 0/3 hechos");
    expect(texto(aMedias)).toContain("### 🧩 Misiones del pase");
    expect(texto(aMedias)).toContain("disponible · 0/3 hechas");
    expect(texto(aMedias)).toContain("### 🔥 Racha\n-# sin racha activa");
    expect(texto(aMedias)).not.toContain("9 días");
    expect(db.prepare("SELECT * FROM encargos WHERE guildId = ? ORDER BY semana, slot").all(G)).toEqual(antes);
    expect(
        db.prepare("SELECT COUNT(*) AS n FROM encargos WHERE guildId = ? AND semana = ?").get(G, encargosSistema.semanaDe(AHORA)).n,
    ).toBe(0);
});

test("lo desactivado en el servidor y lo que no tiene permiso no sale", () => {
    persona(U);
    const fake = interaccion("irrelevante");
    guildSettings.setSetting(G, "pase.activo", false);
    const sinPase = texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "pase apagado"));
    expect(sinPase).not.toContain("Misiones del pase");
    expect(sinPase).toContain("/trabajar");
    expect(sinPase).toContain("Encargos de la semana");

    guildSettings.setSetting(G, "pase.activo", true);
    guildSettings.setCommandAcl(G, "pase", { enabled: false });
    expect(texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "pase ACL"))).not.toContain("Misiones del pase");

    guildSettings.setCommandAcl(G, "pase", { enabled: true, allowedRoles: ["rol-ok"] });
    for (const member of [
        { id: U, roles: { cache: new Map() } },
        interaccion("x", { member: { id: U, roles: { cache: new Map([["rol-ok", {}]]) } } }).member,
    ]) {
        const p = comprobar(buildPendiente(G, U, { interaccion: interaccion("x", { member }), ahora: AHORA }), "pase por rol");
        expect(texto(p).includes("Misiones del pase")).toBe(member.roles.cache.size > 0);
    }
    guildSettings.setCommandAcl(G, "pase", { enabled: true, allowedChannels: [], allowedRoles: [] });

    guildSettings.setCommandAcl(G, "trabajar", { enabled: false });
    expect(texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "trabajar ACL"))).not.toContain("/trabajar");
    guildSettings.setCommandAcl(G, "trabajar", { enabled: true, allowedChannels: ["otro-canal"] });
    expect(texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "trabajar canal"))).not.toContain("/trabajar");
    const enCanal = interaccion("x", { channelId: "otro-canal" });
    expect(texto(comprobar(buildPendiente(G, U, { interaccion: enCanal, ahora: AHORA }), "trabajar permitido"))).toContain("/trabajar");
    guildSettings.setCommandAcl(G, "trabajar", { enabled: true, allowedChannels: [], allowedRoles: [] });

    xp.setConfig(G, "streak_enabled", "0");
    const sinRacha = texto(comprobar(buildPendiente(G, U, { interaccion: fake, ahora: AHORA }), "racha apagada"));
    expect(sinRacha).not.toContain("### 🔥 Racha");
    expect(sinRacha).not.toContain("hoy aún no cuenta");
});
