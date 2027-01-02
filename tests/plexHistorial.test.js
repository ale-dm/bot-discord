// 🍿 Logros de Plex, fase 1: copia del historial de Tautulli en la BD, estadísticas de cada uno (en hora de Madrid) y
// logros genéricos (horas, películas, episodios, series, maratón, atracón, noctámbulo).
jest.mock("../src/services/tautulliClient", () => ({
    ...jest.requireActual("../src/services/tautulliClient"),
    getHistoryPage: jest.fn(),
    getConfig: jest.fn(() => ({ url: "http://tautulli.local", apiKey: "clave" })),
    // Las fichas (fases 2 y 3) están en plexTrofeos.test.js: aquí, una biblioteca vacía.
    getLibraries: jest.fn(async () => []),
    getMetadata: jest.fn(async () => null),
    getChildrenMetadata: jest.fn(async () => []),
    getLibraryMediaInfo: jest.fn(async () => ({ filas: [], total: 0 })),
    // Los idiomas están en plexIdiomas.test.js: aquí, sin datos.
    getStreamData: jest.fn(async () => null),
}));
const tautulli = require("../src/services/tautulliClient");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const achievements = require("../src/systems/achievementsSystem");
const plexHistorial = require("../src/systems/plexHistorial");
const { buildPlexHome, handlePlexButton } = require("../src/adminPanel/plex");
const { texto: textoV2 } = require("./helpers/v2");

const G = "guild-plex";
// Unix (s) de una hora de Madrid en julio de 2026 (UTC+2).
const madrid = (dia, hora, min = 0) => Date.UTC(2026, 6, dia, hora - 2, min) / 1000;
let siguienteId = 1;
const episodio = (user, serie, n, inicio, segundos = 2700, extra = {}) => ({
    row_id: siguienteId++,
    user_id: user,
    media_type: "episode",
    rating_key: `${serie}-${n}`,
    grandparent_rating_key: serie,
    title: `Episodio ${n}`,
    grandparent_title: `Serie ${serie}`,
    parent_media_index: 1,
    media_index: n,
    started: inicio,
    play_duration: segundos,
    percent_complete: 100,
    watched_status: 1,
    ...extra,
});
const pelicula = (user, key, inicio, segundos = 7200, extra = {}) => ({
    row_id: siguienteId++,
    user_id: user,
    media_type: "movie",
    rating_key: key,
    title: `Película ${key}`,
    started: inicio,
    play_duration: segundos,
    percent_complete: 100,
    watched_status: 1,
    ...extra,
});
// Tautulli devuelve el historial en páginas: aquí, todo en una (o lo que se pase por página).
const historial = (...paginas) =>
    tautulli.getHistoryPage.mockImplementation(async (_g, { start }) => paginas[start / plexHistorial.PAGINA] || []);

describe("copia del historial", () => {
    const G2 = "guild-paginas";

    test("la primera vez pagina el historial entero, ignora lo que no es vídeo y no repite", async () => {
        const pagina1 = Array.from({ length: plexHistorial.PAGINA }, (_, n) => episodio(1, "larga", n, madrid(1, 20) + n));
        const pagina2 = [
            pelicula(1, "p", madrid(2, 20)),
            pelicula(2, "q", madrid(3, 20)),
            { row_id: siguienteId++, user_id: 1, media_type: "track", started: madrid(3, 21) },
            // Las versiones antiguas de Tautulli llaman "id" a lo que ahora es "row_id".
            { ...pelicula(2, "antigua", madrid(1, 10)), row_id: undefined, id: 999999 },
        ];
        historial(pagina1, pagina2);
        tautulli.getHistoryPage.mockClear();

        const r = await plexHistorial.sincronizar(G2);
        expect(r).toEqual({ nuevas: plexHistorial.PAGINA + 3, leidas: plexHistorial.PAGINA + 4, primera: true });
        expect(tautulli.getHistoryPage.mock.calls.map(([, o]) => [o.start, o.after])).toEqual([
            [0, null],
            [plexHistorial.PAGINA, null],
        ]);

        // La siguiente vez pide desde dos días antes de la última y lo que ya estaba no cuenta.
        historial([...pagina2, pelicula(2, "nueva", madrid(4, 22))]);
        tautulli.getHistoryPage.mockClear();
        const r2 = await plexHistorial.sincronizar(G2);
        expect(r2).toMatchObject({ nuevas: 1, primera: false });
        expect(tautulli.getHistoryPage.mock.calls[0][1].after).toBe("2026-07-01");
        expect(plexHistorial.estado(G2).reproducciones).toBe(plexHistorial.PAGINA + 4);
    });
});

describe("refresco de las últimas 48 h (#564)", () => {
    const G3 = "guild-refresco";
    const ahora = () => Math.floor(Date.now() / 1000);
    const guardada = (id) =>
        db.prepare("SELECT porcentaje, visto, segundos FROM plex_reproducciones WHERE guildId = ? AND id = ?").get(G3, id);

    test("una reproducción copiada a medias se actualiza cuando Tautulli la da por terminada", async () => {
        const fila = pelicula(7, "r1", ahora() - 3600, 1200, { watched_status: 0, percent_complete: 40 });
        historial([fila]);
        expect((await plexHistorial.sincronizar(G3)).nuevas).toBe(1);
        expect(guardada(fila.row_id)).toEqual({ porcentaje: 40, visto: 0, segundos: 1200 });

        historial([{ ...fila, watched_status: 1, percent_complete: 100, play_duration: 7200 }]);
        expect((await plexHistorial.sincronizar(G3)).nuevas).toBe(0);
        expect(guardada(fila.row_id)).toEqual({ porcentaje: 100, visto: 1, segundos: 7200 });
    });

    test("una fila de hace más de 48 h no se toca", async () => {
        const fila = pelicula(7, "r2", ahora() - 72 * 3600, 1200, { watched_status: 0, percent_complete: 40 });
        historial([fila]);
        await plexHistorial.sincronizar(G3);
        historial([{ ...fila, watched_status: 1, percent_complete: 100, play_duration: 7200 }]);
        await plexHistorial.sincronizar(G3);
        expect(guardada(fila.row_id)).toEqual({ porcentaje: 40, visto: 0, segundos: 1200 });
    });
});

describe("estadísticas y logros", () => {
    const canal = { name: "logros", isTextBased: () => true, send: jest.fn(async () => {}) };
    const guild = { id: G, name: G, channels: { cache: new Map([["canal-logros", canal]]), fetch: async () => null } };
    const client = { guilds: { cache: new Map([[G, guild]]) } };
    const anuncio = (n) => canal.send.mock.calls[n][0];

    beforeAll(async () => {
        historial([
            // Día 10: 5 episodios de la misma serie desde las 18:00 y una película a las 23:30.
            ...[1, 2, 3, 4, 5].map((n) => episodio(8, "s1", n, madrid(10, 18) + n * 2700)),
            pelicula(8, "m1", madrid(10, 23, 30)),
            // Día 11 a las 00:30: otro día.
            pelicula(8, "m2", madrid(11, 0, 30)),
            // Repetir un episodio no suma episodios (sí horas); una película a medias tampoco cuenta como vista.
            episodio(8, "s1", 1, madrid(12, 20)),
            pelicula(8, "m3", madrid(12, 22), 1800, { watched_status: 0, percent_complete: 25 }),
            // De madrugada: a las 3:30 media hora cuenta; a las 4:00 cinco minutos, no.
            episodio(8, "s2", 1, madrid(13, 3, 30), 1800),
            episodio(8, "s2", 2, madrid(14, 4), 300, { watched_status: 0 }),
            // Alguien sin vincular: se guarda, pero no tiene logros.
            pelicula(9, "m1", madrid(10, 21)),
        ]);
        await plexHistorial.sincronizar(G);
        plexLinks.setLink(G, "disc-8", "8", "ana");
        guildSettings.setSetting(G, "logros.notify_channel_id", "canal-logros");
    });

    test("horas, películas, episodios y series, y por días en hora de Madrid", () => {
        expect(plexHistorial.estadisticas(G, "8")).toEqual({
            horas: 9, // 34.500 s
            peliculas: 2,
            episodios: 6,
            series: 2,
            maratonHoras: 5, // día 10: 5 × 45 min + 2 h
            atracon: 5,
            noches: 1,
        });
        expect(plexHistorial.momento(madrid(11, 0, 30))).toEqual({ dia: "2026-07-11", hora: 0 });
    });

    test("lo desbloqueado de golpe (al importar el historial) sale en un solo mensaje que menciona a la persona", async () => {
        const [r] = await plexHistorial.actualizarLogros(guild);
        expect(r.desbloqueados.map((a) => a.id).sort()).toEqual(["plex_atracon_5", "plex_pelis_1"]);
        expect(canal.send).toHaveBeenCalledTimes(1);
        expect(anuncio(0)).toEqual({
            // Cada logro de Plex con su dificultad.
            content: expect.stringMatching(
                /^🎉 <@disc-8> desbloqueó logros:\n🏅 \*\*Se apagan las luces\*\* — 🟢 Fácil\n🏅 \*\*Atracón\*\* — 🟢 Fácil\n/,
            ),
            allowedMentions: { users: ["disc-8"] },
        });
        const horas = achievements.listUserAchievements(G, "disc-8").find((a) => a.id === "plex_horas_10");
        expect(horas).toMatchObject({ progress: 9, completed: false });
        // Sin nada nuevo, no se vuelve a anunciar.
        await plexHistorial.actualizarLogros(guild);
        expect(canal.send).toHaveBeenCalledTimes(1);
    });

    test("después, lo nuevo se anuncia igual", async () => {
        historial([pelicula(8, "m4", madrid(20, 21))]);
        await plexHistorial.sincronizarTodos(client);
        expect(canal.send).toHaveBeenCalledTimes(2);
        expect(anuncio(1).content).toMatch(
            /<@disc-8> desbloqueó logros:\n🏅 \*\*Palomitas en mano\*\* — 🟢 Fácil\nRecompensas ya cobradas/,
        );
        // Y se cobra solo, como los demás (el botón antiguo ya no paga).
        expect(achievements.claimAchievement(G, "disc-8", "plex_horas_10")).toMatchObject({
            ok: false,
            msg: "Ese logro ya fue reclamado.",
        });
        expect(
            db
                .prepare(
                    "SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND userId = 'disc-8' AND achievementId = 'plex_horas_10'",
                )
                .get(G).claimedAt,
        ).toEqual(expect.any(Number));
    });

    test("con la categoría plex desactivada no cuenta nada", async () => {
        guildSettings.setSetting(G, "logros.disabled_categories", "plex");
        plexLinks.setLink(G, "disc-9", "9", "luis");
        const r = await plexHistorial.actualizarLogros(guild);
        expect(r.find((x) => x.discordUserId === "disc-9").desbloqueados).toEqual([]);
        guildSettings.setSetting(G, "logros.disabled_categories", "");
        plexLinks.removeLink(G, "disc-9");
    });

    test("/paneladmin → Plex enseña el historial y lo sincroniza con un botón", async () => {
        expect(textoV2(buildPlexHome(G))).toMatch(/📼 Historial para los logros\n-# \*\*1[0-9]\*\* reproducciones · sincronizado <t:/);
        historial([]);
        const i = {
            customId: "paneladmin_plex_historial",
            guildId: G,
            guild,
            client,
            user: { tag: "admin" },
            deferReply: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
        };
        expect(await handlePlexButton(i)).toBe(true);
        expect(textoV2(i.editReply.mock.calls[0][0])).toMatch(
            /Historial sincronizado[\s\S]*\*\*0\*\* reproducciones nuevas · \*\*1[0-9]\*\* guardadas/,
        );
    });
});

test("hay 89 logros fijos de Plex (17 de la fase 1, 12 de anime y series terminadas, 51 por idioma, 7 sociales y 2 de racha), todos con su evento y dificultad", () => {
    const plex = achievements.CATALOG.filter((a) => a.category === "plex");
    expect(plex).toHaveLength(89);
    const { EVENTOS_FICHAS, EVENTOS_SOCIALES, EVENTO_DIAS_SEGUIDOS } = require("../src/systems/plexTrofeos");
    const plexIdiomas = require("../src/systems/plexIdiomas");
    const eventosIdioma = plexIdiomas.LOGROS.map(([, , modo, tipo]) => plexIdiomas.evento(tipo, modo));
    expect(new Set(plex.map((a) => a.event))).toEqual(
        new Set([
            ...Object.values(plexHistorial.EVENTOS),
            ...Object.values(EVENTOS_FICHAS),
            ...Object.values(EVENTOS_SOCIALES),
            EVENTO_DIAS_SEGUIDOS,
            ...eventosIdioma,
        ]),
    );
    expect(plex.every((a) => ["facil", "normal", "gordo"].includes(a.dificultad))).toBe(true);
    // Los ids, únicos en todo el catálogo; y los logros que no son de Plex siguen sin dificultad.
    expect(new Set(achievements.CATALOG.map((a) => a.id)).size).toBe(achievements.CATALOG.length);
    expect(achievements.CATALOG.filter((a) => a.category !== "plex").some((a) => a.dificultad)).toBe(false);
});
