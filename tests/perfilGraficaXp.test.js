// 📈 Gráfica de XP de 30 días en /perfil (#685): barras de texto desde xp_diaria y aviso de pocos días con la fecha
// desde la que hay datos. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const xp = require("../src/systems/xpSystem");
const perfilPanel = require("../src/paneles/perfil");
const { barras, evolucionXp } = require("../src/systems/xp/evolucion");
const { campo: campoV2 } = require("./helpers/v2");

let n = 0;
const nuevoGuild = () => `pr-xp30-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const campo = (payload) => campoV2(payload, "📈 XP · últimos 30 días");
const dia = (g, u, fecha, valor) =>
    db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, ?, ?, ?)").run(g, u, fecha, valor);

beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
});
afterEach(() => {
    jest.useRealTimers();
});

test("con datos desde el 02/12 avisa de los pocos días y de desde cuándo", async () => {
    const g = nuevoGuild();
    for (let d = 2; d <= 16; d++) dia(g, "u", `2026-12-${String(d).padStart(2, "0")}`, d * 10);
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total) VALUES (?, 'u', 0, 0)").run(g);

    const e = xp.evolucionXp(g, "u");
    expect(e).toMatchObject({
        parcial: true,
        desde: "2026-12-02",
        diasConDatos: 15,
        totalDias: 30,
        total: 1350,
        media: 90,
    });
    expect(e.barras).toHaveLength(30);
    expect(e.barras.slice(-15)).not.toBe("▁".repeat(15));
    expect(e.inicio).toBe("2026-11-17");
    expect(e.fin).toBe("2026-12-16");

    const texto = campo(await perfilPanel.buildPerfil(guild(g), "u", "u"));
    expect(texto).toContain(`\`${e.barras}\``);
    expect(texto).toContain("Total **1350** XP");
    expect(texto).toContain("desde el 02/12 (15 de 30 días)");
});

test("se ve igual mirando el perfil de otra persona y repetir la pantalla no lo cambia", async () => {
    const g = nuevoGuild();
    for (let d = 2; d <= 16; d++) dia(g, "u", `2026-12-${String(d).padStart(2, "0")}`, 100);
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total) VALUES (?, 'u', 0, 0)").run(g);
    const ajena1 = campo(await perfilPanel.buildPerfil(guild(g), "otra", "u"));
    const ajena2 = campo(await perfilPanel.buildPerfil(guild(g), "otra", "u"));
    const propia = campo(await perfilPanel.buildPerfil(guild(g), "u", "u"));
    expect(ajena1).toContain("desde el 02/12 (15 de 30 días)");
    expect(ajena1).toBe(ajena2);
    expect(ajena1).toBe(propia);
});

test("con la ventana completa no avisa de pocos días", async () => {
    const g = nuevoGuild();
    dia(g, "otra", "2026-11-10", 1); // el servidor ya tenía historial antes de la ventana
    dia(g, "u", "2026-12-16", 120);
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total) VALUES (?, 'u', 0, 0)").run(g);

    const e = xp.evolucionXp(g, "u");
    expect(e.parcial).toBe(false);
    expect(e.desde).toBeNull();
    expect(e.diasConDatos).toBe(30);
    expect(e.media).toBe(4);
    const texto = campo(await perfilPanel.buildPerfil(guild(g), "u", "u"));
    expect(texto).toContain("Total **120** XP");
    expect(texto).not.toContain("Pocos días");
});

test("sin historial todavía lo dice sin romper el perfil", async () => {
    const g = nuevoGuild();
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total) VALUES (?, 'u', 0, 0)").run(g);
    expect(xp.evolucionXp(g, "u")).toMatchObject({ sinDatos: true, total: 0, parcial: false });
    expect(campo(await perfilPanel.buildPerfil(guild(g), "u", "u"))).toBe("Todavía sin historial de XP diaria.");
});

test("un día con mensajes pero 0 XP no cuenta como inicio del historial de XP", () => {
    const g = nuevoGuild();
    db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, 'otro', '2026-11-20', 0, 5)").run(g);
    dia(g, "u", "2026-12-02", 50);
    expect(evolucionXp(g, "u")).toMatchObject({ parcial: true, desde: "2026-12-02" });
});

test("sin XP de esa persona en la ventana salen barras planas y lo dice", async () => {
    const g = nuevoGuild();
    dia(g, "otro", "2026-12-02", 50);
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total) VALUES (?, 'u', 0, 0)").run(g);
    const texto = campo(await perfilPanel.buildPerfil(guild(g), "u", "u"));
    expect(texto).toContain("Sin XP en estos 30 días.");
    expect(texto).toContain("desde el 02/12");
});

test("las barras escalan del mínimo al máximo", () => {
    expect(barras([0, 0])).toBe("▁▁");
    expect(barras([0, 100])).toBe("▁█");
    expect(barras([10, 20, 30, 40])).toBe("▃▅▆█");
});
