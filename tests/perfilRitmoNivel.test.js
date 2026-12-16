// /perfil → 👤 Perfil: estimación de días para subir de nivel según la XP de los últimos 7 días (#687).
// Sin actividad reciente no da fecha. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const xp = require("../src/systems/xpSystem");
const perfilPanel = require("../src/paneles/perfil");

let n = 0;
const nuevoGuild = () => `pr-ritmo-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const campoRitmo = (embed) => embed.embeds[0].data.fields.find((f) => f.name === "⏳ A tu ritmo").value;

beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
});
afterEach(() => {
    jest.useRealTimers();
});

test("estima los días según la XP de los últimos 7 días y deja, al menos, un día si falta poco", async () => {
    const g = nuevoGuild();
    const need = xp.xpForNextLevel(0, g);
    const actual = Math.max(0, need - 350);
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel) VALUES (?, 'u', ?, ?, 0)").run(g, actual, actual);
    const dia = db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, 'u', ?, ?)");
    for (let i = 10; i <= 16; i++) dia.run(g, `2026-12-${i}`, 100); // 700 XP en 7 días = 100/día
    dia.run(g, "2026-12-09", 9999); // fuera de la ventana

    expect(xp.estimacionNivel(g, "u").dias).toBe(4);
    const embed = await perfilPanel.buildPerfil(guild(g), "u", "u");
    expect(campoRitmo(embed)).toBe("≈ 4 días (100 XP/día)");

    // «A tu ritmo» solo se enseña en el perfil propio, no cuando lo mira otra persona.
    const ajeno = await perfilPanel.buildPerfil(guild(g), "otro", "u");
    expect(ajeno.embeds[0].data.fields.some((f) => f.name === "⏳ A tu ritmo")).toBe(false);

    db.prepare("UPDATE xp_users SET xp = ? WHERE guildId = ? AND userId = 'u'").run(need - 10, g);
    expect(campoRitmo(await perfilPanel.buildPerfil(guild(g), "u", "u"))).toMatch(/^≈ 1 día /);
});

test("sin XP reciente no da fecha", async () => {
    const g = nuevoGuild();
    db.prepare("INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel) VALUES (?, 'u', 0, 0, 0)").run(g);
    db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, 'u', '2026-12-01', 500)").run(g);
    expect(xp.estimacionNivel(g, "u")).toBeNull();
    expect(campoRitmo(await perfilPanel.buildPerfil(guild(g), "u", "u"))).toBe("Sin actividad reciente de XP");
});
