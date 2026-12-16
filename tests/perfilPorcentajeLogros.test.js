// /perfil → 🏅 Logros: el porcentaje de miembros con actividad que tiene cada logro (#689), calculado sobre
// xp_users más quien tenga logros completados. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const { miembrosActivos, porcentajesLogros } = require("../src/systems/logros/porcentajes");
const perfilPanel = require("../src/paneles/perfil");

let n = 0;
const nuevoGuild = () => `pr-porcentaje-${++n}`;

test("el porcentaje usa como base los miembros con actividad y enseña la rareza de cada logro", () => {
    const g = nuevoGuild();
    const activos = db.prepare("INSERT INTO xp_users (guildId, userId, xp_total) VALUES (?, ?, 10)");
    for (let i = 1; i <= 10; i++) activos.run(g, `activo-${i}`);
    const completar = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
    );
    // «Hola Mundo» lo tiene 1 de 10 (10 %); «Charlatán» lo tienen 5 de 10 (50 %); «Veterano» no lo tiene nadie.
    completar.run(g, "activo-1", "primer_mensaje", Date.now());
    for (let i = 1; i <= 5; i++) completar.run(g, `activo-${i}`, "charlatan_100", Date.now());
    // Alguien que solo tiene un logro completado también cuenta como miembro con actividad.
    completar.run(g, "solo-logro", "primer_mensaje", Date.now());

    const porcentajes = porcentajesLogros(g);
    expect(miembrosActivos(g)).toBe(11);
    expect(porcentajes.get("primer_mensaje")).toBe(18);
    expect(porcentajes.get("charlatan_100")).toBe(45);
    expect(porcentajes.get("veterano_1000")).toBeUndefined();

    const desc = perfilPanel.buildLogros(g, "activo-1", "activo-1").embeds[0].data.description;
    expect(desc).toContain("Hola Mundo");
    expect(desc).toContain("🏆 lo tiene el 18 % del servidor");
    expect(desc).toContain("🏆 lo tiene el 45 % del servidor");
    expect(desc).toContain("🏆 nadie lo tiene todavía");
});

test("sin miembros con actividad no revienta y los porcentajes salen vacíos", () => {
    const g = nuevoGuild();
    expect(miembrosActivos(g)).toBe(0);
    expect(porcentajesLogros(g).size).toBe(0);
    const desc = perfilPanel.buildLogros(g, "nadie", "nadie").embeds[0].data.description;
    expect(desc).toContain("nadie lo tiene todavía");
});
