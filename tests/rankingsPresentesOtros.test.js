// #991: el resto de rankings (Plex y sus herramientas, invitaciones, sonidos, liga y torneos) tampoco enseñan a quien
// no está en el servidor; con la lista de presentes filtran y sin ella no se rompen. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const plexRankings = require("../src/systems/plexRankings");
const plexRankingSemanal = require("../src/systems/plexRankingSemanal");
const campeones = require("../src/systems/plexCampeones");
const { consultarTrofeosPlex } = require("../src/services/duende/herramientas/plexTrofeos");
const { DUENDE_PLEX_EXECUTORS } = require("../src/services/duende/herramientas/plex");
const tautulliClient = require("../src/services/tautulliClient");
const invitaciones = require("../src/systems/invitaciones");
const { pantallaInvitaciones } = require("../src/paneles/invitaciones");
const usos = require("../src/systems/sonidos/usos");
const ajustesSonidos = require("../src/systems/sonidos/ajustes");
const liga = require("../src/systems/apuestas/liga");
const { pantallaLiga } = require("../src/paneles/liga");
const torneos = require("../src/systems/torneos");
const { mensajeTorneo } = require("../src/paneles/torneo");
const { rankingGanancias } = require("../src/systems/cripto/estadisticas");
const ayudaPlex = require("./ayudaPlex");

const miembro = (id) => ({ id, displayName: id, user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null } });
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

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe("rankings de Plex (#991)", () => {
    test("el panel de Plex oculta a quien no está y queda vacío sin romperse si se han ido todos", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-rank-991");
        ayudaPlex.vincular(g, 1, 2);
        ayudaPlex.ver(g, 2, { segundos: 7200 });
        ayudaPlex.ver(g, 1, { segundos: 3600 });
        const completar = db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'plex_vose_eps_10', 10, ?)",
        );
        completar.run(g, "disc-2", Date.now());
        completar.run(g, "disc-1", Date.now());
        const pres = new Set(["disc-1"]);
        const r = plexRankings.rankings(g, Date.now(), pres);
        expect(r.horasSiempre).toEqual([{ discordUserId: "disc-1", n: 3600 }]);
        expect(r.logros).toEqual([{ discordUserId: "disc-1", n: 1 }]);
        expect(r.horasMes).toEqual([]);
        expect(plexRankings.puestosDe(g, "disc-1", Date.now(), pres).horasSiempre).toEqual({ puesto: 1, n: 3600 });
        expect(plexRankings.puestosDe(g, "disc-2", Date.now(), pres)).toEqual({});

        const { embedRankingPlex } = require("../src/paneles/perfil/rankings");
        const embed = embedRankingPlex(g, "disc-1", pres).toJSON();
        expect(JSON.stringify(embed)).not.toContain("disc-2");
        expect(JSON.stringify(embed)).toContain("<@disc-1>");

        const todosIdos = plexRankings.rankings(g, Date.now(), new Set(["otro"]));
        expect(todosIdos).toMatchObject({ logros: [], gordos: [], poliglota: [], horasMes: [], horasSiempre: [] });
        const vacio = embedRankingPlex(g, "disc-1", new Set(["otro"])).toJSON();
        expect(vacio.fields.every((f) => f.value === "Nadie todavía.")).toBe(true);
        expect(plexRankings.rankings(g)).not.toBeNull(); // sin filtro, como antes
    });

    test("la publicación semanal de Plex no menciona ni corona a quien se ha ido", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-pub-991");
        ayudaPlex.vincular(g, 1, 2);
        const semana = { lunes: "2026-09-28", domingo: "2026-10-04" };
        ayudaPlex.ver(g, 2, { inicio: ayudaPlex.madrid("2026-10-01", 20, 0), segundos: 7200 });
        ayudaPlex.ver(g, 1, { inicio: ayudaPlex.madrid("2026-10-02", 20, 0), segundos: 3600 });
        guildSettings.setSetting(g, "plex.ranking_canal", "canal-1");
        const canal = { isTextBased: () => true, send: jest.fn(async () => {}) };
        const guild = guildCon(g, ["disc-1"], { channels: { cache: new Map([["canal-1", canal]]), fetch: async () => null } });
        const r = await plexRankingSemanal.publicar(guild, { semana });
        expect(r.ok).toBe(true);
        expect(canal.send.mock.calls[0][0].content).toContain("es <@disc-1>");
        expect(canal.send.mock.calls[0][0].content).not.toContain("disc-2");
        expect(campeones.ultimas(g)).toMatchObject([{ semana: "2026-09-28", discordUserId: "disc-1", segundos: 3600 }]);
    });

    test("las herramientas del Duende también ocultan a quien no está en el servidor", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-tool-991");
        ayudaPlex.vincular(g, 1, 2);
        const completar = db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'plex_vose_eps_10', 10, ?)",
        );
        completar.run(g, "disc-2", Date.now());
        completar.run(g, "disc-1", Date.now());
        const ctx = { guildId: g, guild: guildCon(g, ["disc-1"]), userId: "disc-1", channelId: "c" };
        const r = await consultarTrofeosPlex({}, ctx);
        expect(r.mas_logros_de_plex.map((x) => x.persona)).toEqual(["disc-1"]);
        expect(JSON.stringify(r)).not.toContain("u2");

        plexLinks.setLink(g, "disc-1", "1", "ana_plex");
        plexLinks.setLink(g, "disc-2", "2", "bruno_plex");
        jest.spyOn(tautulliClient, "getPlaysByTopUsers").mockResolvedValue({
            categories: ["ana_plex", "bruno_plex", "carla"],
            series: [{ data: [3, 2, 1] }],
        });
        const ranking = await DUENDE_PLEX_EXECUTORS.consultar_ranking_plex({}, ctx);
        expect(ranking.ranking.map((x) => x.usuario)).toEqual(["ana_plex", "carla"]);
    });
});

describe("invitaciones, sonidos, liga y torneos (#991)", () => {
    test("el ranking de invitaciones oculta a quien se ha ido", () => {
        db.prepare("DELETE FROM invitaciones").run();
        const g = "g-inv-991";
        const AHORA = 1_800_000_000_000;
        const DIA = 24 * 3600 * 1000;
        const madurar = (invitadoId, invitadorId) => {
            invitaciones.registrar({ guildId: g, invitadoId, invitadorId, codigo: "c", cuentaCreada: AHORA - 400 * DIA }, AHORA - 10 * DIA);
            invitaciones.madurar({ guildId: g, invitadoId, esMiembro: true, nivel: 5 }, AHORA);
        };
        for (let i = 0; i < 5; i++) madurar(`inv-ido-${i}`, "inv-ido");
        for (let i = 0; i < 2; i++) madurar(`inv-ana-${i}`, "inv-ana");
        const pres = new Set(["inv-ana"]);
        expect(invitaciones.ranking(g, 10, pres)).toEqual([{ userId: "inv-ana", invitados: 2 }]);
        expect(invitaciones.ranking(g, 10)).toHaveLength(2);
        const p = pantallaInvitaciones(g, "inv-ana", pres).embeds[0].toJSON();
        const top = p.fields.find((f) => f.name === "🏆 Los que más invitan").value;
        expect(top).toContain("<@inv-ana>");
        expect(top).not.toContain("inv-ido");
    });

    test("el ranking de sonidos no enseña a quien se ha ido ni le atribuye el favorito", () => {
        const g = "g-snd-991";
        db.prepare("DELETE FROM sonido_usos").run();
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(g);
        const gong = db
            .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Gong', 'x.mp3', 'a', 0)")
            .run(g).lastInsertRowid;
        const risa = db
            .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Risa', 'x.mp3', 'a', 0)")
            .run(g).lastInsertRowid;
        for (let i = 0; i < 5; i++) {
            usos.apuntar(gong, "bea");
            usos.apuntar(risa, "bea");
        }
        usos.apuntar(gong, "ana");
        usos.apuntar(risa, "ana");
        ajustesSonidos.contar(gong);
        ajustesSonidos.contar(risa);
        const pres = new Set(["ana"]);
        const texto = ajustesSonidos.textoRankingCompleto(g, "ana", pres);
        expect(texto).not.toContain("bea");
        expect(texto).toContain("Quién más lanza:** <@ana> 2");
        expect(texto).toContain("Gong — 1 vez · sobre todo <@ana>");
        expect(usos.quienMas(g, 5, pres)).toEqual([{ userId: "ana", veces: 2 }]);
        expect(ajustesSonidos.textoRankingCompleto(g, "ana")).toContain("<@bea>");
    });

    test("la liga de pronósticos filtra el panel y al liquidar premia al siguiente que sí está, una sola vez", async () => {
        db.prepare("DELETE FROM quiniela_apuestas").run();
        db.prepare("DELETE FROM quinielas").run();
        const g = "g-liga-991";
        db.prepare("DELETE FROM liga_temporadas WHERE guildId = ?").run(g);
        const q = db
            .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en, cerrada_en) VALUES ('laliga', 'J', 'cerrada', ?, ?)")
            .run("2026-08-01T00:00:00.000Z", "2026-10-10T20:00:00.000Z").lastInsertRowid;
        for (const [u, aciertos] of [
            ["ido-liga", 5],
            ["luis-liga", 4],
            ["marta-liga", 2],
        ]) {
            db.prepare(
                "INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, aciertos, premio, pagado, creada_en) VALUES (?, ?, '1', 100, ?, 0, 1, 'x')",
            ).run(q, u, aciertos);
        }
        for (const u of ["ido-liga", "luis-liga", "marta-liga"]) {
            dinero.asegurarCuenta(u);
            db.prepare("UPDATE banco SET enMano = 0, saldo = 0 WHERE userId = ?").run(u);
        }
        guildSettings.setSetting(g, "clasificacion.canal", "c1");
        guildSettings.setSetting(g, "liga.premio_1", 5000);
        guildSettings.setSetting(g, "liga.premio_2", 2500);
        guildSettings.setSetting(g, "liga.premio_3", 1000);
        const canal = { isTextBased: () => true, send: jest.fn(async () => {}) };
        const guild = guildCon(g, ["luis-liga", "marta-liga"], { channels: { cache: new Map([["c1", canal]]), fetch: async () => null } });
        const pres = new Set(["luis-liga", "marta-liga"]);
        expect(liga.clasificacion("2026-27", 10, null, pres).map((r) => r.userId)).toEqual(["luis-liga", "marta-liga"]);
        const panel = pantallaLiga(g, "marta-liga", Date.UTC(2026, 9, 20, 12), null, pres).embeds[0].toJSON();
        expect(panel.fields.find((f) => f.name === "📊 Clasificación").value).not.toContain("ido-liga");
        expect(panel.fields.find((f) => f.name === "📍 Tu posición").value).toBe("2.º con **2** puntos");

        const client = { guilds: { cache: new Map([[g, guild]]) } };
        const ahora = Date.UTC(2027, 6, 1, 9);
        const antesIdo = dinero.efectivo("ido-liga");
        expect(await liga.liquidarSiToca(client, ahora)).toBe(1);
        const msg = canal.send.mock.calls[0][0].content;
        expect(msg).toContain("<@luis-liga>");
        expect(msg).toContain("<@marta-liga>");
        expect(msg).not.toContain("ido-liga");
        expect(dinero.efectivo("ido-liga")).toBe(antesIdo);
        expect(dinero.efectivo("luis-liga")).toBe(4750);
        expect(dinero.efectivo("marta-liga")).toBe(2375);
        expect(liga.campeonesAnteriores(g)[0].campeones.map((c) => c.userId)).toEqual(["luis-liga", "marta-liga"]);
        expect(db.prepare("SELECT 1 FROM quiniela_apuestas WHERE user_id = 'ido-liga'").get()).toBeDefined();
        expect(await liga.liquidarSiToca(client, ahora + 3600 * 1000)).toBe(0);
        expect(canal.send).toHaveBeenCalledTimes(1);
        expect(dinero.efectivo("luis-liga")).toBe(4750);
    });

    test("el torneo no enseña ni premia a quien se ha ido, y conserva su inscripción", () => {
        db.prepare("DELETE FROM torneo_inscritos").run();
        db.prepare("DELETE FROM torneos").run();
        db.prepare("DELETE FROM casino WHERE userId LIKE 'tor991-%'").run();
        db.prepare("DELETE FROM banco WHERE userId LIKE 'tor991-%'").run();
        const g = "g-tor-991";
        const AHORA = 1_800_000_000_000;
        const MIN = 60 * 1000;
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 },
            AHORA,
        ).torneo;
        for (const u of ["tor991-ido", "tor991-ana", "tor991-luis"]) {
            dinero.asegurarCuenta(u);
            db.prepare("UPDATE banco SET enMano = 0, saldo = 0 WHERE userId = ?").run(u);
            dinero.pagar(u, 100);
            torneos.inscribir(t.id, u, AHORA);
        }
        torneos.avanzar(t.id, t.empieza);
        const partida = db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'tragaperras', ?, 10, ?, '{}')",
        );
        partida.run("tor991-ido", new Date(t.empieza + MIN).toISOString(), 300);
        partida.run("tor991-ana", new Date(t.empieza + MIN).toISOString(), 100);
        partida.run("tor991-luis", new Date(t.empieza + MIN).toISOString(), 50);
        const pres = new Set(["tor991-ana", "tor991-luis"]);
        const enCurso = mensajeTorneo(torneos.obtener(t.id), pres).embeds[0].toJSON();
        expect(enCurso.fields.find((f) => f.name === "Clasificación").value).toContain("tor991-ana");
        expect(enCurso.fields.find((f) => f.name === "Clasificación").value).not.toContain("tor991-ido");
        const idoAntes = dinero.efectivo("tor991-ido");
        const r = torneos.avanzar(t.id, t.termina, pres);
        expect(r.premios.map((p) => p.userId)).toEqual(["tor991-ana", "tor991-luis"]);
        expect(dinero.efectivo("tor991-ido")).toBe(idoAntes);
        expect(dinero.movimientos("tor991-ido", { tipo: "premio" }).filas).toHaveLength(0);
        expect(torneos.inscritos(t.id).some((i) => i.userId === "tor991-ido")).toBe(true);
        const terminado = mensajeTorneo(torneos.obtener(t.id), pres).embeds[0].toJSON();
        expect(terminado.fields.find((f) => f.name === "Clasificación").value).not.toContain("tor991-ido");
    });
});

test("el ranking de ganancias de TTCL (global) oculta a quien no está en el servidor", () => {
    db.prepare("DELETE FROM cripto_historial WHERE cripto = 'TTCL'").run();
    db.prepare("DELETE FROM cripto_carteras WHERE cripto = 'TTCL'").run();
    const insertar = db.prepare(
        "INSERT INTO cripto_historial (userId, tipo, cripto, cantidad, precio, monedas, timestamp, comision) VALUES (?, 'compra', 'TTCL', 10, 100, 1000, ?, 0)",
    );
    insertar.run("ido-cripto", 1);
    insertar.run("queda-cripto", 2);
    const pres = new Set(["queda-cripto"]);
    expect(rankingGanancias(5, pres).map((r) => r.userId)).toEqual(["queda-cripto"]);
    expect(
        rankingGanancias(5)
            .map((r) => r.userId)
            .sort(),
    ).toEqual(["ido-cripto", "queda-cripto"]);
    expect(rankingGanancias(5, new Set(["otro"]))).toEqual([]);
});

test("el histórico 🗓️ Semanas sigue enseñando a los ganadores pasados aunque ya no estén", () => {
    const semana = require("../src/paneles/perfil/rankingsSemana");
    const g = "g-historico-991";
    db.prepare(
        "INSERT INTO clasificacion_historial (guildId, semana, categoria, userId, valor) VALUES (?, '2026-10-05', 'rico', 'ido-historico', 1)",
    ).run(g);
    const embed = semana.embedSemanas(g).toJSON();
    expect(JSON.stringify(embed)).toContain("ido-historico");
});
