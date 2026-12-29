// /perfil → 🏆 Rankings: tu posición fija al final cuando participas y no sales en la página visible (#693).
// BD en memoria, sin Discord ni red; los rankings globales de economía se limpian antes de cada test.
const db = require("../src/core/db");
const rankings = require("../src/paneles/perfil/rankings");
const achievements = require("../src/systems/achievementsSystem");
const patrimonioNeto = require("../src/systems/patrimonioNeto");
const plexRankings = require("../src/systems/plexRankings");
const plexTrofeos = require("../src/systems/plexTrofeos");
const guildSettings = require("../src/systems/guildSettings");
const ayudaPlex = require("./ayudaPlex");
const { texto: textoV2 } = require("./helpers/v2");

const bloqueDe = (payload, titulo) => {
    const texto = textoV2(payload);
    const inicio = texto.indexOf(`### ${titulo}\n`);
    if (inicio < 0) return null;
    const resto = texto.slice(inicio + `### ${titulo}\n`.length);
    const siguiente = resto.search(/^### |^## /m);
    return siguiente < 0 ? resto : resto.slice(0, siguiente);
};

let n = 0;
const nuevoGuild = (prefijo = "pr-puesto") => `${prefijo}-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const vista = async (g, viewer, tipo, page = 0) => {
    const payload = await rankings.buildRankings(guild(g), viewer, viewer, tipo, page);
    return Object.assign(payload, { description: textoV2(payload) });
};

beforeEach(() => {
    db.pragma("foreign_keys = OFF");
    for (const tabla of [
        "casino",
        "usuarios",
        "cripto_carteras",
        "apuestas_usuario",
        "apuestas_partidos",
        "apuestas_resumen",
        "negocios_usuario",
        "banco",
    ]) {
        db.prepare(`DELETE FROM ${tabla}`).run();
    }
    db.pragma("foreign_keys = ON");
    patrimonioNeto.olvidar();
});

describe("tu puesto en los rankings de /perfil (#693)", () => {
    test("nivel: sale al final si estás en otra página y no se repite si ya sales", async () => {
        const g = nuevoGuild();
        for (let i = 1; i <= 12; i++)
            db.prepare("INSERT INTO xp_users (guildId, userId, xp_total) VALUES (?, ?, ?)").run(g, `pr-n${i}`, 1000 - i * 10);

        const primera = await vista(g, "pr-n12", "nivel", 0);
        expect(primera.description).toContain("👤 Tu puesto: **#12** · LVL 0 — 880 XP");

        const segunda = await vista(g, "pr-n12", "nivel", 1);
        expect(segunda.description).not.toContain("Tu puesto");

        const sinDatos = await vista(g, "pr-sin-nivel", "nivel");
        expect(sinDatos.description).not.toContain("Tu puesto");
    });

    test("riqueza: enseña tu puesto con efectivo y banco si no estás en el top", async () => {
        const g = nuevoGuild();
        for (let i = 1; i <= 11; i++)
            db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, ?, 0)").run(`pr-r${i}`, 1000 - i * 10);

        const fuera = await vista(g, "pr-r11", "riqueza");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** <@pr-r11> — **890** 🪙 (💵 0 · 🏦 890)");

        const dentro = await vista(g, "pr-r1", "riqueza");
        expect(dentro.description).not.toContain("Tu puesto");
        expect((await vista(g, "pr-sin-rico", "riqueza")).description).not.toContain("Tu puesto");
    });

    test("casino: tu puesto con ganancia y acierto si llegas al mínimo de partidas", async () => {
        const g = nuevoGuild();
        const insertar = db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado) VALUES (?, 'ruleta', '2026-10-01T10:00:00.000Z', 10, ?)",
        );
        for (let i = 1; i <= 11; i++) {
            const userId = `pr-c${i}`;
            db.prepare("INSERT INTO usuarios (id, nombre) VALUES (?, ?)").run(userId, `Jugador ${i}`);
            const resultado = i <= 10 ? 20 - i : -1;
            for (let j = 0; j < 5; j++) insertar.run(userId, resultado);
        }

        const fuera = await vista(g, "pr-c11", "casino");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** — -5 · WR 0.0%");

        const dentro = await vista(g, "pr-c1", "casino");
        expect(dentro.description).not.toContain("Tu puesto");

        db.prepare("INSERT INTO usuarios (id, nombre) VALUES ('pr-corto', 'Corto')").run();
        for (let j = 0; j < 4; j++) insertar.run("pr-corto", 100);
        expect((await vista(g, "pr-corto", "casino")).description).not.toContain("Tu puesto");
    });

    test("logros: tu puesto al final si no estás en el top de completados", async () => {
        const g = nuevoGuild();
        const logroId = achievements.CATALOG[0].id;
        const insertar = db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
        );
        for (let i = 1; i <= 11; i++) insertar.run(g, `pr-l${String(i).padStart(2, "0")}`, logroId, Date.now());

        const fuera = await vista(g, "pr-l11", "logros");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** <@pr-l11> — **1** completados (0 reclamados)");

        const dentro = await vista(g, "pr-l01", "logros");
        expect(dentro.description).not.toContain("Tu puesto");
        expect((await vista(g, "pr-sin-logros", "logros")).description).not.toContain("Tu puesto");
    });

    test("TTCL: tu puesto al final si tienes saldo pero no estás en el top", async () => {
        const g = nuevoGuild();
        for (let i = 1; i <= 11; i++)
            db.prepare("INSERT INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(`pr-t${i}`, 100 - i * 5);

        const fuera = await vista(g, "pr-t11", "ttcl");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** <@pr-t11> — **45.00** TTCL");

        expect((await vista(g, "pr-t1", "ttcl")).description).not.toContain("Tu puesto");
        expect((await vista(g, "pr-sin-ttcl", "ttcl")).description).not.toContain("Tu puesto");
    });

    test("memoria: apuestas te enseña al final con beneficio y acierto si cumples el mínimo", async () => {
        const g = nuevoGuild();
        const insertar = db.prepare(
            "INSERT INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES (?, ?, 5, ?, ?)",
        );
        for (let i = 1; i <= 10; i++) insertar.run(`pr-a${i}`, 1000 - i * 10, 4, 1);
        insertar.run("pr-a11", -100, 1, 4);

        const fuera = await vista(g, "pr-a11", "apuestas");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** <@pr-a11> — **-100** 🪙 · 20 % de acierto");

        expect((await vista(g, "pr-a1", "apuestas")).description).not.toContain("Tu puesto");
        expect((await vista(g, "pr-sin-apuestas", "apuestas")).description).not.toContain("Tu puesto");
    });

    test("esta semana: tu puesto con la XP ganada desde el último corte", async () => {
        const g = nuevoGuild();
        const insertar = db.prepare("INSERT INTO xp_users (guildId, userId, xp_total) VALUES (?, ?, ?)");
        for (let i = 1; i <= 11; i++) insertar.run(g, `pr-w${String(i).padStart(2, "0")}`, 1000 - i * 10);
        insertar.run(g, "pr-w12", 0);

        const fuera = await vista(g, "pr-w11", "semana");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** — **+890** XP");

        expect((await vista(g, "pr-w01", "semana")).description).not.toContain("Tu puesto");
        // Sin XP esta semana no se participa en el ranking.
        expect((await vista(g, "pr-w12", "semana")).description).not.toContain("Tu puesto");
    });

    test("patrimonio neto: tu puesto con el desglose si tienes algo y no estás en el top", async () => {
        const g = nuevoGuild();
        for (let i = 1; i <= 11; i++)
            db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, ?, 0)").run(`pr-p${i}`, 1000 - i * 10);

        const fuera = await vista(g, "pr-p11", "patrimonio");
        expect(fuera.description).toContain("👤 Tu puesto: **#11** <@pr-p11> — **890** 🪙\n   💵 0 · 🏦 890 · 🏪 0 · 💹 0");
        expect((await vista(g, "pr-p1", "patrimonio")).description).not.toContain("Tu puesto");
        expect((await vista(g, "pr-sin-patrimonio", "patrimonio")).description).not.toContain("Tu puesto");
    });

    test("Plex: tu puesto en las horas al final, y quien oculta sus logros no gana puesto en los de logros", async () => {
        const g = nuevoGuild();
        ayudaPlex.vincular(g, 1, 2, 3, 4, 5, 6);
        for (let u = 1; u <= 5; u++) ayudaPlex.ver(g, u, { segundos: (11 - u) * 3600 });
        ayudaPlex.ver(g, 6, { segundos: 100 });
        const completar = db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'plex_vose_eps_10', 10, ?)",
        );
        for (let u = 1; u <= 6; u++) completar.run(g, `disc-${u}`, Date.now());
        plexTrofeos.setOculto(g, "disc-6", true);

        const horas = await vista(g, "disc-6", "plex");
        expect(bloqueDe(horas, "⏱️ Más horas de siempre")).toContain("👤 Tu puesto: **#6** — **1 min**");
        expect(bloqueDe(horas, "🏆 Más logros de Plex")).not.toContain("Tu puesto");
        expect(bloqueDe(await vista(g, "disc-1", "plex"), "⏱️ Más horas de siempre")).not.toContain("Tu puesto");

        const puestos = plexRankings.puestosDe(g, "disc-6");
        expect(puestos.logros).toBeUndefined();
        expect(puestos.horasSiempre).toEqual({ puesto: 6, n: 100 });
    });

    test("valoraciones: tu puesto en quién más valora, generoso y crítico si no estás en el top", async () => {
        const g = nuevoGuild();
        guildSettings.setSetting(g, "plex.resenas_min_votos", 1);
        const insertar = db.prepare(
            `INSERT INTO plex_resenas
                (guildId, userId, clave, tipo, titulo, nota, texto, spoilers, me_gusta, oculto, creado_en, actualizado_en)
             VALUES (?, ?, ?, 'movie', 'Peli', ?, '', 0, 0, 0, 1, 1)`,
        );
        const notas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10];
        notas.forEach((nota, i) => insertar.run(g, `pr-v${String(i + 1).padStart(2, "0")}`, "peli:peli|2024", nota));

        const data = await vista(g, "pr-v06", "valoraciones");
        expect(bloqueDe(data, "✍️ Quién más valora")).toContain("👤 Tu puesto: **#6** <@pr-v06> — 1 reseñas");
        expect(bloqueDe(data, "😇 Más generoso")).toContain("👤 Tu puesto: **#6** <@pr-v06> — media 3,0");
        expect(bloqueDe(data, "😈 Más crítico")).toContain("👤 Tu puesto: **#6** <@pr-v06> — media 3,0");

        expect(bloqueDe(await vista(g, "pr-v01", "valoraciones"), "✍️ Quién más valora")).not.toContain("Tu puesto");
    });
});
