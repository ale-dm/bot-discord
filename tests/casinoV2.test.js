// 🎰 /casino en Components V2 (#1005): todas las pantallas usan el adaptador común, respetan los límites de Discord
// (40 componentes y 4.000 caracteres), los botones de mensajes antiguos en embed convierten el mensaje y el ranking de
// casino de /perfil sigue en embed y sin quien ya no está en el servidor.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const casino = require("../src/paneles/casino");
const misJugadas = require("../src/paneles/misJugadas");
const juegosPanel = require("../src/paneles/juegos");
const retosPanel = require("../src/paneles/retos");
const ligaPanel = require("../src/paneles/liga");
const combinadaPanel = require("../src/paneles/combinada");
const juegos = require("../src/commands/juegos/juegos");
const rankings = require("../src/paneles/perfil/rankings");
const banco = require("../src/perfil/dinero");
const { FLAG_V2, aV2, interaccionV2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, titulo, selects } = require("./helpers/v2");

const G = "g-casino-v2";
let n = 0;
const nuevo = (prefijo, efectivo = 1000) => {
    const id = `${prefijo}-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};

function comprobarV2(payload, nombre) {
    expect({ nombre, flags: payload.flags & FLAG_V2 }).toEqual({ nombre, flags: FLAG_V2 });
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const primero = payload.components[0].toJSON();
    expect({ nombre, tipo: primero.type }).toEqual({ nombre, tipo: 17 });
}

beforeEach(() => {
    guildSettings.setSetting(G, "casino.global_cooldown_sec", 0);
    guildSettings.setSetting(G, "casino.daily_limit", 0);
});

test("las pantallas principales de /casino salen en V2 con un contenedor y dentro de los límites", () => {
    const u = nuevo("pant");
    const p = db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, 'A', 'B', ?, 'abierto', 'laliga', 2, 3, 4)",
    );
    const futuro = new Date(Date.now() + 86400000).toISOString();
    p.run(`cam-${n}-a`, futuro);
    p.run(`cam-${n}-b`, futuro);
    const pantallas = [
        ["home", casino.buildHome(u, G)],
        ["stats", casino.buildStats(u, u)],
        ["stats juego", casino.buildStats(u, u, "ruleta")],
        ["historial", casino.buildHistorial(u)],
        ["ranking", casino.buildRanking()],
        ["pick tragaperras", casino.buildPickApuesta(u, "tragaperras", "\n\n🏆 Jackpot actual: **10.000** monedas")],
        ["pick blackjack", casino.buildPickApuesta(u, "blackjack")],
        ["jackpots", casino.buildJackpots()],
        ["ppt", casino.buildPickJugadaPpt(u, 100)],
        ["ruleta", casino.buildPickRuleta(u)],
        ["docenas", casino.buildPickDocenas(u)],
        ["rango número", casino.buildPickRangoNumero(u)],
        ["calle", casino.buildPickCalle(u)],
        ["número ruleta", casino.buildPickNumeroRuleta(u, 1)],
        ["monto ruleta", casino.buildPickMontoRuleta(u, "color", "rojo")],
        ["autoexclusión", casino.buildAutoexclusion(u)],
        ["mis jugadas", misJugadas.buildMisJugadas(u, "activas")],
        ["mis jugadas resueltas", misJugadas.buildMisJugadas(u, "historial")],
        ["stats juegos", juegosPanel.buildStatsJuegos(u, u)],
        ["retos", retosPanel.buildRetos(u)],
        ["bloqueos", retosPanel.buildBloqueos(u)],
        ["elegir partido", retosPanel.buildElegirPartido([])],
        ["elegir juego", retosPanel.buildElegirJuego()],
        ["elegir rival", retosPanel.buildElegirRival("d_ppt", "Elige")],
        ["liga", ligaPanel.pantallaLiga(G, u, Date.now())],
        ["combinada", combinadaPanel.pantallaCombinada(u)],
    ];
    for (const [nombre, payload] of pantallas) comprobarV2(payload, nombre);
});

test("con historial, ranking y listas de apuestas llenos no se superan los 40 componentes ni los 4.000 caracteres", () => {
    const u = nuevo("lleno", 100000);
    const largo = "Equipo ".repeat(25);
    // Historial: muchas partidas.
    const partida = db.prepare(
        "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 10, ?, '{}')",
    );
    for (let i = 0; i < 40; i++) partida.run(u, `2026-10-${String((i % 28) + 1).padStart(2, "0")}T10:00:00.000Z`, i % 2 ? 20 : -10);
    // Ranking: 12 personas con nombres largos y 5 partidas cada una, más partidas del que mira.
    const usuario = db.prepare("INSERT OR IGNORE INTO usuarios (id, nombre) VALUES (?, ?)");
    const partidaRanking = db.prepare(
        "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', '2026-10-01T10:00:00.000Z', 10, ?, '{}')",
    );
    for (let i = 0; i < 12; i++) {
        const id = `r-lleno-${i}`;
        usuario.run(id, `${largo} ${i}`);
        for (let j = 0; j < 5; j++) partidaRanking.run(id, 100 - i);
    }
    usuario.run(u, `${largo} yo`);
    for (let j = 0; j < 5; j++) partidaRanking.run(u, 500);

    // Listas de apuestas: 60 pendientes largas y cancelables (menú paginado a 25 opciones).
    const futuro = new Date(Date.now() + 86400000).toISOString();
    const partido = db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'laliga', 2, 3, 4)",
    );
    const apuesta = db.prepare("INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota) VALUES (?, ?, 'home', 10, 2)");
    for (let i = 0; i < 60; i++) {
        const matchId = `lleno-m-${i}`;
        partido.run(matchId, `${largo} ${i}`, `${largo} visita`, futuro);
        apuesta.run(u, matchId);
    }

    for (const [nombre, payload] of [
        ["historial lleno", casino.buildHistorial(u)],
        ["ranking lleno", casino.buildRanking(u)],
        ["mis jugadas llenas", misJugadas.buildMisJugadas(u, "activas")],
    ]) {
        comprobarV2(payload, nombre);
    }
    const panel = misJugadas.buildMisJugadas(u, "activas");
    const menu = selects(panel).find((c) => c.custom_id === `misapuestas_cancelarsel_${u}`);
    expect(menu.options).toHaveLength(25);
});

test("un botón, un select y un modal de un mensaje antiguo en embed funcionan y convierten el mensaje o responden en V2", async () => {
    const u = nuevo("viejo", 1000);
    const viejo = { embeds: [{ data: { title: "Panel antiguo" } }], components: [] };
    const boton = (customId, extra = {}) => ({
        customId,
        guildId: G,
        guild: { id: G },
        user: { id: u, username: u, tag: u },
        message: { id: "viejo", embeds: viejo.embeds, interaction: { user: { id: u } } },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    });

    const botonViejo = boton("juegos_casino");
    await juegos.handleButton(null, botonViejo);
    expect(botonViejo.update).toHaveBeenCalled();
    const trasBoton = botonViejo.update.mock.calls[0][0];
    comprobarV2(trasBoton, "botón antiguo");
    expect(titulo(trasBoton)).toBe("🎰 Casino — Tu resumen");

    const selectViejo = boton("casino_ruleta_numero_sel", { values: ["17"] });
    await juegos.handleSelect(null, selectViejo);
    const trasSelect = selectViejo.update.mock.calls[0][0];
    comprobarV2(trasSelect, "select antiguo");
    expect(texto(trasSelect)).toContain("Número: **17**");

    db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, 500, 0)").run(`banco-${u}`);
    const modalViejo = {
        customId: "dinero_modal_sacar_casino_pick_blackjack",
        guildId: G,
        guild: { id: G },
        user: { id: `banco-${u}`, username: u, tag: u },
        message: { id: "viejo", embeds: viejo.embeds },
        isFromMessage: () => true,
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "100" },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
    await banco.handleModal(null, modalViejo);
    expect(modalViejo.update).toHaveBeenCalled();
    const trasModal = modalViejo.update.mock.calls[0][0];
    comprobarV2(trasModal, "modal antiguo");
    expect(titulo(trasModal)).toMatch(/Blackjack — Elige tu apuesta/);
});

test("los errores que sustituyen el panel se muestran dentro del panel V2, sin volver a content ni a embed", () => {
    const legado = aV2({ content: "❌ Error procesando la partida" });
    comprobarV2(legado, "error suelto");
    expect(texto(legado)).toContain("❌ Error procesando la partida");

    const update = jest.fn(async () => {});
    const i = interaccionV2({
        user: { id: "u" },
        guildId: G,
        options: { getString: () => null, getInteger: () => null },
        update,
        reply: jest.fn(async () => {}),
    });
    return i.update({ content: "❌ Error dentro del panel", embeds: [], components: [] }).then(() => {
        comprobarV2(update.mock.calls[0][0], "update error");
        expect(texto(update.mock.calls[0][0])).toContain("❌ Error dentro del panel");
    });
});

test("el ranking de casino de /perfil sigue en embed y sin quien ya no está en el servidor", async () => {
    const g = `g-perfil-casino-${++n}`;
    const usuarios = db.prepare("INSERT INTO usuarios (id, nombre) VALUES (?, ?)");
    const partida = db.prepare(
        "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', '2026-10-01T10:00:00.000Z', 10, ?, '{}')",
    );
    usuarios.run("ido", "Ido Casino");
    usuarios.run("sigue", "Sigue Casino");
    for (let i = 0; i < 5; i++) {
        partida.run("ido", 1000);
        partida.run("sigue", 100);
    }
    const guild = {
        id: g,
        name: "Servidor",
        memberCount: 1,
        members: { cache: new Map([["sigue", { id: "sigue" }]]), fetch: jest.fn(async () => new Map()) },
        iconURL: () => null,
    };
    const payload = await rankings.buildRankings(guild, "sigue", "sigue", "casino", 0);
    expect(payload.flags & FLAG_V2).toBe(0);
    expect(payload.embeds).toHaveLength(1);
    const embed = payload.embeds[0].data;
    expect(embed.title).toBe("🏆 Ranking del Casino");
    expect(embed.description).not.toContain("Ido Casino");
    expect(embed.description).toContain("Sigue Casino");
});
