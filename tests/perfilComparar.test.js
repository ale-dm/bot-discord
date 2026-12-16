// ⚖️ /perfil con y sin compare (#683): dos perfiles lado a lado y cada persona solo enseña lo que no ha ocultado
// (economía y logros de Plex), sea quien sea quien mira. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const privacidad = require("../src/systems/privacidadEconomia");
const perfilPanel = require("../src/paneles/perfil");
const comparar = require("../src/paneles/perfil/comparar");
const perfilCmd = require("../src/commands/progresion/perfil");

let n = 0;
const nuevoGuild = () => `pr-comparar-${++n}`;
const guild = (id) => ({
    id,
    name: "Servidor",
    members: { cache: new Map(), fetch: async () => null },
    iconURL: () => null,
});
const ids = (payload) => payload.components.flatMap((f) => f.toJSON().components.map((c) => c.custom_id));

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

const campo = (embed, userId) => embed.embeds[0].data.fields.find((f) => f.name === `👤 <@${userId}>`).value;
const linea = (texto, nombre) => texto.split("\n").find((l) => l.startsWith(nombre));

test("compara nivel, XP, logros y horas de las dos personas", async () => {
    const g = nuevoGuild();
    persona(g, "ana", { xp: 450, nivel: 3, voz: 7200, efectivo: 12000, banco: 30000 });
    persona(g, "luis", { xp: 900, nivel: 5, voz: 3600, efectivo: 50, banco: 700 });
    db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'ana', '2026-12-10', 1800)").run(g);

    const payload = await comparar.buildComparar(guild(g), "mirando", "ana", "luis");
    const a = campo(payload, "ana");
    const b = campo(payload, "luis");
    expect(a).toContain("**Nivel 3**");
    expect(a).toContain("**450 XP**");
    expect(a).toContain("**2,0 h** en voz");
    expect(a).toContain("**1/");
    expect(b).toContain("**Nivel 5**");
    expect(b).toContain("**900 XP**");
    expect(b).toContain("**1,0 h** en voz");
    expect(a).toMatch(/💰 Economía: 💵 12\.000 · 🏦 30\.000/);
    expect(ids(payload)).toEqual(["perfil_comparar_mirando_ana"]);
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
    const perfil = await perfilPanel.buildPerfil(guild(g), "ana", "ana");
    expect(ids(perfil)).toContain("perfil_comparar_ana_ana");

    const reply = jest.fn(async () => {});
    const boton = { customId: "perfil_comparar_ana_ana", user: { id: "ana" }, guildId: g, guild: guild(g), reply, update: jest.fn() };
    await perfilCmd.handleButton(null, boton);
    const menu = reply.mock.calls[0][0];
    expect(menu.components[0].toJSON().components[0]).toMatchObject({
        custom_id: "perfil_compararsel_ana_ana",
        type: 5,
    });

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
    expect(update.mock.calls[0][0].embeds[0].data.fields.map((f) => f.name)).toEqual(["👤 <@ana>", "👤 <@luis>"]);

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
    expect(ok.reply.mock.calls[0][0].embeds[0].data.fields.map((f) => f.name)).toEqual(["👤 <@ana>", "👤 <@luis>"]);

    const mismo = interaccion({ id: "ana" });
    await perfilCmd.run(null, mismo);
    expect(mismo.reply.mock.calls[0][0].content).toMatch(/otra persona distinta/);
});
