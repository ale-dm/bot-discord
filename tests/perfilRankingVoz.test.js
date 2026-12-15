// /perfil → 🏆 Rankings → 🎙️ Voz (#695): horas totales en canales de voz desde xp_users.voz_segundos, con el
// puesto de quien mira al final si no está en el top. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const rankings = require("../src/paneles/perfil/rankings");
const xp = require("../src/systems/xpSystem");

let n = 0;
const nuevoGuild = () => `pr-voz-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const vista = async (g, viewer) => {
    const payload = await rankings.buildRankings(guild(g), viewer, viewer, "voz");
    return payload.embeds[0].data;
};

test("🎙️ Voz está en el menú de rankings y muestra el top por horas en voz", async () => {
    const g = nuevoGuild();
    expect(Object.keys(rankings.RANKINGS)).toContain("voz");
    const insertar = db.prepare("INSERT INTO xp_users (guildId, userId, voz_segundos) VALUES (?, ?, ?)");
    for (let i = 1; i <= 11; i++) insertar.run(g, `pr-v${String(i).padStart(2, "0")}`, (12 - i) * 3600);
    insertar.run(g, "pr-v12", 0);

    const data = await vista(g, "pr-v01");
    expect(data.title).toBe("🎙️ Horas en voz");
    expect(data.description).toContain("🥇 <@pr-v01> — **11 h**");
    expect(data.description).toContain("**10.** <@pr-v10> — **2 h**");
    expect(data.description).not.toContain("pr-v12");
    expect(data.description).not.toContain("Tu puesto");
    expect(xp.getTopVoz(g, 10).map((v) => v.userId)).toEqual(Array.from({ length: 10 }, (_, i) => `pr-v${String(i + 1).padStart(2, "0")}`));
});

test("si participas pero no estás en el top, tu puesto sale al final; sin horas no sale", async () => {
    const g = nuevoGuild();
    const insertar = db.prepare("INSERT INTO xp_users (guildId, userId, voz_segundos) VALUES (?, ?, ?)");
    for (let i = 1; i <= 11; i++) insertar.run(g, `pr-v${String(i).padStart(2, "0")}`, (12 - i) * 3600);
    insertar.run(g, "pr-v12", 0);

    const fuera = await vista(g, "pr-v11");
    expect(fuera.description).toContain("👤 Tu puesto: **#11** <@pr-v11> — **1 h**");

    const sinHoras = await vista(g, "pr-v12");
    expect(sinHoras.description).not.toContain("Tu puesto");
});
