// ⚖️ /perfil con y sin compare (#683): dos perfiles lado a lado y cada persona solo enseña lo que no ha ocultado
// (economía y logros de Plex), sea quien sea quien mira. BD en memoria, sin Discord ni red.
const { escapeMarkdown } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const privacidad = require("../src/systems/privacidadEconomia");
const perfilPanel = require("../src/paneles/perfil");
const comparar = require("../src/paneles/perfil/comparar");
const perfilCmd = require("../src/commands/progresion/perfil");
const { metaDe } = require("../src/paneles/perfil/imagenBase");
const { texto: textoV2, ids: idsV2, selects: selectsV2 } = require("./helpers/v2");

// Reloj fijado al 16/12/2026 para que los tests no dependan del día en que se ejecutan; los timers siguen siendo reales.
const RELOJ = Date.UTC(2026, 11, 16, 12, 0);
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

beforeEach(() => {
    fijarReloj();
});

afterEach(() => {
    jest.useRealTimers();
});

let n = 0;
const nuevoGuild = () => `pr-comparar-${++n}`;
const guild = (id, members = {}) => ({
    id,
    name: "Servidor",
    members: {
        cache: new Map(Object.entries(members)),
        fetch: async (userId) => members[userId] || null,
    },
    iconURL: () => null,
});
const ids = (payload) => idsV2(payload);
const personas = (payload) => {
    const mapa = {};
    const t = textoV2(payload);
    for (const parte of t.split(/^### 👤 /m).slice(1)) {
        const [nombre, ...resto] = parte.split("\n");
        const lineas = [];
        for (const linea of resto) {
            if (linea.startsWith("-# Cada columna") || linea === "## ⚖️ Perfiles lado a lado") break;
            lineas.push(linea.replace(/^-# /, ""));
        }
        mapa[nombre] = lineas.join("\n").trim();
    }
    return mapa;
};

function persona(g, userId, { xp = 0, nivel = 1, voz = 0, efectivo = 0, banco = 0 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, banco, userId);
    db.prepare(
        "INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel, voz_segundos = excluded.voz_segundos",
    ).run(g, userId, xp, xp, nivel, voz);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?) ON CONFLICT(guildId, userId, achievementId) DO UPDATE SET completedAt = excluded.completedAt",
    ).run(g, userId, Date.now());
    xpSystemEnsure(g);
}

// ensureGuildDefaults se llama en getProfile; aquí solo hace falta que las pruebas no se pisen entre sí.
function xpSystemEnsure(g) {
    xp.ensureGuildDefaults(g);
}

const campo = (payload, userId) => personas(payload)[userId];
const linea = (texto, nombre) =>
    texto
        .split("\n")
        .map((l) => l.replace(/^-# /, ""))
        .find((l) => l.startsWith(nombre));

test("compara nivel, XP, logros y horas de las dos personas", async () => {
    const g = nuevoGuild();
    persona(g, "ana", { xp: 450, nivel: 3, voz: 7200, efectivo: 12000, banco: 30000 });
    persona(g, "luis", { xp: 900, nivel: 5, voz: 3600, efectivo: 50, banco: 700 });
    db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'ana', '2026-12-10', 1800)").run(g);

    const payload = await comparar.buildComparar(guild(g), "mirando", "ana", "luis");
    const a = campo(payload, "ana");
    const b = campo(payload, "luis");
    expect(a).toContain("BRONCE · #2");
    expect(a).toContain("**450 XP** · 450 / ");
    expect(a).toContain("h este mes (desde el 10/12)");
    expect(a).toMatch(/💰 Economía: 💵 12\.000 · 🏦 30\.000/);
    expect(a).toContain("🍿 Plex: Sin cuenta vinculada");
    expect(b).toContain("**900 XP**");
    expect(a).not.toContain("Nivel 3");
    expect(a).not.toContain("XP del mes");
    expect(a).not.toContain("logros");
    expect(a).not.toContain("Racha");
    const completa = campo(await metaDe(payload).sinImagen(), "ana");
    expect(completa).toContain("**Nivel 3**");
    expect(completa).toContain("**2,0 h** en voz");
    expect(completa).toContain("logros");
    expect(ids(payload)).toEqual(["perfil_comparar_mirando_ana", "perfil_clogros_mirando_ana_luis_a_0"]);
});

test("cada columna oculta la economía y los logros de Plex ajenos, también al comparar entre dos personas ocultas", async () => {
    const g = nuevoGuild();
    persona(g, "ana", { efectivo: 11111, banco: 22222 });
    persona(g, "luis", { efectivo: 33333, banco: 44444 });
    persona(g, "mirando", { efectivo: 55555, banco: 66666 });
    privacidad.fijar("ana", true);

    // Luis tiene Plex vinculado y lo enseña; Ana también pero oculta sus logros de Plex a los demás.
    plexLinks.setLink(g, "ana", "t-ana", "ana");
    plexLinks.setLink(g, "luis", "t-luis", "luis");
    plexTrofeos.setOculto(g, "ana", true);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'ana', 'plex_horas_10', 10, ?)",
    ).run(g, Date.now());

    const desdeTercero = await comparar.buildComparar(guild(g), "mirando", "ana", "luis");
    const a = campo(desdeTercero, "ana");
    const b = campo(desdeTercero, "luis");
    expect(linea(a, "💰 Economía:")).toContain("🙈 Oculto");
    expect(a).not.toContain("11.111");
    expect(a).not.toContain("22.222");
    expect(linea(a, "🍿 Plex:")).toContain("🙈 Oculto");
    expect(linea(a, "🍿 Plex:")).not.toContain("logros");
    expect(linea(b, "💰 Economía:")).toContain("33.333");
    expect(linea(b, "💰 Economía:")).toContain("44.444");
    expect(linea(b, "🍿 Plex:")).toContain("0,0 h");
    expect(linea(b, "🍿 Plex:")).toContain("logros");

    // La propia Ana, mirando desde su cuenta, sí ve su economía y sus logros de Plex.
    const desdeAna = await comparar.buildComparar(guild(g), "ana", "ana", "luis");
    const aPropia = campo(desdeAna, "ana");
    expect(linea(aPropia, "💰 Economía:")).toContain("11.111");
    expect(linea(aPropia, "🍿 Plex:")).toContain("1/");
    expect(linea(aPropia, "🍿 Plex:")).not.toContain("Oculto");

    // Si Luis oculta su economía, Ana la sigue viendo oculta para él; la de Luis sí sale en su propia columna si es él quien mira.
    privacidad.fijar("luis", true);
    const desdeLuis = await comparar.buildComparar(guild(g), "luis", "ana", "luis");
    expect(linea(campo(desdeLuis, "ana"), "💰 Economía:")).toContain("🙈 Oculto");
    expect(linea(campo(desdeLuis, "luis"), "💰 Economía:")).toContain("33.333");
});

test("los nombres de campo usan el nombre visible del miembro escapado, no un <@id> en crudo", async () => {
    const g = nuevoGuild();
    persona(g, "ana", { efectivo: 10 });
    persona(g, "luis", { efectivo: 20 });
    const members = {
        ana: { displayName: "*Ana* [pro]", user: { id: "ana", username: "ana_user", globalName: "Ana Global" } },
        luis: { displayName: "Luis_Dev", user: { id: "luis", username: "luis_user" } },
    };
    const servidor = {
        ...guild(g),
        members: {
            cache: new Map([["ana", members.ana]]),
            fetch: jest.fn(async (userId) => members[userId] || null),
        },
    };
    const payload = await comparar.buildComparar(servidor, "mirando", "ana", "luis");
    const nombres = Object.keys(personas(payload));
    expect(nombres).toEqual([escapeMarkdown("*Ana* [pro]"), escapeMarkdown("Luis_Dev")]);
    expect(nombres.join(" ")).not.toContain("<@");
    expect(nombres.join(" ")).not.toContain("ana_user");
    expect(servidor.members.fetch).toHaveBeenCalledWith("luis");
});

test("las horas de voz del mes dicen «desde el DD/MM» si el registro del mes es parcial", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
    try {
        const g = nuevoGuild();
        persona(g, "ana", { voz: 7200 });
        persona(g, "luis", { voz: 3600 });
        db.prepare(
            "INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'ana', '2026-12-02', 3600), (?, 'luis', '2026-12-10', 1800)",
        ).run(g, g);
        const parcial = campo(await comparar.buildComparar(guild(g), "mirando", "ana", "luis"), "ana");
        expect(linea(parcial, "🎙️")).toContain("h este mes (desde el 02/12)");

        const g2 = nuevoGuild();
        persona(g2, "ana", { voz: 7200 });
        db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'ana', '2026-12-01', 3600)").run(g2);
        const completo = campo(await comparar.buildComparar(guild(g2), "mirando", "ana", "otra"), "ana");
        expect(linea(completo, "🎙️")).toContain("h este mes");
        expect(linea(completo, "🎙️")).not.toContain("desde el");

        const g3 = nuevoGuild();
        persona(g3, "ana", { voz: 7200 });
        db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'ana', '2026-11-20', 3600)").run(g3);
        const anterior = campo(await comparar.buildComparar(guild(g3), "mirando", "ana", "otra"), "ana");
        expect(linea(anterior, "🎙️")).not.toContain("desde el");

        persona(g, "sinvoz", { voz: 0 });
        const sinVoz = campo(await comparar.buildComparar(guild(g), "mirando", "sinvoz", "ana"), "sinvoz");
        expect(linea(sinVoz, "🎙️")).toContain("0,0 h este mes (desde el 02/12)");
    } finally {
        jest.useRealTimers();
    }
});

test("sin voz registrada en el servidor la comparación no dice «desde el»", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
    try {
        const g = nuevoGuild();
        persona(g, "ana", { voz: 0 });
        persona(g, "luis", { voz: 7200 });
        const payload = await comparar.buildComparar(guild(g), "mirando", "ana", "luis");
        expect(JSON.stringify(payload)).not.toContain("desde el");
    } finally {
        jest.useRealTimers();
    }
});

test("quien no tiene Plex vinculado lo dice y no se inventan logros de Plex", async () => {
    const g = nuevoGuild();
    persona(g, "sinplex", { efectivo: 10 });
    persona(g, "otra", { efectivo: 20 });
    const texto = campo(await comparar.buildComparar(guild(g), "mirando", "sinplex", "otra"), "sinplex");
    expect(linea(texto, "🍿 Plex:")).toBe("🍿 Plex: Sin cuenta vinculada");
});

test("los botones de perfil abren el comparador y solo lo usa quien abrió el panel", async () => {
    const g = nuevoGuild();
    persona(g, "ana", { efectivo: 10 });
    persona(g, "luis", { efectivo: 20 });
    const perfil = await perfilPanel.buildPerfil(guild(g), "ana", "ana", null, { tarjeta: true, seccion: "progreso" });
    expect(ids(perfil)).toContain("perfil_comparar_ana_ana_sec_progreso");

    const reply = jest.fn(async () => {});
    const boton = { customId: "perfil_comparar_ana_ana", user: { id: "ana" }, guildId: g, guild: guild(g), reply, update: jest.fn() };
    await perfilCmd.handleButton(null, boton);
    const menu = reply.mock.calls[0][0];
    expect(selectsV2(menu)[0]).toMatchObject({ custom_id: "perfil_compararsel_ana_ana", type: 5 });

    const update = jest.fn(async () => {});
    await perfilCmd.handleUserSelect(null, {
        customId: "perfil_compararsel_ana_ana",
        user: { id: "ana" },
        guild: guild(g),
        guildId: g,
        values: ["luis"],
        update,
        reply: jest.fn(),
    });
    expect(Object.keys(personas(update.mock.calls[0][0]))).toEqual(["ana", "luis"]);

    const replyAjeno = jest.fn(async () => {});
    await perfilCmd.handleUserSelect(null, {
        customId: "perfil_compararsel_ana_ana",
        user: { id: "luis" },
        guild: guild(g),
        guildId: g,
        values: ["ana"],
        update: jest.fn(),
        reply: replyAjeno,
    });
    expect(replyAjeno.mock.calls[0][0].content).toMatch(/^⛔/);
});

test("/perfil con @otra persona responde la comparación y rechaza compararse consigo mismo", async () => {
    const g = nuevoGuild();
    persona(g, "ana", { efectivo: 10 });
    persona(g, "luis", { efectivo: 20 });
    const interaccion = (con) => ({
        guild: { ...guild(g), id: g },
        guildId: g,
        user: { id: "ana", username: "ana", tag: "ana" },
        options: {
            getUser: (nombre) => (nombre === "con" ? con : null),
            getString: () => null,
        },
        reply: jest.fn(async () => {}),
    });
    const ok = interaccion({ id: "luis" });
    await perfilCmd.run(null, ok);
    expect(Object.keys(personas(ok.reply.mock.calls[0][0]))).toEqual(["ana", "luis"]);

    const mismo = interaccion({ id: "ana" });
    await perfilCmd.run(null, mismo);
    expect(mismo.reply.mock.calls[0][0].content).toMatch(/otra persona distinta/);
});
