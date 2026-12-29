// 🎯 Recomendaciones personales (#22): las semillas (lo más visto de los últimos meses), lo que se descarta (ya visto y ya
// disponible), el orden (lo que recomiendan más semillas), los casos sin vincular o sin historial, el pedido en Seerr y
// el panel con su 📥 por título. Seerr se simula: no se hace ninguna petición real.
const db = require("../src/core/db");
const plexLinks = require("../src/systems/plexLinks");
const seerrClient = require("../src/services/seerrClient");
const recomendaciones = require("../src/systems/recomendaciones");
const { pantallaRecomendaciones } = require("../src/paneles/recomendar");

const G = "g-recomendar";
const AHORA = Date.UTC(2026, 9, 8, 12);
const hace = (dias) => Math.floor((AHORA - dias * 86400000) / 1000);
let filaId = 5000;

function ver(user, { tipo = "episode", serie = null, titulo = "t", segundos = 3600, dias = 10 } = {}) {
    db.prepare(
        `INSERT INTO plex_reproducciones (guildId, id, tautulliUserId, tipo, rating_key, serie, titulo, inicio, segundos, visto)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    ).run(G, filaId++, String(user), tipo, `k${filaId}`, serie, titulo, hace(dias), segundos);
}

beforeAll(() => {
    plexLinks.setLink(G, "disc-ana", "1", "Ana");
});
beforeEach(() => {
    db.prepare("DELETE FROM plex_reproducciones WHERE guildId = ?").run(G);
});

const dependencias = (buscar, recomendar) => ({ buscar: jest.fn(buscar), recomendar: jest.fn(recomendar) });

describe("las semillas", () => {
    test("son lo más visto en los últimos meses, con las series agrupadas por serie", () => {
        ver("1", { serie: "Severance", titulo: "Ep 1", segundos: 2 * 3600 });
        ver("1", { serie: "Severance", titulo: "Ep 2", segundos: 2 * 3600 });
        ver("1", { tipo: "movie", titulo: "Dune", segundos: 3 * 3600 });
        ver("1", { tipo: "movie", titulo: "Vieja", segundos: 9 * 3600, dias: 400 }); // fuera de los últimos meses
        const s = recomendaciones.semillas(G, "1", { ahora: AHORA });
        expect(s).toEqual([
            { titulo: "Severance", tipo: "tv", segundos: 4 * 3600 },
            { titulo: "Dune", tipo: "movie", segundos: 3 * 3600 },
        ]);
    });
});

test("recomienda lo que recomiendan más semillas, y descarta lo ya visto y lo ya disponible", async () => {
    plexLinks.setLink(G, "disc-luis", "2", "Luis");
    ver("1", { tipo: "movie", titulo: "Dune", segundos: 3 * 3600 });
    ver("1", { serie: "Severance", titulo: "Ep 1", segundos: 2 * 3600 });
    ver("1", { tipo: "movie", titulo: "Blade Runner", segundos: 60 }); // visto: no se recomienda

    const deps = dependencias(
        async (_g, titulo) => ({ Dune: 1, Severance: 2 })[titulo] ?? null, // Blade Runner (la tercera semilla) no se encuentra en Seerr
        async (_g, tipo, tmdb) =>
            tmdb === 1
                ? [
                      { tmdbId: 10, mediaType: "movie", titulo: "Arrival", anyo: "2016", estadoCodigo: 1 },
                      { tmdbId: 20, mediaType: "tv", titulo: "Foundation", anyo: "2021", estadoCodigo: 1 },
                      { tmdbId: 40, mediaType: "movie", titulo: "Blade Runner", anyo: "1982", estadoCodigo: 1 },
                  ]
                : [
                      { tmdbId: 10, mediaType: "movie", titulo: "Arrival", anyo: "2016", estadoCodigo: 1 },
                      { tmdbId: 50, mediaType: "movie", titulo: "Ya en Plex", anyo: "2000", estadoCodigo: 5 },
                  ],
    );
    const r = await recomendaciones.generar(G, "disc-ana", deps, { ahora: AHORA });
    expect(r.ok).toBe(true);
    expect(r.sugerencias.map((s) => s.titulo)).toEqual(["Arrival", "Foundation"]);
    expect(r.sugerencias[0]).toMatchObject({ votos: 2, porque: ["Dune", "Severance"] });
    expect(deps.recomendar).toHaveBeenCalledWith(G, "movie", 1);
});

test("sin vincular a Plex, o sin historial, lo dice", async () => {
    const deps = dependencias(
        async () => 1,
        async () => [],
    );
    const sinVincular = await recomendaciones.generar(G, "disc-nadie", deps, { ahora: AHORA });
    expect(sinVincular).toMatchObject({ ok: false });
    expect(sinVincular.motivo).toMatch(/no está vinculada/);

    const sinHistorial = await recomendaciones.generar(G, "disc-ana", deps, { ahora: AHORA });
    expect(sinHistorial).toMatchObject({ ok: false });
    expect(sinHistorial.motivo).toMatch(/historial/);
});

test("pedir en Seerr lo hace a nombre de quien lo pide", async () => {
    const usuario = { id: 77 };
    jest.spyOn(seerrClient, "resolveSeerrUserByDiscordId").mockResolvedValue(usuario);
    const crear = jest.spyOn(seerrClient, "createRequest").mockResolvedValue({ id: 1 });
    const r = await recomendaciones.pedir(G, "disc-ana", "movie", 10);
    expect(r.ok).toBe(true);
    expect(crear).toHaveBeenCalledWith(G, { mediaType: "movie", tmdbId: 10, userId: 77 });
    jest.restoreAllMocks();
});

test("sin perfil de Seerr no se pide nada", async () => {
    jest.spyOn(seerrClient, "resolveSeerrUserByDiscordId").mockResolvedValue(null);
    const crear = jest.spyOn(seerrClient, "createRequest");
    const r = await recomendaciones.pedir(G, "disc-ana", "movie", 10);
    expect(r.ok).toBe(false);
    expect(crear).not.toHaveBeenCalled();
    jest.restoreAllMocks();
});

describe("cupo diario compartido con el Duende (#464)", () => {
    const seerrCupo = require("../src/systems/seerrCupo");
    const { DUENDE_SEERR_EXECUTORS } = require("../src/services/duende/herramientas/seerr");
    const U = "disc-cupo";
    const usados = () =>
        db.prepare("SELECT dayCount FROM action_limits WHERE guildId = ? AND scope = 'seerr_request' AND userId = ?").get(G, U)?.dayCount ??
        0;

    beforeEach(() => {
        db.prepare("DELETE FROM action_limits WHERE guildId = ? AND userId = ?").run(G, U);
        jest.spyOn(seerrClient, "getConfig").mockReturnValue({ dailyRequestLimit: 2 });
        jest.spyOn(seerrClient, "resolveSeerrUserByDiscordId").mockResolvedValue({ id: 77 });
    });
    afterEach(() => jest.restoreAllMocks());

    test("con el cupo agotado, 📥 no pide nada y dice cuándo se reinicia", async () => {
        const crear = jest.spyOn(seerrClient, "createRequest").mockResolvedValue({ id: 1 });
        expect((await recomendaciones.pedir(G, U, "movie", 1)).ok).toBe(true);
        expect((await recomendaciones.pedir(G, U, "movie", 2)).ok).toBe(true);
        const r = await recomendaciones.pedir(G, U, "movie", 3);
        expect(r.ok).toBe(false);
        expect(r.mensaje).toMatch(/se reinicia <t:\d+:R>/);
        expect(crear).toHaveBeenCalledTimes(2);
    });

    test("una petición fallida en Seerr no gasta cupo", async () => {
        jest.spyOn(seerrClient, "createRequest").mockRejectedValue(new Error("caído"));
        expect((await recomendaciones.pedir(G, U, "movie", 1)).ok).toBe(false);
        expect(usados()).toBe(0);
    });

    test("lo pedido con 📥 cuenta para el Duende y al revés", async () => {
        jest.spyOn(seerrClient, "createRequest").mockResolvedValue({ id: 1 });
        jest.spyOn(seerrClient, "getCachedSearchResult").mockReturnValue({ titulo: "X", estadoCodigo: 1 });
        jest.spyOn(require("../src/services/duende/herramientas/base"), "resolverSeerrUsuarioPorId").mockResolvedValue({
            id: 77,
            displayName: "Ana",
        });
        expect((await recomendaciones.pedir(G, U, "movie", 1)).ok).toBe(true);
        const duende = await DUENDE_SEERR_EXECUTORS.solicitar_contenido_seerr(
            { tmdbId: 2, mediaType: "movie" },
            { guildId: G, userId: U, channelId: "c" },
        );
        expect(duende.pedido).toBe(true);
        expect(usados()).toBe(2);
        expect(seerrCupo.comprobar(G, U).ok).toBe(false);
        expect((await recomendaciones.pedir(G, U, "movie", 3)).ok).toBe(false);
    });

    test("el cupo se reinicia a la medianoche UTC siguiente", () => {
        expect(seerrCupo.reinicio(Date.UTC(2026, 9, 13, 22, 30))).toBe(Date.UTC(2026, 9, 14) / 1000);
    });
});

test("el panel enseña cada sugerencia con su 📥", () => {
    const p = pantallaRecomendaciones({
        ok: true,
        sugerencias: [{ tmdbId: 10, mediaType: "movie", titulo: "Arrival", anyo: "2016", votos: 2, porque: ["Dune", "Severance"] }],
    });
    expect(p.embeds[0].data.description).toMatch(/\*\*Arrival\*\* \(2016\) · Película/);
    expect(p.components[0].components[0].data.custom_id).toBe("recomendar_pedir_movie_10");
    expect(pantallaRecomendaciones({ ok: false, motivo: "x", sugerencias: [] }).components).toEqual([]);
});

test("las sugerencias del grupo y las recomendaciones personales conservan sus textos, colores y botones", () => {
    const { pantallaSugerencias } = require("../src/paneles/cine");
    const titulo = "Una película con un título muy largo para cortar";
    const sugerencias = [
        { tmdbId: 10, mediaType: "movie", titulo, anyo: "2016", porque: ["Dune", "Severance", "Tercera"] },
        { tmdbId: 20, mediaType: "tv", titulo: "Serie", anyo: "", porque: ["Otra"] },
        { tmdbId: 30, mediaType: "otro", titulo: "Rara", anyo: "2020", porque: ["X"] },
    ];
    const grupo = pantallaSugerencias({ ok: true, personas: 1, sugerencias });
    expect(grupo.embeds[0].data.title).toBe("🎯 Para la sesión");
    expect(grupo.embeds[0].data.description).toContain("Porque visteis Dune, Severance");
    expect(grupo.embeds[0].data.description).toContain("**Rara** (2020) · Serie");
    expect(grupo.embeds[0].data.footer.text).toBe(
        "Calculado con 1 persona con Plex vinculado. Quien no lo tiene queda fuera. 📥 lo pide en Seerr a tu nombre.",
    );
    expect(grupo.components).toHaveLength(1);
    expect(grupo.components[0].components[0].data.label).toBe(`📥 ${titulo.slice(0, 29)}…`);
    expect(pantallaSugerencias({ ok: false, motivo: "x", sugerencias: [] }).embeds[0].data.color).toBe(0x9b59b6);
    expect(pantallaSugerencias({ ok: true, personas: 2, sugerencias: [] }).embeds[0].data.description).toBe(
        "No encuentro nada nuevo que no hayáis visto ya. 🤷",
    );

    const personal = pantallaRecomendaciones({ ok: true, sugerencias });
    expect(personal.embeds[0].data.title).toBe("🎯 Para ti");
    expect(personal.embeds[0].data.description).toContain("Porque viste Dune, Severance");
    expect(personal.embeds[0].data.description).toContain("**Rara** (2020) · otro");
    expect(personal.embeds[0].data.footer.text).toBe(
        "Lo que ya has visto o ya está en Plex no sale. 📥 lo pide en Seerr; ➕ lo apunta en tu lista de «quiero ver».",
    );
    expect(personal.components).toHaveLength(2);
    expect(personal.components[0].components[0].data.label).toBe(`📥 ${titulo}`);
    expect(personal.components[1].components.map((b) => b.data.custom_id)).toEqual([
        "recomendar_quiero_movie_10",
        "recomendar_quiero_tv_20",
        "recomendar_quiero_otro_30",
    ]);
    expect(pantallaRecomendaciones({ ok: false, motivo: "x", sugerencias: [] }).embeds[0].data.color).toBe(0x95a5a6);
    expect(pantallaRecomendaciones({ ok: true, sugerencias: [] }).embeds[0].data.description).toBe(
        "Con lo que has visto no hay nada nuevo que recomendarte ahora mismo. 🤷",
    );
});
