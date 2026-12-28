// #991: los rankings no enseñan a quien ya no está en el servidor (sin borrar sus datos), no filtran si no se sabe
// quién está y la clasificación semanal premia al siguiente cuando el primero se ha ido. BD en memoria, sin Discord.
const db = require("../src/core/db");
const presentes = require("../src/systems/miembrosPresentes");
const xp = require("../src/systems/xpSystem");
const dinero = require("../src/systems/dinero");
const patrimonioNeto = require("../src/systems/patrimonioNeto");
const achievements = require("../src/systems/achievementsSystem");
const rankingApuestas = require("../src/systems/apuestas/ranking");
const clasificacion = require("../src/systems/clasificacionSemanal");
const guildSettings = require("../src/systems/guildSettings");
const rankings = require("../src/paneles/perfil/rankings");
const ficha = require("../src/paneles/perfil/ficha");
const comparar = require("../src/paneles/perfil/comparar");
const repoCasino = require("../src/repositorios/casino");
const casinoPanel = require("../src/paneles/casino");
const mercado = require("../src/systems/cripto/mercado");
const { texto: textoV2 } = require("./helpers/v2");

const miembro = (id) => ({ id, user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null } });
function guildCon(id, ids, extra = {}) {
    const cache = new Map(ids.map((u) => [u, miembro(u)]));
    return {
        id,
        name: "Servidor",
        memberCount: ids.length,
        members: { cache, fetch: jest.fn(async () => cache) },
        iconURL: () => null,
        ...extra,
    };
}
const setPresentes = (ids) => new Set(ids);

let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;
const insertarXp = (g, userId, xpTotal, extra = {}) =>
    db
        .prepare(
            `INSERT INTO xp_users (guildId, userId, xp_total, xp, nivel, voz_segundos, streak_max) VALUES (?, ?, ?, 0, 1, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp_total = excluded.xp_total, voz_segundos = excluded.voz_segundos, streak_max = excluded.streak_max`,
        )
        .run(g, userId, xpTotal, extra.voz || 0, extra.racha || 0);
const ponerBanco = (userId, saldo, enMano = 0) => {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET saldo = ?, enMano = ? WHERE userId = ?").run(saldo, enMano, userId);
};

afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe("saber quién está en el servidor (#991)", () => {
    test("con el caché completo devuelve sus IDs; sin memberCount o sin intent no adivina", async () => {
        const g = guildCon("g-completo", ["a", "b"]);
        expect(await presentes.asegurar(g)).toEqual(setPresentes(["a", "b"]));
        expect(g.members.fetch).not.toHaveBeenCalled();

        const sinCuenta = guildCon("g-sin-cuenta", ["a"]);
        delete sinCuenta.memberCount;
        expect(await presentes.asegurar(sinCuenta)).toBeNull();

        const cache = new Map([["a", miembro("a")]]);
        const sinIntent = {
            id: "g-sin-intent",
            memberCount: 2,
            members: { cache, fetch: jest.fn(async () => cache) },
            client: { options: { intents: { has: () => false } } },
        };
        expect(await presentes.asegurar(sinIntent)).toBeNull();
        expect(sinIntent.members.fetch).not.toHaveBeenCalled();
    });

    test("si el caché está incompleto pide todos una vez; si falla, viene parcial o tarda, no filtra", async () => {
        const incompleto = () => {
            const cache = new Map([["a", miembro("a")]]);
            return { id: nuevo("g-incompleto"), memberCount: 2, members: { cache, fetch: jest.fn(async () => cache) } };
        };
        const g = incompleto();
        g.members.fetch = jest.fn(async () => {
            g.members.cache.set("b", miembro("b"));
            return g.members.cache;
        });
        expect(await presentes.asegurar(g)).toEqual(setPresentes(["a", "b"]));
        expect(g.members.fetch).toHaveBeenCalledTimes(1);

        const falla = incompleto();
        falla.members.fetch = jest.fn(async () => Promise.reject(new Error("rate limit")));
        expect(await presentes.asegurar(falla)).toBeNull();

        const parcial = incompleto();
        parcial.members.fetch = jest.fn(async () => new Map([["a", miembro("a")]]));
        expect(await presentes.asegurar(parcial)).toBeNull();

        jest.useFakeTimers();
        const tarde = incompleto();
        tarde.members.fetch = jest.fn(() => new Promise(() => {}));
        const promesa = presentes.asegurar(tarde, { tiempo: 100 });
        jest.advanceTimersByTime(101);
        await expect(promesa).resolves.toBeNull();
    });

    test("si Discord no responde, el ranking no filtra y no hace una petición por fila", async () => {
        const g = nuevo("g-caido");
        const cache = new Map([["p01", miembro("p01")]]);
        const guild = guildCon(g, [], {
            memberCount: 7,
            members: { cache, fetch: jest.fn(async () => Promise.reject(new Error("caído"))) },
        });
        db.prepare(
            "INSERT INTO xp_users (guildId, userId, xp_total) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?), (?, ?, ?), (?, ?, ?), (?, ?, ?), (?, ?, ?)",
        ).run(g, "ido", 7000, g, "p01", 600, g, "p02", 500, g, "p03", 400, g, "p04", 300, g, "p05", 200, g, "p06", 100);
        const vista = await rankings.buildRankings(guild, "p06", "p06", "nivel", 0);
        const d = vista.embeds[0].data.description;
        expect(d).toContain("ido");
        expect(d).toContain("p06");
        expect(guild.members.fetch).toHaveBeenCalledTimes(1);
        expect(guild.members.fetch).toHaveBeenCalledWith(expect.objectContaining({ time: expect.any(Number) }));
    });
});

describe("rankings de /perfil y ficha (#991)", () => {
    test("nivel: el primero que se ha ido no sale ni deja huecos; tu puesto, páginas, ficha y comparación coinciden", async () => {
        const g = nuevo("g-nivel");
        const presentesIds = Array.from({ length: 12 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`);
        insertarXp(g, "ido", 5000);
        for (let i = 0; i < 12; i++) insertarXp(g, presentesIds[i], 1000 - i * 10);
        const guild = guildCon(g, presentesIds);

        const p0 = await rankings.buildRankings(guild, "p12", "p12", "nivel", 0);
        const d0 = p0.embeds[0].data.description;
        expect(d0).not.toContain("ido");
        expect(d0).toContain("🥇 **p01**");
        expect(d0).toContain("`10.` **p10**");
        expect(d0).toContain("👤 Tu puesto: **#12**");
        expect(p0.embeds[0].data.footer.text).toBe("Página 1");
        const botones0 = p0.components.flatMap((r) => (r.toJSON ? r.toJSON() : r).components).map((c) => c.custom_id);
        expect(botones0).toContain(`perfil_rank_p12_p12_nivel_1`);

        const p1 = await rankings.buildRankings(guild, "p12", "p12", "nivel", 1);
        const d1 = p1.embeds[0].data.description;
        expect(d1).toContain("`11.` **p11**");
        expect(d1).toContain("`12.` **p12**");
        expect(d1).not.toContain("ido");
        expect(d1).not.toContain("Tu puesto");
        const botones1 = p1.components.flatMap((r) => (r.toJSON ? r.toJSON() : r).components).map((c) => c.custom_id);
        expect(botones1.find((c) => c.endsWith("_nivel_0")).includes("p12")).toBe(true);
        expect(botones1.find((c) => c.endsWith("_nivel_2")).includes("p12")).toBe(true);

        const pFicha = await ficha.buildPerfil(guild, "p12", "p12");
        expect(pFicha.embeds[0].data.fields.find((f) => f.name === "🏆 Ranking").value).toBe("#12");
        const pIdo = await ficha.buildPerfil(guild, "p12", "ido");
        expect(pIdo.embeds[0].data.fields.find((f) => f.name === "🏆 Ranking").value).toBe("Sin puesto");

        const comparacion = await comparar.buildComparar(guild, "p12", "p01", "p12");
        const campos = Object.fromEntries(comparacion.embeds[0].data.fields.map((f) => [f.name, f.value]));
        expect(campos["👤 p12"]).toContain("🏆 #12");
        expect(campos["👤 p01"]).toContain("🏆 #1");

        // Sus datos siguen en la BD y, si vuelve, reaparece con lo que tenía.
        expect(db.prepare("SELECT xp_total FROM xp_users WHERE guildId = ? AND userId = 'ido'").get(g).xp_total).toBe(5000);
        const vuelve = guildCon(g, [...presentesIds, "ido"]);
        const pVuelve = await rankings.buildRankings(vuelve, "p12", "p12", "nivel", 0);
        expect(pVuelve.embeds[0].data.description).toContain("🥇 **ido**");
        expect(pVuelve.embeds[0].data.description).toMatch(/5[.,]?000 XP/);
        expect(pVuelve.embeds[0].data.description).toContain("👤 Tu puesto: **#13**");
    });

    test("voz, rachas y esta semana ocultan al que se ha ido y calculan el puesto sin huecos", async () => {
        const g = nuevo("g-xp-extra");
        const ids = Array.from({ length: 12 }, (_, i) => `v${String(i + 1).padStart(2, "0")}`);
        insertarXp(g, "ido", 5000, { voz: 99999, racha: 99 });
        ids.forEach((id, i) => insertarXp(g, id, 1000 - i * 10, { voz: 1200 - i * 10, racha: 20 - i }));
        db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'ido', '2026-12-05', 99999)").run(g);
        ids.forEach((id, i) =>
            db
                .prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', ?)")
                .run(g, id, 1200 - i * 10),
        );
        db.prepare("INSERT INTO clasificacion_xp (guildId, userId, xp_total) VALUES (?, 'ido', 0)").run(g);
        for (const id of ids) db.prepare("INSERT INTO clasificacion_xp (guildId, userId, xp_total) VALUES (?, ?, 500)").run(g, id);
        const pres = setPresentes(ids);
        const guild = guildCon(g, ids);

        expect(xp.getTopVoz(g, 10, pres).some((r) => r.userId === "ido")).toBe(false);
        expect(xp.getTopVoz(g, 10, pres)).toHaveLength(10);
        expect(xp.puestoVoz(g, "v12", pres)).toEqual({ puesto: 12, voz_segundos: 1090 });
        expect(xp.puestoVoz(g, "ido", pres)).toBeNull();
        expect(xp.getTopVozMes(g, 10, Date.UTC(2026, 11, 16, 12), pres).some((r) => r.userId === "ido")).toBe(false);
        expect(xp.puestoVozMes(g, "v12", Date.UTC(2026, 11, 16, 12), pres)).toEqual({ puesto: 12, voz_segundos: 1090 });
        expect(xp.getTopRachas(g, 10, pres).some((r) => r.userId === "ido")).toBe(false);
        expect(xp.getTopRachas(g, 10, pres)).toHaveLength(10);
        expect(xp.puestoRacha(g, "v12", pres)).toEqual({ puesto: 12, mejor: 9 });
        expect(clasificacion.ranking(g, 10, pres).some((r) => r.userId === "ido")).toBe(false);
        expect(clasificacion.puestoEstaSemana(g, "v12", pres)).toEqual({ puesto: 12, xp: 390 });
        expect(clasificacion.puestoEstaSemana(g, "ido", pres)).toBeNull();

        const voz = await rankings.buildRankings(guild, "v12", "v12", "voz");
        expect(JSON.stringify(voz)).not.toContain("ido");
        const semana = await rankings.buildRankings(guild, "v12", "v12", "semana");
        const d = semana.embeds[0].data.description;
        expect(d).not.toContain("ido");
        expect(d).toContain("👤 Tu puesto: **#12**");
    });

    test("todas las categorías: si se van todos, los rankings quedan vacíos sin romper", async () => {
        const g = nuevo("g-todos");
        const idos = Array.from({ length: 5 }, (_, i) => `ido${i}`);
        for (const id of idos) insertarXp(g, id, 1000);
        for (const id of idos) ponerBanco(id, 1000);
        const pres = setPresentes(["nadie"]);
        expect(xp.getTop(g, 10, 0, pres)).toEqual([]);
        expect(xp.getTopVoz(g, 10, pres)).toEqual([]);
        expect(xp.getTopRachas(g, 10, pres)).toEqual([]);
        expect(dinero.masRicos(10, pres)).toEqual([]);
        expect(clasificacion.ranking(g, 10, pres)).toEqual([]);
        const guild = guildCon(g, ["nadie"]);
        const vista = await rankings.buildRankings(guild, "nadie", "nadie", "nivel");
        expect(vista.embeds[0].data.description).toBe("Aún no hay datos de nivel.");
        const riqueza = await rankings.buildRankings(guild, "nadie", "nadie", "riqueza");
        expect(riqueza.embeds[0].data.description).toBe("No hay datos todavía.");
    });

    test("riqueza y TTCL (globales) filtran por quién está en el servidor del panel y mantienen tu puesto", async () => {
        const g = nuevo("g-global");
        const ids = Array.from({ length: 12 }, (_, i) => `r${String(i + 1).padStart(2, "0")}`);
        ponerBanco("ido-rico", 99999);
        ids.forEach((id, i) => ponerBanco(id, 1000 - i * 10));
        db.prepare("DELETE FROM cripto_carteras WHERE cripto = 'TTCL'").run();
        db.prepare("INSERT INTO cripto_carteras (userId, cripto, cantidad) VALUES ('ido-ttcl', 'TTCL', 99999)").run();
        ids.forEach((id, i) => db.prepare("INSERT INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(id, 100 - i));
        patrimonioNeto.olvidar();
        const pres = setPresentes(ids);
        const guild = guildCon(g, ids);

        expect(dinero.masRicos(10, pres)).toHaveLength(10);
        expect(dinero.masRicos(10, pres).some((r) => r.userId === "ido-rico")).toBe(false);
        expect(dinero.puestoRico("r12", pres)).toMatchObject({ puesto: 12, total: 890 });
        expect(dinero.puestoRico("ido-rico", pres)).toBeNull();
        expect(mercado.topTenedoresTtcl(10, pres)).toHaveLength(10);
        expect(mercado.topTenedoresTtcl(10, pres).some((r) => r.userId === "ido-ttcl")).toBe(false);
        expect(mercado.puestoTtcl("r12", pres)).toEqual({ puesto: 12, cantidad: 89 });

        const riq = await rankings.buildRankings(guild, "r12", "r12", "riqueza");
        expect(riq.embeds[0].data.description).not.toContain("ido-rico");
        expect(riq.embeds[0].data.description).toContain("👤 Tu puesto: **#12** <@r12>");
        const ttcl = await rankings.buildRankings(guild, "r12", "r12", "ttcl");
        expect(ttcl.embeds[0].data.description).not.toContain("ido-ttcl");
        expect(ttcl.embeds[0].data.description).toContain("👤 Tu puesto: **#12** <@r12>");

        const pat = await rankings.buildRankings(guild, "r12", "r12", "patrimonio");
        expect(pat.embeds[0].data.description).not.toContain("ido-rico");
        expect(pat.embeds[0].data.description).toContain("👤 Tu puesto: **#12** <@r12>");
        expect(patrimonioNeto.puesto("ido-rico", pres)).toBeNull();
    });

    test("casino, logros y apuestas ocultan al que se ha ido y rellenan el top con los siguientes", async () => {
        const g = nuevo("g-otros");
        const ids = Array.from({ length: 12 }, (_, i) => `c${String(i + 1).padStart(2, "0")}`);
        const pres = setPresentes(ids);

        // Casino: el que se fue ganó más; los 12 presentes tienen 5 partidas cada uno.
        const insertarPartida = db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado) VALUES (?, 'ruleta', '2026-10-01T10:00:00.000Z', 10, ?)",
        );
        db.prepare("INSERT OR IGNORE INTO usuarios (id, nombre) VALUES ('ido-casino', 'Ido Casino')").run();
        for (let j = 0; j < 5; j++) insertarPartida.run("ido-casino", 100);
        ids.forEach((id, i) => {
            db.prepare("INSERT OR IGNORE INTO usuarios (id, nombre) VALUES (?, ?)").run(id, id);
            for (let j = 0; j < 5; j++) insertarPartida.run(id, 50 - i);
        });
        expect(repoCasino.ranking(10, pres)).toHaveLength(10);
        expect(repoCasino.ranking(10, pres).some((r) => r.nombre === "Ido Casino")).toBe(false);
        expect(repoCasino.puestoRanking("c12", pres)).toMatchObject({ puesto: 12, gananciaTotal: 39 * 5 });
        expect(repoCasino.puestoRanking("ido-casino", pres)).toBeNull();
        expect(textoV2(casinoPanel.buildRanking("c12", pres))).not.toContain("Ido Casino");

        // Logros: todos con el mismo logro; el que se fue rompería el orden si contara.
        const logroId = achievements.CATALOG[0].id;
        const insertarLogro = db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
        );
        insertarLogro.run(g, "ido-logro", logroId, Date.now());
        ids.forEach((id) => insertarLogro.run(g, id, logroId, Date.now()));
        expect(achievements.getTopUsers(g, 10, pres)).toHaveLength(10);
        expect(achievements.getTopUsers(g, 10, pres).some((r) => r.userId === "ido-logro")).toBe(false);
        expect(achievements.getTopPosition(g, "c12", pres)).toMatchObject({ puesto: 12 });
        expect(achievements.getTopPosition(g, "ido-logro", pres)).toBeNull();

        // Apuestas: se lee apuestas_resumen; el que se fue tiene más beneficio.
        db.prepare("DELETE FROM apuestas_resumen").run();
        const insertarApu = db.prepare(
            "INSERT INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES (?, ?, 5, 4, 1)",
        );
        insertarApu.run("ido-apuesta", 99999);
        ids.forEach((id, i) => insertarApu.run(id, 1000 - i * 10));
        expect(rankingApuestas.ranking({ limite: 10, presentes: pres })).toHaveLength(10);
        expect(rankingApuestas.ranking({ limite: 10, presentes: pres }).some((r) => r.userId === "ido-apuesta")).toBe(false);
        expect(rankingApuestas.posicion("c12", { presentes: pres })).toMatchObject({ puesto: 12 });
        expect(rankingApuestas.posicion("ido-apuesta", { presentes: pres })).toBeNull();
    });
});

describe("clasificación semanal con premios (#991)", () => {
    const G = "g-semanal-991";
    const LUNES = Date.UTC(2026, 9, 12, 8, 30);
    const SEMANA = { lunes: "2026-10-05", domingo: "2026-10-11" };

    function apuestaSemana(matchId, userId, cantidad, premio) {
        db.prepare(
            "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, resultado) VALUES (?, 'A', 'B', '2026-10-07T18:00:00.000Z', 'finalizado', 'home')",
        ).run(matchId);
        db.prepare(
            "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado, premio) VALUES (?, ?, 'home', ?, 2, 1, ?)",
        ).run(userId, matchId, cantidad, premio);
    }

    test("no premia a quien se ha ido (premia al siguiente), no borra datos y no se repite ni tras reiniciar", async () => {
        const presentesIds = ["ana", "luis", "marta", "pepe", "extra"];
        const todos = [...presentesIds, "ido-rico", "ido-activo", "ido-apostador", "ido-constante"];
        for (const u of todos) {
            dinero.asegurarCuenta(u);
            db.prepare("UPDATE banco SET enMano = 0, saldo = 0 WHERE userId = ?").run(u);
        }
        ponerBanco("ido-rico", 9000);
        ponerBanco("ana", 5000);
        insertarXp(G, "ido-activo", 900);
        insertarXp(G, "luis", 300);
        db.prepare(
            "INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, 'ido-constante', '2026-10-05', 10), (?, 'ido-constante', '2026-10-06', 10), (?, 'ido-constante', '2026-10-07', 10)",
        ).run(G, G, G);
        db.prepare(
            "INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, 'pepe', '2026-10-05', 500), (?, 'pepe', '2026-10-06', 500)",
        ).run(G, G);
        apuestaSemana("m-991-1", "ido-apostador", 100, 1000);
        apuestaSemana("m-991-2", "marta", 100, 400);

        guildSettings.setSetting(G, "clasificacion.canal", "c1");
        guildSettings.setSetting(G, "clasificacion.premio", 100);
        const canal = { isTextBased: () => true, send: jest.fn(async () => {}) };
        const guild = guildCon(G, presentesIds, { channels: { cache: new Map([["c1", canal]]), fetch: async () => null } });
        const client = { guilds: { cache: new Map([[G, guild]]) } };

        expect(clasificacion.ganadores(G, SEMANA, setPresentes(presentesIds))).toEqual({
            rico: { userId: "ana", total: 5000 },
            activo: { userId: "luis", xp: 300 },
            apostador: { userId: "marta", beneficio: 300, resueltas: 1, apostado: 100, cobrado: 400 },
            constante: { userId: "pepe", dias: 2, xp: 1000 },
        });
        const antes = Object.fromEntries(todos.map((u) => [u, dinero.efectivo(u)]));
        expect(await clasificacion.publicarSiToca(client, LUNES)).toBe(1);
        const msg = canal.send.mock.calls[0][0];
        for (const u of ["ana", "luis", "marta", "pepe"]) expect(msg.content).toContain(`<@${u}>`);
        for (const u of ["ido-rico", "ido-activo", "ido-apostador", "ido-constante"]) expect(msg.content).not.toContain(u);
        expect(msg.content).toContain("Cada premio: **100** 🪙");
        for (const u of ["ana", "luis", "marta", "pepe"]) expect(dinero.efectivo(u)).toBe(antes[u] + 95);
        for (const u of ["ido-rico", "ido-activo", "ido-apostador", "ido-constante"]) expect(dinero.efectivo(u)).toBe(antes[u]);
        const hist = db
            .prepare("SELECT categoria, userId FROM clasificacion_historial WHERE guildId = ? AND semana = ? ORDER BY categoria")
            .all(G, SEMANA.lunes);
        expect(hist).toEqual([
            { categoria: "activo", userId: "luis" },
            { categoria: "apostador", userId: "marta" },
            { categoria: "constante", userId: "pepe" },
            { categoria: "rico", userId: "ana" },
        ]);

        // Dos veces el mismo lunes (cron) y tras reiniciar: no se repite ni paga otra vez.
        expect(await clasificacion.publicarSiToca(client, LUNES + 3600 * 1000)).toBe(0);
        const clientReinicio = { guilds: { cache: new Map([[G, guild]]) } };
        expect(await clasificacion.publicarSiToca(clientReinicio, LUNES + 7200 * 1000)).toBe(0);
        expect(canal.send).toHaveBeenCalledTimes(1);
        for (const u of ["ana", "luis", "marta", "pepe"]) expect(dinero.efectivo(u)).toBe(antes[u] + 95);
        // No se ha borrado nada de los que se fueron.
        expect(db.prepare("SELECT xp_total FROM xp_users WHERE guildId = ? AND userId = 'ido-activo'").get(G).xp_total).toBe(900);
        expect(db.prepare("SELECT saldo FROM banco WHERE userId = 'ido-rico'").get().saldo).toBe(9000);
        expect(db.prepare("SELECT COUNT(*) AS n FROM xp_diaria WHERE guildId = ? AND userId = 'ido-constante'").get(G).n).toBe(3);
        expect(db.prepare("SELECT COUNT(*) AS n FROM apuestas_usuario WHERE user_id = 'ido-apostador'").get().n).toBe(1);
    });

    test("si todos los de las categorías se han ido no hay ganadores ni pagos", async () => {
        const g = "g-semanal-vacia-991";
        ponerBanco("ido-rico-v", 5000);
        insertarXp(g, "ido-activo-v", 900);
        guildSettings.setSetting(g, "clasificacion.canal", "c1");
        guildSettings.setSetting(g, "clasificacion.premio", 100);
        const canal = { isTextBased: () => true, send: jest.fn(async () => {}) };
        const guild = guildCon(g, ["quedo"], { channels: { cache: new Map([["c1", canal]]), fetch: async () => null } });
        const gantes = dinero.efectivo("ido-rico-v");
        const r = await clasificacion.publicar(guild, { semana: SEMANA });
        expect(r.ok).toBe(true);
        expect(r.ganadores).toEqual({ rico: null, activo: null, apostador: null, constante: null });
        expect(canal.send.mock.calls[0][0].content).toContain("no hay a quién premiar");
        expect(dinero.efectivo("ido-rico-v")).toBe(gantes);
    });
});
