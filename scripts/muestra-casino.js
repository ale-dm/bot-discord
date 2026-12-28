// 📸 Muestras de /casino con datos inventados (#1016): pinta HTML (y PNG con resvg) a partir de los payloads
// reales de los paneles, sin conectar con Discord ni usar APIs. Uso:
//   node scripts/muestra-casino.js /ruta/temporal/fuera-del-repo
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { GifReader } = require("omggif");

const outDir = process.argv[2] && path.resolve(process.argv[2]);
if (!outDir) {
    console.error("Uso: node scripts/muestra-casino.js <carpeta-temporal-fuera-del-repo>");
    process.exit(1);
}
const root = path.resolve(__dirname, "..");
if (outDir === root || outDir.startsWith(root + path.sep)) {
    console.error("La salida tiene que quedar fuera del repositorio.");
    process.exit(1);
}
const logsDir = path.join(outDir, "logs");
const dataDir = path.join(outDir, "data");
fs.mkdirSync(logsDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });
process.env.DB_PATH = ":memory:";
process.env.LOG_DIR = logsDir;
process.env.DATA_DIR = dataDir;
process.env.LOG_CONSOLE_LEVEL = "off";
process.env.LOG_LEVEL = "error";

const { MessageFlags } = require("discord.js");
const { Resvg } = require("@resvg/resvg-js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const bingo = require("../src/systems/bingo");
const mesas = require("../src/systems/poker/mesas");
const carreras = require("../src/systems/carreras");
const torneos = require("../src/systems/torneos");
const retos = require("../src/systems/retos");
const autoexclusion = require("../src/systems/casinoAutoexclusion");

// La lista de ⚽ Apuestas pide partidos a la API: aquí se simula para que no salga de la máquina.
const oddsApi = require("../src/services/oddsApi");
let oddsRespuesta = [{ id: "muestra-1" }];
oddsApi.sincronizarPartidos = async () => {
    if (oddsRespuesta instanceof Error) throw oddsRespuesta;
    return oddsRespuesta;
};

const casino = require("../src/paneles/casino");
const { buildSalas } = require("../src/paneles/casinoSalas");
const { modalAbrirMesa, mensajeMesa, vistaMesa, mensajeCartas, vistaPrivada } = require("../src/paneles/poker");
const { buildMisJugadas } = require("../src/paneles/misJugadas");
const { buildStatsJuegos } = require("../src/paneles/juegos");
const {
    buildRetos,
    buildBloqueos,
    buildElegirPartido,
    buildElegirLado,
    buildElegirJuego,
    buildElegirRival,
    mensajeReto,
    vistaManoBlackjack,
    elegirGanadoraPorra,
    elegirRivalCaraACara,
    vistaCaraACara,
} = require("../src/paneles/retos");
const bloqueosRetos = require("../src/systems/retos/bloqueos");
const jugadasSistema = require("../src/systems/apuestas/misJugadas");
const apostarSistema = require("../src/systems/apuestas/apostar");
const repetir = require("../src/juegos/apuestas/repetir");
const juegos = require("../src/commands/juegos/juegos");
const pokerCmd = require("../src/commands/juegos/poker");
const apuestas = require("../src/juegos/apuestas/apuestas");
const quinielaJuego = require("../src/juegos/apuestas/quiniela");
const combinadas = require("../src/systems/apuestas/combinadas");
const exchangeSistema = require("../src/systems/apuestas/exchange");
const { pantallaCombinada } = require("../src/paneles/combinada");
const { vistaLibro, vistaMias, confirmarPublicar, confirmarCasar } = require("../src/paneles/exchange");
const { pantallaLiga } = require("../src/paneles/liga");
const blackjack = require("../src/juegos/casino/blackjack");
const bj = require("../src/systems/blackjack");
const ruletaJuego = require("../src/juegos/casino/ruleta");
const ruletaImagen = require("../src/juegos/casino/ruletaImagen");
const ruletaDibujo = require("../src/juegos/casino/ruletaDibujo");
const tragaperrasJuego = require("../src/juegos/casino/tragaperras");
const tragaperrasSistema = require("../src/systems/casino/tragaperras");
const tragaperrasImagen = require("../src/juegos/casino/tragaperrasImagen");
const casinoTx = require("../src/systems/casinoTransactions");
const adivinarJuego = require("../src/juegos/casino/adivinar");
const rascaJuego = require("../src/juegos/casino/rasca");
const pptJuego = require("../src/juegos/casino/ppt");
const pptSerieJuego = require("../src/juegos/casino/pptSerie");
const pptSerieSistema = require("../src/systems/casino/pptSerie");
const dobleJuego = require("../src/juegos/casino/dobleONada");
const dobleSistema = require("../src/systems/casino/dobleONada");
const { FUENTES, FUENTE } = require("../src/systems/casino/dibujo");
const bingoCmd = require("../src/commands/juegos/bingo");
const enviosBingo = require("../src/discord/envios/bingo");
const enviosCarreras = require("../src/discord/envios/carreras");
const { mensajeSala, mensajeCarton, vistaSala, vistaCarton } = require("../src/paneles/bingo");
const { mensajeCarrera, vistaEscena } = require("../src/paneles/carrera");
const bingoDibujo = require("../src/paneles/bingoDibujo");
const carreraDibujo = require("../src/paneles/carreraDibujo");
const { conImagen } = require("../src/paneles/v2");
const enviosPoker = require("../src/discord/envios/poker");
const enviosTorneos = require("../src/discord/envios/torneos");
const pokerDibujo = require("../src/paneles/pokerDibujo");
const { mensajeTorneo, vistaTorneo } = require("../src/paneles/torneo");
const torneoDibujo = require("../src/paneles/torneoDibujo");
const manoPoker = require("../src/systems/poker/mano");

const AHORA = Date.now();
const MIN = 60 * 1000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

function usuario(id, nombre, efectivo = 5000) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, 2500, id);
    db.prepare("INSERT OR REPLACE INTO usuarios (id, nombre) VALUES (?, ?)").run(id, nombre);
    return id;
}

function interaccion(id, extra = {}) {
    const payloads = [];
    const i = {
        guildId: extra.guildId || "g-muestra",
        channelId: extra.channelId || "c-muestra",
        user: { id, username: id, tag: id },
        message: { id: `panel-${id}`, interaction: { user: { id } } },
        memberPermissions: { has: () => false },
        options: {
            getString: () => null,
            getInteger: () => null,
            getUser: () => null,
            getBoolean: () => null,
        },
        isButton: () => Boolean(extra.customId),
        reply: async (payload) => {
            payloads.push(payload);
            return { resource: { message: { id: `msg-${payloads.length}` } } };
        },
        update: async (payload) => {
            payloads.push(payload);
        },
        deferReply: async () => {},
        deferUpdate: async () => {},
        editReply: async (payload) => {
            payloads.push(payload);
        },
        followUp: async (payload) => {
            payloads.push(payload);
            return { id: `follow-${payloads.length}` };
        },
        fetchReply: async () => ({ id: `msg-${payloads.length}` }),
        showModal: async (modal) => {
            payloads.push(modal);
        },
        payloads,
        ...extra,
    };
    return i;
}

function pintarSalasConDatos() {
    const g = "g-salas-llenas";
    usuario("b1", "Ana", 1000);
    usuario("b2", "Luis", 1000);
    usuario("b3", "Eva", 1000);
    guildSettings.setSetting(g, "bingo.entrada", 200);
    const partida = bingo.abrir({ guildId: g, channelId: "bingo", userId: "b1" }).partida;
    bingo.entrar(partida.id, "b2");
    bingo.entrar(partida.id, "b3");
    usuario("p1", "Ana", 5000);
    usuario("p2", "Luis", 5000);
    const mesa = mesas.abrir({ guildId: g, channelId: "poker", userId: "p1", compra: 2000 }).mesa;
    mesas.sentarse(mesa.id, "p2", 2000);
    const salida = Math.floor(Date.now() / 900000) * 900000 + 900000;
    carreras.asegurarAbierta(g, "carreras", { ahora: salida - 6 * MIN, azar: () => 0.5 });
    usuario("t1", "Ana", 1000);
    usuario("t2", "Luis", 1000);
    const torneo = torneos.crear({ guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1 }).torneo;
    torneos.inscribir(torneo.id, "t1");
    torneos.inscribir(torneo.id, "t2");
    torneos.avanzar(torneo.id, torneo.empieza);
    return buildSalas(g);
}

function llenarDatosDeAna() {
    const u = usuario("ana", "Ana", 5000);
    usuario("luis", "Luis", 4000);
    const futuro = new Date(AHORA + DIA).toISOString();
    const pasado = new Date(AHORA - DIA).toISOString();
    const partido = db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, ?, 'laliga', ?, ?, ?)",
    );
    partido.run("muestra-p1", "Betis", "Sevilla", futuro, "abierto", 2.1, 3.4, 3.2);
    partido.run("muestra-p2", "Celta", "Alavés", new Date(AHORA + 2 * DIA).toISOString(), "abierto", 2.0, 3.0, 4.0);
    partido.run("muestra-p3", "Real Madrid", "Barcelona", new Date(AHORA + 3 * DIA).toISOString(), "abierto", 1.8, 3.8, 4.2);
    partido.run("muestra-r1", "Osasuna", "Girona", pasado, "finalizado", 2.4, 3.2, 2.9);
    const apuesta = db.prepare(
        "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, premio) VALUES (?, ?, ?, ?, ?, ?)",
    );
    apuesta.run(u, "muestra-p1", "home", 200, 2.1, null);
    apuesta.run(u, "muestra-p2", "away", 150, 4.0, null);
    apuesta.run(u, "muestra-p3", "home", 300, 1.8, null);
    apuesta.run(u, "muestra-r1", "home", 100, 2.4, 240);
    const q = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('laliga', 'Jornada 18', 'abierta', ?)")
        .run(pasado).lastInsertRowid;
    db.prepare(
        "INSERT INTO quiniela_partidos (quiniela_id, match_id, orden, home_team, away_team, start_time, resultado_final) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(q, "muestra-q1", 1, "Betis", "Sevilla", pasado, "home");
    db.prepare(
        "INSERT INTO quiniela_partidos (quiniela_id, match_id, orden, home_team, away_team, start_time, resultado_final) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(q, "muestra-q2", 2, "Celta", "Alavés", futuro, null);
    db.prepare("INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, creada_en) VALUES (?, ?, ?, ?, ?)").run(
        q,
        u,
        "1X",
        100,
        pasado,
    );
    const casinoFila = db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, ?, ?, ?, ?, '{}')");
    for (const [juego, resultado] of [
        ["blackjack", 200],
        ["ruleta", -100],
        ["tragaperras", 450],
        ["ppt", -50],
        ["rasca", 100],
    ]) {
        for (let n = 0; n < 3; n++) casinoFila.run(u, juego, new Date(AHORA - (n + 1) * HORA).toISOString(), 100, resultado);
    }
    db.prepare(
        "INSERT INTO poker_stats (userId, manos, ganadas, fichas_ganadas) VALUES (?, 12, 7, 1450) ON CONFLICT(userId) DO UPDATE SET manos = 12, ganadas = 7, fichas_ganadas = 1450",
    ).run(u);
}

function prepararApuestas() {
    const u = usuario("ana", "Ana", 5000);
    const futuro = new Date(AHORA + DIA).toISOString();
    const insertar = db.prepare(
        "INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', ?, ?, ?, ?)",
    );
    insertar.run("muestra-a1", "Real Betis", "Sevilla FC", futuro, "laliga", 2.05, 3.4, 3.6);
    insertar.run("muestra-a2", "Celta", "Alavés", new Date(AHORA + 2 * DIA).toISOString(), "laliga", 2.0, 3.1, 4.0);
    insertar.run("muestra-a3", "Athletic", "Real Sociedad", new Date(AHORA + 2 * DIA).toISOString(), "laliga", 2.2, 3.2, 3.3);
    insertar.run("muestra-a4", "Valencia", "Getafe", new Date(AHORA + 3 * DIA).toISOString(), "laliga", 1.9, 3.3, 4.1);
    const rico = db.prepare(
        `INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte,
            cuota_home, cuota_draw, cuota_away, cuota_mas, cuota_menos, total_linea, cuota_ambos_si, cuota_ambos_no,
            cuota_dc_1x, cuota_dc_12, cuota_dc_x2)
         VALUES (?, ?, ?, ?, 'abierto', 'laliga', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    rico.run(
        "muestra-a5",
        "Real Madrid",
        "Barcelona",
        new Date(AHORA + 2 * DIA).toISOString(),
        1.85,
        3.9,
        4.2,
        1.7,
        2.2,
        2.5,
        1.65,
        2.25,
        1.25,
        1.3,
        1.9,
    );
    insertar.run("muestra-cerrado", "Villarreal", "Betis", new Date(AHORA - HORA).toISOString(), "laliga", 2.3, 3.2, 3.1);
    const mundial = "Selección de los Países Bajos ".repeat(5);
    insertar.run(
        "muestra-largo-m",
        `${mundial} local`,
        `${mundial} visitante`,
        new Date(AHORA + 3 * DIA).toISOString(),
        "mundial",
        2.4,
        3.1,
        3.0,
    );
    for (let k = 1; k < 5; k++) {
        insertar.run(
            `muestra-largo-m-${k}`,
            `${mundial} ${k}`,
            `${mundial} visita ${k}`,
            new Date(AHORA + (3 + k) * DIA).toISOString(),
            "mundial",
            Number((2.1 + k / 10).toFixed(2)),
            3.1,
            3.4,
        );
    }
    insertar.run("muestra-ex1", "Betis", "Sevilla", new Date(AHORA + DIA).toISOString(), "laliga", 2.1, 3.3, 3.6);
    insertar.run("muestra-ex2", "Celta", "Alavés", new Date(AHORA + DIA).toISOString(), "laliga", 2.1, 3.3, 3.6);
    return u;
}

async function escenaApuestas() {
    const u = prepararApuestas();
    const i = interaccion(u, { guildId: "g-apuestas", channelId: "apuestas" });
    await apuestas.run(null, i, 1, "laliga");
    return i.payloads.at(-1);
}

async function escenaApuestasPagina(page) {
    const i = interaccion("ana", { guildId: "g-apuestas", channelId: "apuestas" });
    await apuestas.run(null, i, page, "laliga");
    return i.payloads.at(-1);
}

async function escenaApuestasDe(deporte, page = 1) {
    const i = interaccion("ana", { guildId: "g-apuestas", channelId: "apuestas" });
    await apuestas.run(null, i, page, deporte);
    return i.payloads.at(-1);
}

async function escenaApuestasSinApi(respuesta) {
    const antes = oddsRespuesta;
    oddsRespuesta = respuesta;
    try {
        const i = interaccion("ana", { guildId: "g-apuestas", channelId: "apuestas" });
        await apuestas.run(null, i, 1, "laliga");
        return i.payloads.at(-1);
    } finally {
        oddsRespuesta = antes;
    }
}

async function escenaPartido(matchId) {
    const i = interaccion("ana", { customId: `apuestas_partido_${matchId}` });
    await apuestas.handleButton(null, i);
    return i.payloads.at(-1);
}

async function escenaApuestaConfirmada() {
    const i = interaccion("ana", {
        customId: "apuestas_modal_home_muestra-a1",
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "100" },
    });
    await apuestas.handleModal(null, i);
    return i.payloads.at(-1);
}

function escenaCombinada(userId, matchIds, { cantidades = 2 } = {}) {
    combinadas.vaciar(userId);
    for (const id of matchIds.slice(0, cantidades)) combinadas.sumar(userId, id, id.includes("larga") ? "home" : "home");
    return pantallaCombinada(userId);
}

function escenaCombinadaLarga() {
    const u = usuario("muestra-comb-larga", "Combinada larga", 5000);
    const largo = "Equipo ".repeat(15);
    for (let k = 0; k < 5; k++) {
        const id = `muestra-comb-larga-${k}`;
        db.prepare(
            "INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'copa_rey', 2, 3, 4)",
        ).run(id, `${largo} ${k}`, `${largo} visita ${k}`, new Date(AHORA + 3 * DIA).toISOString());
    }
    return escenaCombinada(
        u,
        Array.from({ length: 5 }, (_, k) => `muestra-comb-larga-${k}`),
        { cantidades: 5 },
    );
}

function escenasCombinadaBase() {
    const u = usuario("muestra-comb", "Combinada", 5000);
    const vacia = pantallaCombinada(usuario("muestra-comb-vacia", "Vacía", 5000));
    const conPatas = escenaCombinada(u, ["muestra-a1", "muestra-a2"], { cantidades: 2 });
    return { vacia, conPatas };
}

function prepararExchange() {
    usuario("luis", "Luis", 200000);
    const u = usuario("ana", "Ana", 200000);
    const m1 = db.prepare("SELECT * FROM apuestas_partidos WHERE match_id = 'muestra-ex1'").get();
    const m2 = db.prepare("SELECT * FROM apuestas_partidos WHERE match_id = 'muestra-ex2'").get();
    exchangeSistema.publicar({ userId: "luis", matchId: m1.match_id, eleccion: "home", cuota: 1.9, cantidad: 300 });
    exchangeSistema.publicar({ userId: u, matchId: m1.match_id, eleccion: "draw", cuota: 3.4, cantidad: 200 });
    exchangeSistema.publicar({ userId: u, matchId: m2.match_id, eleccion: "away", cuota: 3.6, cantidad: 150 });
    return { m1, m2, u };
}

function escenaExchangeLarga() {
    const u = usuario("muestra-ex-larga", "Exchange larga", 2_000_000);
    const largo = "Equipo de la copa ".repeat(6);
    for (let k = 0; k < 10; k++) {
        const id = `muestra-ex-larga-${k}`;
        db.prepare(
            "INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'copa_rey', 2, 3, 4)",
        ).run(id, `${largo} ${k}`, `${largo} visita ${k}`, new Date(AHORA + 3 * DIA).toISOString());
        exchangeSistema.publicar({ userId: u, matchId: id, eleccion: "home", cuota: 2, cantidad: 5000 });
    }
    return vistaMias(u, "✅ aviso de la última orden ".repeat(4));
}

function escenasExchange() {
    const { m1, m2, u } = prepararExchange();
    const plan = exchangeSistema.previsualizar({
        userId: "ana",
        matchId: m1.match_id,
        eleccion: "home",
        cuotaMax: 2.0,
        cantidad: 150,
    });
    return {
        libro: vistaLibro(m1),
        libroVacio: vistaLibro({ ...m2, match_id: "muestra-ex-vacio" }),
        publicar: confirmarPublicar(m1, "home", 2.5, 200),
        casar: confirmarCasar(m1, "home", 2.0, 150, plan),
        mias: vistaMias(u),
        miasVacio: vistaMias("muestra-sin-ordenes"),
        miasLarga: escenaExchangeLarga(),
    };
}

function prepararQuinielaMuestras() {
    const u = usuario("ana", "Ana", 5000);
    usuario("luis", "Luis", 200000);
    const futuro = (dias) => new Date(AHORA + dias * DIA).toISOString();
    // Jornada abierta para las muestras (la de llenarDatosDeAna ya empezó).
    const id = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('laliga', 'Jornada 19', 'abierta', ?)")
        .run(new Date(AHORA - DIA).toISOString()).lastInsertRowid;
    const insertar = db.prepare(
        "INSERT INTO quiniela_partidos (quiniela_id, match_id, orden, home_team, away_team, start_time) VALUES (?, ?, ?, ?, ?, ?)",
    );
    insertar.run(id, "muestra-a1", 1, "Real Betis", "Sevilla FC", futuro(2));
    insertar.run(id, "muestra-a5", 2, "Real Madrid", "Barcelona", futuro(3));
    insertar.run(id, "muestra-a3", 3, "Athletic", "Real Sociedad", futuro(4));
    db.prepare("INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, creada_en) VALUES (?, ?, '1X', 100, ?)").run(
        id,
        u,
        new Date(AHORA - DIA).toISOString(),
    );
    // Jornada cerrada (el primer partido ya empezó) para ver el estado cerrado.
    const cerrada = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('eurocopa', 'Jornada 7', 'abierta', ?)")
        .run(new Date(AHORA - 2 * DIA).toISOString()).lastInsertRowid;
    insertar.run(cerrada, "muestra-cerrada-1", 1, "Italia", "España", new Date(AHORA - HORA).toISOString());
    // Jornada larga (10 partidos) con nombres largos, para los límites.
    const larga = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('premier', 'Jornada larga', 'abierta', ?)")
        .run(new Date(AHORA - 2 * DIA).toISOString()).lastInsertRowid;
    const largo = "Equipo de la Premier League ".repeat(3);
    for (let k = 0; k < 10; k++) {
        insertar.run(larga, `muestra-larga-q-${k}`, k + 1, `${largo} ${k}`, `${largo} visita ${k}`, futuro(2 + k));
    }
    return { id: Number(id), cerrada: Number(cerrada), larga: Number(larga) };
}

async function escenaQuiniela(userId, deporte = null, extra = {}) {
    const i = interaccion(userId, extra);
    await quinielaJuego.run(null, i, deporte);
    return i.payloads.at(-1);
}

async function escenaEditorQuiniela(userId, quinielaId, picks = []) {
    const abrir = interaccion(userId, { customId: `quiniela_apostar_${quinielaId}` });
    await quinielaJuego.handleButton(null, abrir);
    let payload = abrir.payloads.at(-1);
    for (const pick of picks) {
        const i = interaccion(userId, { customId: `quiniela_pick_${quinielaId}_${pick}` });
        await quinielaJuego.handleButton(null, i);
        payload = i.payloads.at(-1);
    }
    return payload;
}

async function escenaConfirmarQuiniela(userId, quinielaId, pronosticos, cantidad) {
    const i = interaccion(userId, {
        customId: `quiniela_modal_confirmar_${quinielaId}`,
        fields: { getStringSelectValues: () => null, getTextInputValue: (k) => (k === "pronosticos" ? pronosticos : cantidad) },
    });
    await quinielaJuego.handleModal(null, i);
    return i.payloads.at(-1);
}

async function escenaPartida() {
    usuario("ana", "Ana", 5000);
    const original = Math.random;
    // Baraja fija para que la captura sea estable.
    let semilla = 7;
    Math.random = () => {
        semilla = (semilla * 16807) % 2147483647;
        return (semilla - 1) / 2147483646;
    };
    try {
        const i = interaccion("ana", {
            guildId: "g-partida",
            channelId: "juegos",
            options: { getInteger: (nombre) => (nombre === "apuesta" ? 100 : null), getString: () => null },
        });
        await blackjack.run(null, i);
        return i.payloads.at(-1);
    } finally {
        Math.random = original;
    }
}

async function escenaBotonBingo() {
    const g = "g-bingo-muestra";
    usuario("u-bingo", "Ana", 1000);
    const i = interaccion("u-bingo", { guildId: g, channelId: "bingo", customId: "juegos_sala_bingo" });
    await juegos.handleButton(null, i);
    return i.payloads.at(-1);
}

async function escenaBotonPoker() {
    const g = "g-poker-muestra";
    usuario("u-poker", "Ana", 5000);
    const i = interaccion("u-poker", {
        guildId: g,
        channelId: "poker",
        customId: "poker_modal_abrir",
        fields: { getTextInputValue: () => "2000" },
    });
    await pokerCmd.handleModal(null, i);
    return i.payloads.at(-1);
}

async function escenaBotonPokerVer() {
    const g = "g-poker-ver-muestra";
    usuario("u-poker-ver", "Ana", 5000);
    const m = mesas.abrir({ guildId: g, channelId: "poker", userId: "u-poker-ver", compra: 2000 }).mesa;
    mesas.guardarMensaje(m.id, "msg-mesa-muestra");
    const i = interaccion("u-poker-ver", { guildId: g, channelId: "otro", customId: "juegos_sala_poker" });
    await juegos.handleButton(null, i);
    return i.payloads.at(-1);
}

async function escenaBotonCarreras() {
    const g = "g-carreras-muestra";
    usuario("u-carreras", "Ana", 1000);
    const salida = Math.floor(Date.now() / 900000) * 900000 + 900000;
    carreras.asegurarAbierta(g, "carreras", { ahora: salida - 6 * MIN, azar: () => 0.5 });
    const i = interaccion("u-carreras", { guildId: g, channelId: "carreras", customId: "juegos_sala_carreras" });
    await juegos.handleButton(null, i);
    return i.payloads.at(-1);
}

async function escenaBotonTorneo() {
    const g = "g-torneo-muestra";
    usuario("u-torneo", "Ana", 1000);
    torneos.crear({ guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 });
    const i = interaccion("u-torneo", { guildId: g, channelId: "torneo", customId: "juegos_sala_torneo" });
    await juegos.handleButton(null, i);
    return i.payloads.at(-1);
}

// ─── Muestras de blackjack (escenas de la mesa dibujada) ──────────────────────
const CARTA_RE = /^(10|[2-9]|[AJQK])/;
const PALOS_BJ = ["♠️", "♥️", "♦️", "♣️"];
function cartaDe(texto) {
    const suit = PALOS_BJ.find((p) => texto.includes(p[0])) || "♠️";
    const rango = (CARTA_RE.exec(texto) || ["2"])[0];
    const value = rango === "A" ? 11 : ["J", "Q", "K"].includes(rango) ? 10 : Number(rango);
    return { value, suit, display: `${rango}${suit}` };
}

let nBJ = 0;
async function escenaBlackjack({ deck, pasos = [], indice = 0, apuesta = 100 }) {
    const id = `bj-muestra-${++nBJ}`;
    usuario(id, "Ana", 5000);
    const real = bj.nuevaPartida;
    bj.nuevaPartida = (opts) => real({ ...opts, baraja: deck.map(cartaDe), rng: () => 0 });
    try {
        const i = interaccion(id, {
            guildId: null,
            options: { getInteger: (nombre) => (nombre === "apuesta" ? apuesta : null), getString: () => null },
        });
        await blackjack.run(null, i);
        if (indice === 0) return i.payloads.at(-1);
        for (let n = 0; n < pasos.length; n++) {
            const paso = typeof pasos[n] === "string" ? { id: pasos[n] } : pasos[n];
            const b = interaccion(id, { guildId: null, customId: paso.id, ...(paso.extra || {}) });
            await blackjack.handleButton(null, b);
            if (indice === n + 1) return b.payloads.at(-1);
        }
        return i.payloads.at(-1);
    } finally {
        bj.nuevaPartida = real;
    }
}

async function escenasBlackjack() {
    const larga = ["2♠️", "2♥️", "10♣️", "8♦️", "3♣️", "3♦️", "2♣️", "2♦️", "3♥️", "2♠️"];
    const largaSplit = ["8♠️", "8♥️", "10♣️", "7♦️", "2♣️", "3♦️", "2♥️", "3♠️", "4♣️", "2♠️", "2♦️", "2♥️", "2♣️"];
    return [
        {
            slug: "bj-reparto",
            nombre: "🃏 Blackjack · reparto",
            payload: await escenaBlackjack({ deck: ["K♠️", "7♥️", "9♦️", "5♣️"] }),
        },
        {
            slug: "bj-pedir",
            nombre: "🃏 Blackjack · pedir carta",
            payload: await escenaBlackjack({ deck: ["2♠️", "3♥️", "10♣️", "8♦️", "10♠️"], pasos: ["bj_hit"], indice: 1 }),
        },
        {
            slug: "bj-seguro",
            nombre: "🃏 Blackjack · seguro",
            payload: await escenaBlackjack({ deck: ["10♠️", "7♥️", "A♦️", "5♣️"] }),
        },
        {
            slug: "bj-seguro-pagado",
            nombre: "🃏 Blackjack · seguro y blackjack del crupier",
            payload: await escenaBlackjack({ deck: ["10♠️", "7♥️", "A♦️", "K♣️"], pasos: ["bj_insure"], indice: 1 }),
        },
        {
            slug: "bj-doblar",
            nombre: "🃏 Blackjack · doblar y ganar",
            payload: await escenaBlackjack({
                deck: ["5♠️", "6♥️", "10♣️", "6♦️", "10♠️", "10♥️"],
                pasos: ["bj_double"],
                indice: 1,
            }),
        },
        {
            slug: "bj-separar",
            nombre: "🃏 Blackjack · separar (mano 1 activa)",
            payload: await escenaBlackjack({
                deck: ["8♠️", "8♥️", "10♣️", "7♦️", "3♠️", "10♥️"],
                pasos: ["bj_split"],
                indice: 1,
            }),
        },
        {
            slug: "bj-separar-mano2",
            nombre: "🃏 Blackjack · separar (mano 2 activa)",
            payload: await escenaBlackjack({
                deck: ["8♠️", "8♥️", "10♣️", "7♦️", "3♠️", "10♥️"],
                pasos: ["bj_split", "bj_stand_split"],
                indice: 2,
            }),
        },
        {
            slug: "bj-separar-fin",
            nombre: "🃏 Blackjack · separar (resultado de las dos manos)",
            payload: await escenaBlackjack({
                deck: ["8♠️", "8♥️", "10♣️", "8♦️", "10♠️", "3♥️"],
                pasos: ["bj_split", "bj_stand_split", "bj_stand_split"],
                indice: 3,
            }),
        },
        {
            slug: "bj-rendirse",
            nombre: "🃏 Blackjack · rendirse",
            payload: await escenaBlackjack({ deck: ["10♠️", "6♥️", "10♣️", "7♦️"], pasos: ["bj_surrender"], indice: 1 }),
        },
        {
            slug: "bj-natural",
            nombre: "🃏 Blackjack · blackjack natural",
            payload: await escenaBlackjack({ deck: ["A♠️", "K♥️", "10♣️", "7♦️"] }),
        },
        {
            slug: "bj-ganar",
            nombre: "🃏 Blackjack · ganar",
            payload: await escenaBlackjack({ deck: ["10♠️", "9♥️", "10♣️", "6♦️", "10♠️"], pasos: ["bj_stand"], indice: 1 }),
        },
        {
            slug: "bj-perder",
            nombre: "🃏 Blackjack · perder",
            payload: await escenaBlackjack({ deck: ["10♠️", "7♥️", "10♣️", "9♦️"], pasos: ["bj_stand"], indice: 1 }),
        },
        {
            slug: "bj-empate",
            nombre: "🃏 Blackjack · empate",
            payload: await escenaBlackjack({ deck: ["10♠️", "8♥️", "10♣️", "8♦️"], pasos: ["bj_stand"], indice: 1 }),
        },
        {
            slug: "bj-pasarse",
            nombre: "🃏 Blackjack · pasarse",
            payload: await escenaBlackjack({ deck: ["10♠️", "6♥️", "10♣️", "7♦️", "10♠️"], pasos: ["bj_hit"], indice: 1 }),
        },
        {
            slug: "bj-mano-larga",
            nombre: "🃏 Blackjack · mano larga",
            payload: await escenaBlackjack({
                deck: larga,
                pasos: ["bj_hit", "bj_hit", "bj_hit", "bj_hit", "bj_hit", "bj_hit"],
                indice: 6,
            }),
        },
        {
            slug: "bj-separar-larga",
            nombre: "🃏 Blackjack · manos largas separadas (en juego)",
            payload: await escenaBlackjack({
                deck: largaSplit,
                pasos: [
                    "bj_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_stand_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_hit_split",
                ],
                indice: 9,
            }),
        },
        {
            slug: "bj-separar-larga-fin",
            nombre: "🃏 Blackjack · manos largas separadas (resultado)",
            payload: await escenaBlackjack({
                deck: largaSplit,
                pasos: [
                    "bj_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_stand_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_hit_split",
                    "bj_stand_split",
                ],
                indice: 10,
            }),
        },
    ];
}

// ─── Muestras de ruleta (#1007) ───────────────────────────────────────────────
function sembrarUltimosRuleta() {
    const fila = db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 10, 0, ?)");
    // Insertadas de la más antigua a la más reciente: ultimosNumeros() devuelve 5, 24, 32, 0, 19, 8 (como la muestra).
    for (const n of [8, 19, 0, 32, 24, 5]) {
        fila.run("ana", new Date(AHORA - n * MIN).toISOString(), JSON.stringify({ n }));
    }
}

async function correrRuleta({ id, numero, tipo, apuesta = 500 }) {
    usuario(id, "Ana", 5000);
    const realRandom = Math.random;
    const realEsperar = ruletaImagen.esperarGiro;
    Math.random = () => (numero + 0.5) / 37;
    ruletaImagen.esperarGiro = async () => {};
    try {
        const i = interaccion(id, {
            guildId: null,
            options: {
                getString: (nombre) => (nombre === "tipo" ? tipo : null),
                getInteger: (nombre) => (nombre === "apuesta" ? apuesta : null),
            },
        });
        await ruletaJuego.run(null, i);
        return { giro: i.payloads[0], resultado: i.payloads[1] };
    } finally {
        Math.random = realRandom;
        ruletaImagen.esperarGiro = realEsperar;
    }
}

function pngFinalRuleta(numero) {
    const svg = ruletaDibujo.dibujarEscena({ estado: "final", numero, angulo: ruletaDibujo.anguloFinal(numero) });
    return new Resvg(svg, { font: { fontFiles: FUENTES, loadSystemFonts: false, defaultFontFamily: FUENTE } }).render().asPng();
}

// ─── Muestras de tragaperras (#1008) ──────────────────────────────────────────
const SIMBOLOS_TP = ["🍒", "🍋", "🍊", "🍇", "🔔", "💎", "⭐", "7️⃣"];
const PESOS_TP = [30, 25, 20, 15, 10, 5, 3, 2];
const ACUMULADO_TP = PESOS_TP.reduce((acc, p) => [...acc, (acc.at(-1) ?? 0) + p], []);
const TOTAL_TP = ACUMULADO_TP.at(-1);
/** Un valor de Math.random que cae en el centro del tramo del símbolo. */
const azarTragaperras = (simbolo) => {
    const i = SIMBOLOS_TP.indexOf(simbolo);
    return (ACUMULADO_TP[i] - PESOS_TP[i] / 2) / TOTAL_TP;
};

function sembrarBoteTragaperras(cantidad) {
    db.prepare("DELETE FROM slots_jackpot").run();
    db.prepare("INSERT INTO slots_jackpot (id, cantidad) VALUES (1, ?)").run(cantidad);
}

async function correrTragaperras(slug, { carretes, apuesta = 500, bote = 10000 }) {
    const id = `tp-${slug}`;
    usuario(id, "Ana", 5000);
    sembrarBoteTragaperras(bote);
    const realRandom = Math.random;
    const realEsperar = tragaperrasImagen.esperarGiro;
    const valores = carretes.map(azarTragaperras);
    let k = 0;
    Math.random = () => valores[k++ % valores.length];
    tragaperrasImagen.esperarGiro = async () => {};
    try {
        const i = interaccion(id, {
            guildId: "g-tragaperras",
            options: { getInteger: (nombre) => (nombre === "apuesta" ? apuesta : null), getString: () => null },
        });
        await tragaperrasJuego.run(null, i);
        return { giro: i.payloads[0], resultado: i.payloads[1] };
    } finally {
        Math.random = realRandom;
        tragaperrasImagen.esperarGiro = realEsperar;
    }
}

async function correrAutoTragaperras() {
    const id = "tp-auto";
    usuario(id, "Ana", 5000);
    sembrarBoteTragaperras(14300);
    const combos = [
        ["🍒", "🍒", "🍋"],
        ["🍊", "🍇", "🍊"],
        ["🔔", "🍋", "🍒"],
        ["💎", "💎", "💎"],
        ["🍒", "🍋", "🍊"],
        ["🍇", "🍇", "🍇"],
        ["⭐", "🍋", "🍋"],
        ["🍒", "🍒", "🍒"],
        ["🍋", "🍒", "🍊"],
        ["🔔", "🔔", "🍒"],
    ];
    const valores = combos.flat().map(azarTragaperras);
    const realRandom = Math.random;
    const realSetTimeout = global.setTimeout;
    let k = 0;
    Math.random = () => valores[k++ % valores.length];
    global.setTimeout = (fn, ms, ...args) => (ms === tragaperrasSistema.PAUSA_AUTO_MS ? (fn(...args), 0) : realSetTimeout(fn, ms, ...args));
    try {
        const i = interaccion(id, {
            guildId: "g-tragaperras",
            customId: "tragaperras_auto_50",
            values: ["10"],
            message: { interaction: { user: { id } } },
        });
        await tragaperrasJuego.handleButton(null, i);
        const progreso = i.payloads.find((p) => JSON.stringify(p).includes("Tirada automática en marcha"));
        return { progreso, final: i.payloads.at(-1) };
    } finally {
        Math.random = realRandom;
        global.setTimeout = realSetTimeout;
    }
}

async function escenaBoteTragaperras() {
    const id = "tp-bote";
    usuario(id, "Ana", 5000);
    sembrarBoteTragaperras(14350);
    const i = interaccion(id, { guildId: "g-tragaperras", options: { getInteger: () => null, getString: () => null } });
    await tragaperrasJuego.run(null, i);
    return i.payloads[0];
}

function escenaJackpotsTragaperras() {
    sembrarBoteTragaperras(14350);
    for (const [n, cantidad] of [
        ["tp-jackpot-a", 25000],
        ["tp-jackpot-b", 18500],
        ["tp-jackpot-c", 11200],
    ]) {
        usuario(n, "Ana", 5000);
        casinoTx.procesarGanancia(n, "tragaperras", 100, cantidad, "🎰 JACKPOT en Tragaperras", {
            tipo: "JACKPOT",
            multiplicador: "JACKPOT",
            jackpot: cantidad,
        });
    }
    return casino.buildJackpots();
}

async function escenaAyudaTragaperras() {
    const id = "tp-ayuda";
    const i = interaccion(id, { guildId: "g-tragaperras", customId: "tragaperras_ayuda" });
    await tragaperrasJuego.handleButton(null, i);
    return i.payloads[0];
}

// ─── Muestras de adivinar, rasca, PPT y doble o nada (#1009) ─────────────────
async function correrAdivinar(slug, { apuesta = 500, pasos = [] } = {}) {
    const id = `adv-${slug}`;
    usuario(id, "Ana", Math.max(5000, apuesta * 2 + 1000));
    const realRandom = Math.random;
    // Baraja fija: con este azar el reparto no cambia y salen A♦, K♦, Q♦ y J♦.
    Math.random = () => 0.999999;
    try {
        const i = interaccion(id, {
            guildId: null,
            options: { getInteger: (n) => (n === "apuesta" ? apuesta : null), getString: () => null },
        });
        await adivinarJuego.run(null, i);
        const salida = { inicio: i.payloads.at(-1), pasos: [] };
        for (const paso of pasos) {
            const b = interaccion(id, { guildId: null, customId: paso, message: { interaction: { user: { id } } } });
            await adivinarJuego.handleButton(null, b);
            salida.pasos.push(b.payloads.at(-1));
        }
        return salida;
    } finally {
        Math.random = realRandom;
    }
}

async function correrRasca(slug, { apuesta = 500, azar = 0.985 } = {}) {
    const id = `rasca-${slug}`;
    usuario(id, "Ana", Math.max(5000, apuesta * 2 + 1000));
    const realRandom = Math.random;
    Math.random = () => azar;
    try {
        const i = interaccion(id, {
            guildId: null,
            options: { getInteger: (n) => (n === "apuesta" ? apuesta : null), getString: () => null },
        });
        await rascaJuego.run(null, i);
        return i.payloads.at(-1);
    } finally {
        Math.random = realRandom;
    }
}

async function correrPpt(slug, { jugada = "piedra", duende, cantidad = 500 } = {}) {
    const id = `ppt-${slug}`;
    usuario(id, "Ana", 5000);
    const realRandom = Math.random;
    const valores = [duende, 0];
    let k = 0;
    Math.random = () => valores[k++ % valores.length];
    try {
        const i = interaccion(id, {
            guildId: null,
            options: { getString: (n) => (n === "jugada" ? jugada : null), getInteger: () => cantidad },
        });
        await pptJuego.run(null, i);
        return i.payloads.at(-1);
    } finally {
        Math.random = realRandom;
    }
}

async function correrPptSerie(slug, { pasos, duendes, apuesta = 500 }) {
    const id = `ppt3-${slug}`;
    usuario(id, "Ana", 5000);
    pptSerieSistema.limpiarAbandonadas(0);
    const realRandom = Math.random;
    let k = 0;
    Math.random = () => duendes[k++] ?? 0.1;
    try {
        const i = interaccion(id, {
            guildId: null,
            customId: `casino_ppt3_ini_${apuesta}_${pasos[0]}`,
            message: { interaction: { user: { id } } },
        });
        await pptSerieJuego.handleButton(null, i);
        const salida = { inicio: i.payloads.at(-1), siguientes: [] };
        for (const jugada of pasos.slice(1)) {
            const b = interaccion(id, {
                guildId: null,
                customId: `casino_ppt3_sig_${jugada}`,
                message: { interaction: { user: { id } } },
            });
            await pptSerieJuego.handleButton(null, b);
            salida.siguientes.push(b.payloads.at(-1));
        }
        return salida;
    } finally {
        Math.random = realRandom;
        pptSerieSistema.abandonar(id);
    }
}

async function correrDoble(slug, { ganancia = 500, azar = 0.2, juego = "ppt" } = {}) {
    const id = `doble-${slug}`;
    usuario(id, "Ana", Math.max(5000, ganancia * 2 + 1000));
    dobleSistema.ofrecer(id, juego, ganancia, { apuesta: 100, guildId: null });
    const realRandom = Math.random;
    Math.random = () => azar;
    try {
        const i = interaccion(id, {
            guildId: null,
            customId: `casino_doble_${juego}`,
            message: { interaction: { user: { id } } },
        });
        await dobleJuego.handleButton(null, i);
        return i.payloads.at(-1);
    } finally {
        Math.random = realRandom;
    }
}

// ─── Muestras de bingo y carreras dibujados (#1018) ──────────────────────────
let contadorMuestra = 0;

function canalMuestra() {
    const edits = [];
    const envios = [];
    const canal = {
        send: async (payload) => {
            envios.push(payload);
            return { id: `m-muestra-${++contadorMuestra}` };
        },
        messages: {
            edit: async (_id, payload) => {
                edits.push(payload);
            },
        },
    };
    return { canal, edits, envios };
}

function clienteMuestra(canal, guildId) {
    return { channels: { fetch: async () => canal }, guilds: { cache: new Map([[guildId, {}]]) } };
}

function azarMuestra(semilla = 7) {
    let s = semilla;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function azarAnimacionMuestra(semilla = 23) {
    const azar = azarMuestra(semilla);
    let primera = true;
    return () => {
        if (primera) {
            primera = false;
            return 0;
        }
        return azar();
    };
}

async function payloadSalaBingo(p, cantadas = 0, ganadores = null) {
    const imagen = await bingoDibujo.renderizarSala(vistaSala(p, cantadas));
    return conImagen(mensajeSala(p, cantadas, ganadores), imagen, { nombre: "bingo.png" });
}

async function escenasBingo() {
    const escenas = [];

    // Sala abierta con tres jugadores.
    const gAbierta = "g-muestra-bingo-abierta";
    guildSettings.setSetting(gAbierta, "bingo.entrada", 200);
    const [b1, b2, b3] = [usuario("mb-ana", "Ana", 1000), usuario("mb-luis", "Luis", 1000), usuario("mb-eva", "Eva", 1000)];
    const abrir = interaccion(b1, {
        guildId: gAbierta,
        channelId: "c-bingo",
        fetchReply: async () => ({ id: "mb-msg-abierta" }),
    });
    await bingoCmd.run({}, abrir);
    const idAbierta = bingo.activa(gAbierta).id;
    const { canal: canalAbierta } = canalMuestra();
    const clientAbierta = clienteMuestra(canalAbierta, gAbierta);
    for (const u of [b2, b3]) {
        const i = interaccion(u, { customId: `bingo_entrar_${idAbierta}`, guildId: gAbierta, channelId: "c-bingo" });
        await bingoCmd.handleButton(clientAbierta, i);
    }
    const pAbierta = bingo.obtener(idAbierta);
    escenas.push({
        slug: "bingo-sala-abierta",
        nombre: "🎱 Bingo · sala abierta (3/6)",
        payload: await payloadSalaBingo(pAbierta),
    });

    // Sala larga: 6 jugadores y bote grande.
    const gLarga = "g-muestra-bingo-larga";
    guildSettings.setSetting(gLarga, "bingo.entrada", 50000);
    const largos = Array.from({ length: bingo.MAX_JUGADORES }, (_, i) => usuario(`mb-largo-${i}`, `Jugador ${i}`, 100000));
    const azarLarga = azarMuestra(17);
    const partidaLarga = bingo.abrir({ guildId: gLarga, channelId: "c-bingo", userId: largos[0] }, { azar: azarLarga }).partida;
    for (const u of largos.slice(1)) bingo.entrar(partidaLarga.id, u, { azar: azarLarga });
    const pLarga = bingo.obtener(partidaLarga.id);
    escenas.push({
        slug: "bingo-sala-larga",
        nombre: "🎱 Bingo · sala larga (6/6 y bote grande)",
        payload: await payloadSalaBingo(pLarga),
    });

    // Partida cantada: en juego (bola 20) y terminada.
    const gJuego = "g-muestra-bingo-juego";
    guildSettings.setSetting(gJuego, "bingo.entrada", 100);
    const [j1, j2] = [usuario("mb-j1", "Ana", 1000), usuario("mb-j2", "Luis", 1000)];
    const azarCartones = azarMuestra(5);
    const partidaJuego = bingo.abrir({ guildId: gJuego, channelId: "c-bingo", userId: j1 }, { azar: azarCartones }).partida;
    bingo.entrar(partidaJuego.id, j2, { azar: azarCartones });
    bingo.guardarMensaje(partidaJuego.id, "mb-msg-juego");
    const { canal: canalJuego, edits: editsJuego } = canalMuestra();
    const clientJuego = clienteMuestra(canalJuego, gJuego);
    await enviosBingo.arrancar(clientJuego, partidaJuego.id, { pausaMs: 0, esperarCanto: true, azar: azarMuestra(9) });
    const pJuego = bingo.obtener(partidaJuego.id); // estado real tras el canto
    const enJuego = editsJuego[Math.min(20, editsJuego.length - 2)];
    escenas.push({ slug: "bingo-en-juego", nombre: "🎱 Bingo · en juego (bola 20)", payload: enJuego });
    const ganadoresJuego = bingo
        .jugadores(pJuego.id)
        .filter((j) => j.premio > 0)
        .map((j) => ({ userId: j.userId, premio: j.premio }));
    escenas.push({
        slug: "bingo-gana",
        nombre: "🎱 Bingo · terminada con ganador",
        payload: await payloadSalaBingo(pJuego, pJuego.bola_ganadora, ganadoresJuego),
    });

    // Cartón privado del primer jugador con las primeras bolas marcadas.
    const jugadorCarton = bingo.jugadores(pJuego.id)[0];
    const salidasCarton = (pJuego.bolas || []).slice(0, 12);
    const imagenCarton = await bingoDibujo.renderizarCarton(vistaCarton(pJuego, jugadorCarton, salidasCarton));
    const carton = conImagen(mensajeCarton(pJuego, jugadorCarton, salidasCarton, { conImagen: true }), imagenCarton, {
        nombre: "bingo-carton.png",
    });
    escenas.push({ slug: "bingo-carton", nombre: "🎱 Bingo · cartón privado de Ana", payload: carton });

    // Sala cancelada por quedarse con un solo jugador.
    const gCancelada = "g-muestra-bingo-cancelada";
    guildSettings.setSetting(gCancelada, "bingo.entrada", 100);
    const c1 = usuario("mb-sola", "Sola", 1000);
    const partidaCancelada = bingo.abrir({ guildId: gCancelada, channelId: "c-bingo", userId: c1 }, { azar: azarMuestra(3) }).partida;
    bingo.guardarMensaje(partidaCancelada.id, "mb-msg-cancelada");
    const { canal: canalCancelada } = canalMuestra();
    const clientCancelada = clienteMuestra(canalCancelada, gCancelada);
    await enviosBingo.arrancar(clientCancelada, partidaCancelada.id, { pausaMs: 0, esperarCanto: true });
    const pCancelada = bingo.obtener(partidaCancelada.id);
    escenas.push({
        slug: "bingo-cancelada",
        nombre: "🎱 Bingo · cancelada (faltan jugadores)",
        payload: await payloadSalaBingo(pCancelada),
    });
    return escenas;
}

async function correrCarreraMuestra({ guildId, maxApuesta = null, apuestas = [] }) {
    guildSettings.setSetting(guildId, "carreras.canal", "c-carreras");
    if (maxApuesta) guildSettings.setSetting(guildId, "carreras.max_apuesta", maxApuesta);
    const { canal, edits, envios } = canalMuestra();
    const client = clienteMuestra(canal, guildId);
    await enviosCarreras.revisar(client, AHORA, { azar: () => 0.99 });
    const abierta = carreras.abierta(guildId);
    const payloadAbierta = envios.at(-1);
    for (const a of apuestas) carreras.apostar(abierta.id, a.userId, a.corredor, a.cantidad, AHORA);
    const conApuestas = carreras.obtener(abierta.id); // se relee después de apostar
    const imagenAbierta = await carreraDibujo.renderizarEscena(vistaEscena(conApuestas));
    const payloadConApuestas = conImagen(mensajeCarrera(conApuestas), imagenAbierta, { nombre: "carreras.png" });
    const antes = edits.length;
    await enviosCarreras.revisar(client, conApuestas.empieza, { azar: azarAnimacionMuestra(23), pausaMs: 0 });
    const fresca = carreras.obtener(abierta.id); // estado real tras resolver
    const frames = edits.slice(antes);
    return {
        abierta: payloadAbierta,
        conApuestas: payloadConApuestas,
        enJuego: frames[2],
        resuelta: frames.at(-1),
        estado: fresca,
    };
}

async function escenasCarreras() {
    const gGana = "g-muestra-carrera-gana";
    const uGana = usuario("mc-gana", "Ana", 5000);
    const uPierde = usuario("mc-pierde", "Luis", 5000);
    const gana = await correrCarreraMuestra({
        guildId: gGana,
        apuestas: [
            { userId: uGana, corredor: 0, cantidad: 200 },
            { userId: uPierde, corredor: 1, cantidad: 100 },
        ],
    });

    const gPierde = "g-muestra-carrera-pierde";
    const uSinAcierto = usuario("mc-sin-acierto", "Eva", 5000);
    const pierde = await correrCarreraMuestra({
        guildId: gPierde,
        apuestas: [{ userId: uSinAcierto, corredor: 1, cantidad: 100 }],
    });

    const gMuchos = "g-muestra-carrera-muchos";
    const muchos = Array.from({ length: 6 }, (_, i) => usuario(`mc-muchos-${i}`, `Jugador ${i}`, 200000));
    const many = await correrCarreraMuestra({
        guildId: gMuchos,
        maxApuesta: 100000,
        apuestas: muchos.map((u, i) => ({
            userId: u,
            corredor: i === 5 ? 1 : 0,
            cantidad: 50000 - i * 5000,
        })),
    });

    return [
        { slug: "carreras-abierta", nombre: "🏇 Carreras · abierta con las cuotas", payload: gana.abierta },
        { slug: "carreras-abierta-apuestas", nombre: "🏇 Carreras · abierta con apuestas", payload: gana.conApuestas },
        { slug: "carreras-en-juego", nombre: "🏇 Carreras · en juego (fotograma 3)", payload: gana.enJuego },
        { slug: "carreras-resuelta-gana", nombre: "🏇 Carreras · resuelta con ganador que cobra", payload: gana.resuelta },
        { slug: "carreras-resuelta-pierde", nombre: "🏇 Carreras · resuelta sin aciertos", payload: pierde.resuelta },
        { slug: "carreras-resuelta-muchos", nombre: "🏇 Carreras · resuelta con muchos ganadores", payload: many.resuelta },
    ];
}

// ─── Muestras de póker y torneo dibujados (#1019) ───────────────────────────
async function crearMesaMuestra({ guildId, nombres, compras, channelId = "c-poker" }) {
    const ids = nombres.map((nombre, i) => usuario(`mp-${guildId}-${i}`, nombre, 50000));
    const r = mesas.abrir({ guildId, channelId, userId: ids[0], compra: compras[0] });
    for (let i = 1; i < ids.length; i++) mesas.sentarse(r.mesa.id, ids[i], compras[i]);
    mesas.guardarMensaje(r.mesa.id, `m-${guildId}`);
    return { mesaId: r.mesa.id, ids };
}

async function payloadPoker(mesa, m = null) {
    const png = await pokerDibujo.renderizarMesa(vistaMesa(mesa, m));
    return conImagen(mensajeMesa(mesa, m, { conImagen: true }), png, { nombre: "poker.png" });
}

const NOMBRE_CALLE = { preflop: "antes del flop", flop: "flop", turn: "turn", river: "river" };

async function jugarHastaCalle(client, mesaId, rng) {
    const opciones = { rng, seguir: false, turnoMs: 600000 };
    const escenas = [];
    for (let paso = 0; paso < 60; paso++) {
        const r = enviosPoker.enJuego.get(Number(mesaId));
        if (!r || r.mano.fin) break;
        if (r.mano.calle !== "preflop" && !escenas.some((e) => e.calle === r.mano.calle)) {
            escenas.push({ calle: r.mano.calle, payload: await payloadPoker(mesas.obtener(mesaId), r.mano) });
            if (r.mano.calle === "river") break;
        }
        const a = manoPoker.acciones(r.mano);
        if (!a) break;
        await enviosPoker.actuar(client, mesaId, a.userId, { tipo: a.pasar ? "pasar" : "igualar" }, opciones);
    }
    return escenas;
}

async function escenaMesaRecienAbierta() {
    const g = "g-muestra-poker-recien-abierta";
    const u = usuario("mp-recien-abierta", "Ana", 5000);
    const i = interaccion(u, {
        guildId: g,
        channelId: "c-poker",
        customId: "poker_modal_abrir",
        fields: { getTextInputValue: () => "2500" },
    });
    await pokerCmd.handleModal(null, i);
    const mesa = mesas.activa(g);
    if (!mesa) throw new Error("No se abrió la mesa de muestra");
    return i.payloads.at(-1);
}

async function escenasPoker() {
    const escenas = [];

    escenas.push({
        slug: "poker-mesa-recien-abierta",
        nombre: "🃏 Póker · mesa recién abierta (primera publicación)",
        payload: await escenaMesaRecienAbierta(),
    });

    const gEspera = "g-muestra-poker-espera";
    const espera = await crearMesaMuestra({
        guildId: gEspera,
        nombres: ["Ana", "Luis", "Marta", "Leo"],
        compras: [3000, 2500, 1500, 4000],
    });
    escenas.push({
        slug: "poker-mesa-esperando",
        nombre: "🃏 Póker · mesa esperando (4 jugadores)",
        payload: await payloadPoker(mesas.obtener(espera.mesaId)),
    });

    // Mano con semilla fija: antes del flop, flop, turn y river (después se suelta el temporizador).
    const gCalles = "g-muestra-poker-calles";
    const calles = await crearMesaMuestra({
        guildId: gCalles,
        nombres: ["Ana", "Luis", "Marta"],
        compras: [3000, 3000, 3000],
    });
    const { canal: canalCalles } = canalMuestra();
    const clientCalles = clienteMuestra(canalCalles, gCalles);
    const rngCalles = azarMuestra(11);
    await enviosPoker.iniciarMano(clientCalles, calles.mesaId, { rng: rngCalles, seguir: false, turnoMs: 600000 });
    const preflop = enviosPoker.enJuego.get(Number(calles.mesaId));
    const payloadPreflop = await payloadPoker(mesas.obtener(calles.mesaId), preflop?.mano || null);
    escenas.push({ slug: "poker-preflop", nombre: "🃏 Póker · antes del flop (turno marcado)", payload: payloadPreflop });
    const callesVistas = await jugarHastaCalle(clientCalles, calles.mesaId, rngCalles);
    enviosPoker.limpiar(calles.mesaId);
    for (const vista of callesVistas) {
        escenas.push({ slug: `poker-${vista.calle}`, nombre: `🃏 Póker · ${NOMBRE_CALLE[vista.calle]}`, payload: vista.payload });
    }

    // Mano jugada hasta el final (se relee el estado real tras cada acción y el final que pinta el envío).
    const gFinal = "g-muestra-poker-final";
    const final = await crearMesaMuestra({
        guildId: gFinal,
        nombres: ["Ana", "Luis", "Marta"],
        compras: [3000, 3000, 3000],
    });
    const { canal: canalFinal, edits: editsFinal } = canalMuestra();
    const clientFinal = clienteMuestra(canalFinal, gFinal);
    const rngFinal = azarMuestra(7);
    await enviosPoker.iniciarMano(clientFinal, final.mesaId, { rng: rngFinal, seguir: false, turnoMs: 600000 });
    for (let paso = 0; paso < 80; paso++) {
        const r = enviosPoker.enJuego.get(Number(final.mesaId));
        if (!r || r.mano.fin) break;
        const a = manoPoker.acciones(r.mano);
        await enviosPoker.actuar(
            clientFinal,
            final.mesaId,
            a.userId,
            { tipo: a.pasar ? "pasar" : "igualar" },
            {
                rng: rngFinal,
                seguir: false,
                turnoMs: 600000,
            },
        );
    }
    escenas.push({ slug: "poker-final-ganador", nombre: "🃏 Póker · final de la mano con ganador", payload: editsFinal.at(-1) });

    // Retirada de un jugador a media mano.
    const gRetirada = "g-muestra-poker-retirada";
    const retirada = await crearMesaMuestra({
        guildId: gRetirada,
        nombres: ["Ana", "Luis", "Marta"],
        compras: [3000, 3000, 3000],
    });
    const { canal: canalRetirada } = canalMuestra();
    const clientRetirada = clienteMuestra(canalRetirada, gRetirada);
    const rngRetirada = azarMuestra(23);
    await enviosPoker.iniciarMano(clientRetirada, retirada.mesaId, { rng: rngRetirada, seguir: false, turnoMs: 600000 });
    const turnoRetirada = manoPoker.acciones(enviosPoker.enJuego.get(Number(retirada.mesaId)).mano);
    await enviosPoker.actuar(
        clientRetirada,
        retirada.mesaId,
        turnoRetirada.userId,
        { tipo: "retirarse" },
        {
            rng: rngRetirada,
            seguir: false,
            turnoMs: 600000,
        },
    );
    const manoRetirada = enviosPoker.enJuego.get(Number(retirada.mesaId))?.mano || null;
    enviosPoker.limpiar(retirada.mesaId);
    escenas.push({
        slug: "poker-retirada",
        nombre: "🃏 Póker · un jugador se retira",
        payload: await payloadPoker(mesas.obtener(retirada.mesaId), manoRetirada),
    });

    // Mesa cerrada por no llenarse.
    const gCerrada = "g-muestra-poker-cerrada";
    const cerrada = await crearMesaMuestra({ guildId: gCerrada, nombres: ["Ana", "Luis"], compras: [2000, 2000] });
    const { canal: canalCerrada, edits: editsCerrada } = canalMuestra();
    const clientCerrada = clienteMuestra(canalCerrada, gCerrada);
    await enviosPoker.cerrarMesa(clientCerrada, cerrada.mesaId, "no se llenó la mesa");
    escenas.push({
        slug: "poker-cancelada",
        nombre: "🃏 Póker · mesa cerrada (fichas devueltas)",
        payload: editsCerrada.at(-1),
    });

    // Seis jugadores con nombres largos a media mano.
    const gLarga = "g-muestra-poker-larga";
    const larga = await crearMesaMuestra({
        guildId: gLarga,
        nombres: ["Alejandro Magno", "María de los Ángeles", "Bartolomé el Breve", "Guadalupe", "Maximiliano", "Lucía"],
        compras: [6000, 6000, 6000, 6000, 6000, 6000],
    });
    const { canal: canalLarga } = canalMuestra();
    const clientLarga = clienteMuestra(canalLarga, gLarga);
    const rngLarga = azarMuestra(31);
    await enviosPoker.iniciarMano(clientLarga, larga.mesaId, { rng: rngLarga, seguir: false, turnoMs: 600000 });
    const manoLarga = enviosPoker.enJuego.get(Number(larga.mesaId))?.mano || null;
    enviosPoker.limpiar(larga.mesaId);
    escenas.push({
        slug: "poker-6-jugadores-largos",
        nombre: "🃏 Póker · 6 jugadores con nombres largos",
        payload: await payloadPoker(mesas.obtener(larga.mesaId), manoLarga),
    });

    // Cartas privadas de un jugador (solo las ve su dueño).
    const gPrivada = "g-muestra-poker-privada";
    const privada = await crearMesaMuestra({ guildId: gPrivada, nombres: ["Ana", "Luis"], compras: [2000, 2000] });
    const { canal: canalPrivada } = canalMuestra();
    const clientPrivada = clienteMuestra(canalPrivada, gPrivada);
    const rngPrivada = azarMuestra(41);
    await enviosPoker.iniciarMano(clientPrivada, privada.mesaId, { rng: rngPrivada, seguir: false, turnoMs: 600000 });
    const cartasPrivadas = enviosPoker.cartasDe(privada.mesaId, privada.ids[0]) || [];
    enviosPoker.limpiar(privada.mesaId);
    const pngPrivada = await pokerDibujo.renderizarPrivada(vistaPrivada(privada.mesaId, cartasPrivadas));
    escenas.push({
        slug: "poker-cartas-privadas",
        nombre: "🃏 Póker · cartas privadas de Ana",
        payload: conImagen(mensajeCartas(privada.mesaId, cartasPrivadas, { conImagen: true }), pngPrivada, {
            nombre: "poker-cartas.png",
        }),
    });

    return escenas;
}

async function payloadTorneo(t) {
    const actual = torneos.obtener(t.id) || t;
    const png = await torneoDibujo.renderizarEscena(vistaTorneo(actual));
    return conImagen(mensajeTorneo(actual, { conImagen: true }), png, { nombre: "torneo.png" });
}

function ponerResultadoCasino(userId, resultado, ms, juego = "ruleta") {
    db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, ?, ?, 100, ?, '{}')").run(
        userId,
        juego,
        new Date(ms).toISOString(),
        resultado,
    );
}

async function escenaTorneoRecienPublicado() {
    const g = "g-muestra-torneo-recien-publicado";
    const t = torneos.crear(
        { guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 150, empiezaEnMin: 15, horas: 2, channelId: "c-torneo" },
        AHORA,
    ).torneo;
    const { canal, envios } = canalMuestra();
    canal.id = "c-torneo";
    const client = clienteMuestra(canal, g);
    await enviosTorneos.publicar(client, t);
    const actual = torneos.obtener(t.id);
    if (!actual?.messageId) throw new Error("No se guardó el mensaje del torneo de muestra");
    return envios.at(-1);
}

async function escenasTorneo() {
    const escenas = [];

    escenas.push({
        slug: "torneo-recien-publicado",
        nombre: "🏆 Torneo · recién publicado (primera publicación)",
        payload: await escenaTorneoRecienPublicado(),
    });

    const gAbierto = "g-muestra-torneo-abierto";
    const ts = torneos.crear(
        { guildId: gAbierto, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-torneo" },
        AHORA,
    ).torneo;
    ["Ana", "Luis", "Marta", "Leo"].forEach((nombre, i) => {
        const id = usuario(`mt-abierto-${i}`, nombre, 1000);
        torneos.inscribir(ts.id, id, AHORA);
    });
    escenas.push({
        slug: "torneo-abierto",
        nombre: "🏆 Torneo · inscripción abierta (4 inscritos)",
        payload: await payloadTorneo(ts),
    });

    const gDirecto = "g-muestra-torneo-directo";
    const inicioDirecto = AHORA - 20 * MIN;
    const td = torneos.crear(
        { guildId: gDirecto, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-torneo" },
        inicioDirecto,
    ).torneo;
    const nombresDirecto = ["Ana", "Luis", "Marta", "Leo", "Eva", "Maximiliano Alejandro"];
    const resultadosDirecto = [1200, 850, 600, 150, -200, -500];
    nombresDirecto.forEach((nombre, i) => {
        const id = usuario(`mt-directo-${i}`, nombre, 1000);
        torneos.inscribir(td.id, id, inicioDirecto + MIN);
        ponerResultadoCasino(id, resultadosDirecto[i], AHORA - 5 * MIN, td.juego);
    });
    torneos.avanzar(td.id, td.empieza);
    escenas.push({
        slug: "torneo-en-directo",
        nombre: "🏆 Torneo · en directo (6 jugadores, nombre largo)",
        payload: await payloadTorneo(td),
    });

    const gTerminado = "g-muestra-torneo-terminado";
    const inicioTerminado = AHORA - 2 * HORA;
    const tt = torneos.crear(
        { guildId: gTerminado, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1, channelId: "c-torneo" },
        inicioTerminado,
    ).torneo;
    const nombresTerminado = ["Ana", "Luis", "Marta", "Leo", "Eva", "Pablo"];
    const resultadosTerminado = [900, 500, 200, -100, -300, -500];
    nombresTerminado.forEach((nombre, i) => {
        const id = usuario(`mt-terminado-${i}`, nombre, 1000);
        torneos.inscribir(tt.id, id, inicioTerminado + MIN);
        ponerResultadoCasino(id, resultadosTerminado[i], tt.empieza + 20 * MIN);
    });
    torneos.avanzar(tt.id, tt.empieza);
    torneos.avanzar(tt.id, tt.termina);
    escenas.push({
        slug: "torneo-terminado",
        nombre: "🏆 Torneo · terminado con reparto (6 jugadores)",
        payload: await payloadTorneo(tt),
    });

    const gCancelado = "g-muestra-torneo-cancelado";
    const tc = torneos.crear(
        { guildId: gCancelado, porId: "admin", juego: "blackjack", inscripcion: 100, empiezaEnMin: 1, horas: 1, channelId: "c-torneo" },
        AHORA - 5 * MIN,
    ).torneo;
    const uno = usuario("mt-cancelado-0", "Ana", 1000);
    torneos.inscribir(tc.id, uno, AHORA - 5 * MIN);
    torneos.avanzar(tc.id, tc.empieza);
    escenas.push({
        slug: "torneo-cancelado",
        nombre: "🏆 Torneo · cancelado por falta de inscritos",
        payload: await payloadTorneo(tc),
    });

    return escenas;
}

// ─── HTML que imita a Discord ─────────────────────────────────────────────────
const COLOR_BOTON = { 1: "#5865f2", 2: "#4e5058", 3: "#248046", 4: "#da373c", 5: "#4e5058" };
const esc = (t) =>
    String(t ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
const aJson = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const colorHex = (n) => (typeof n === "number" ? `#${n.toString(16).padStart(6, "0")}` : "#5865f2");
const fecha = (ms) => new Date(ms * 1000).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function md(texto) {
    const bloques = [];
    let t = esc(texto).replace(/```\n?([\s\S]*?)\n?```/g, (_, codigo) => {
        bloques.push(codigo.replace(/^\n+|\n+$/g, ""));
        return `@@BLOQUE${bloques.length - 1}@@`;
    });
    t = t
        .replace(/&lt;t:(\d+)(?::[a-zA-Z])?&gt;/g, (_, s) => esc(fecha(Number(s))))
        .replace(/&lt;@!?(\d+)&gt;/g, '<span class="mention">@$1</span>')
        .replace(/&lt;#(\d+)&gt;/g, '<span class="mention">#canal</span>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    t = t
        .replace(/^### (.+)$/gm, "<h3>$1</h3>")
        .replace(/^## (.+)$/gm, "<h2>$1</h2>")
        .replace(/^-# (.+)$/gm, '<div class="subtext">$1</div>')
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/(^|[^\w])_([^_]+)_/g, "$1<em>$2</em>")
        .replace(/\n/g, "<br>");
    return t.replace(/@@BLOQUE(\d+)@@/g, (_, i) => `<pre class="bloque">${bloques[Number(i)]}</pre>`);
}

function htmlBoton(b) {
    const estilo = COLOR_BOTON[b.style] || COLOR_BOTON[2];
    return `<div class="boton" style="background:${estilo};${b.disabled ? "opacity:.5" : ""}">${esc(b.label || b.emoji || "Botón")}</div>`;
}

function htmlSelect(s) {
    const opciones = (s.options || []).map((o) => `<option>${esc(o.label || o.value)}</option>`).join("");
    return `<select class="select" disabled><option disabled selected>${esc(s.placeholder || "Elige una opción")}</option>${opciones}</select>`;
}

function htmlComponente(c) {
    if (c.type === 2) return htmlBoton(c);
    if (c.type === 3) return htmlSelect(c);
    return "";
}

function htmlFila(fila) {
    return `<div class="fila">${(fila.components || []).map(htmlComponente).join("")}</div>`;
}

function htmlEmbed(e) {
    const campos = (e.fields || [])
        .map((f) => `<div class="campo"><div class="campo-nombre">${md(f.name)}</div><div>${md(f.value)}</div></div>`)
        .join("");
    const pie = [e.footer?.text, e.timestamp ? fecha(Date.parse(e.timestamp) / 1000) : null].filter(Boolean).join(" · ");
    return `<div class="embed" style="border-left-color:${colorHex(e.color)}">
        ${e.title ? `<div class="embed-titulo">${md(e.title)}</div>` : ""}
        ${e.description ? `<div class="texto">${md(e.description)}</div>` : ""}
        ${campos}
        ${pie ? `<div class="subtext">${esc(pie)}</div>` : ""}
    </div>`;
}

function imagenesDe(payload) {
    const mapa = new Map();
    for (const f of payload?.files || []) {
        const nombre = f.name || f.attachment?.name;
        const datos = f.attachment;
        if (nombre && Buffer.isBuffer(datos)) {
            const mime = nombre.toLowerCase().endsWith(".gif") ? "image/gif" : "image/png";
            mapa.set(nombre, `data:${mime};base64,${datos.toString("base64")}`);
        }
    }
    return mapa;
}

function htmlHijoV2(c, imagenes = new Map()) {
    if (c.type === 10) return `<div class="texto">${md(c.content)}</div>`;
    if (c.type === 14) return "<hr>";
    if (c.type === 1) return htmlFila(c);
    if (c.type === 12) {
        const imgs = (c.items || [])
            .map((it) => {
                const url = it.media?.url || "";
                const src = url.startsWith("attachment://") ? imagenes.get(url.slice("attachment://".length)) : url;
                return src ? `<img class="escena" src="${src}" alt="Escena del juego">` : "";
            })
            .join("");
        return `<div class="galeria">${imgs}</div>`;
    }
    if (c.type === 9) {
        const textos = (c.components || [])
            .filter((x) => x.type === 10)
            .map((x) => md(x.content))
            .join("<br>");
        return `<div class="seccion"><div class="seccion-texto">${textos}</div><div class="seccion-boton">${htmlComponente(c.accessory || {})}</div></div>`;
    }
    return "";
}

function htmlPayload(payload) {
    const imagenes = imagenesDe(payload);
    const p = aJson({ ...payload, files: undefined });
    if (p.title && p.custom_id && (p.components || []).some((r) => r.components?.some((c) => c.type === 4))) {
        const campos = (p.components || [])
            .flatMap((r) => r.components || [])
            .filter((c) => c.type === 4)
            .map((c) => `<label class="modal-campo"><span>${esc(c.label)}</span><input disabled value="${esc(c.value || "")}"></label>`)
            .join("");
        return `<div class="modal"><div class="modal-titulo">${esc(p.title)}</div>${campos}</div>`;
    }
    const ephemeral = Boolean((Number(p.flags) || 0) & MessageFlags.Ephemeral);
    const etiqueta = ephemeral ? '<div class="aviso-privado">👁️ Solo tú lo ves</div>' : "";
    if (p.content) return `${etiqueta}<div class="texto suelto">${md(p.content)}</div>`;
    const v2 = p.components?.find((c) => c.type === 17);
    if (v2) {
        return `${etiqueta}<div class="contenedor" style="border-left-color:${colorHex(v2.accent_color)}">${(v2.components || []).map((c) => htmlHijoV2(c, imagenes)).join("")}</div>`;
    }
    const embeds = (p.embeds || []).map(htmlEmbed).join("");
    const filas = (p.components || []).map(htmlFila).join("");
    return `${etiqueta}<div class="mensaje">${embeds}${filas}</div>`;
}

function renderHtml(escena) {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(escena.nombre)}</title>
<style>
:root { color-scheme: dark; }
body { margin:0; padding:32px; background:#1e1f22; color:#dbdee1; font:15px/1.45 "gg sans", "Noto Sans", Arial, sans-serif; }
.wrap { max-width:760px; margin:0 auto; }
h1 { font-size:15px; color:#949ba4; font-weight:600; margin:0 0 14px; }
.contenedor { background:#2b2d31; border-left:4px solid #5865f2; border-radius:9px; padding:16px 18px; display:flex; flex-direction:column; gap:12px; }
.mensaje, .embed { background:#2b2d31; border-left:4px solid #5865f2; border-radius:6px; padding:14px 16px; }
.embed-titulo { font-weight:700; color:#f2f3f5; margin-bottom:6px; }
.texto { color:#dbdee1; word-break:break-word; }
.texto.suelto { background:#2b2d31; padding:12px 14px; border-radius:8px; }
h2 { font-size:1.2rem; margin:0 0 4px; color:#f2f3f5; }
h3 { font-size:1.05rem; margin:0 0 4px; color:#f2f3f5; }
code { background:#1e1f22; padding:1px 4px; border-radius:4px; font-size:.9em; }
.bloque { background:#1e1f22; color:#f2f3f5; padding:10px 12px; border-radius:6px; margin:0; white-space:pre; overflow-x:auto; font:13px/1.35 ui-monospace, Menlo, Consolas, monospace; }
.subtext { font-size:12px; color:#949ba4; }
.mention { background:#3c4270; color:#c9cdfb; border-radius:4px; padding:0 3px; }
hr { border:0; border-top:1px solid #3f4147; margin:0; width:100%; }
.seccion { display:flex; align-items:center; gap:14px; justify-content:space-between; }
.seccion-texto { flex:1; min-width:0; }
.seccion-boton { flex:0 0 auto; }
.fila { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.boton { color:#fff; padding:8px 14px; border-radius:5px; font-size:14px; font-weight:500; white-space:nowrap; }
.select { background:#1e1f22; color:#f2f3f5; border:1px solid #111214; border-radius:5px; padding:9px 12px; min-width:260px; }
.aviso-privado { font-size:12px; color:#949ba4; margin-bottom:8px; }
.campo { margin-top:8px; } .campo-nombre { font-weight:700; color:#f2f3f5; }
.galeria img { display:block; width:100%; max-width:700px; height:auto; border-radius:8px; }
.modal { background:#313338; border-radius:8px; padding:20px; max-width:480px; }
.modal-titulo { font-weight:700; font-size:18px; color:#f2f3f5; margin-bottom:16px; }
.modal-campo { display:flex; flex-direction:column; gap:6px; font-size:13px; color:#949ba4; margin-bottom:14px; }
.modal-campo input { background:#1e1f22; border:1px solid #111214; border-radius:4px; padding:9px; color:#f2f3f5; }
</style></head><body><div class="wrap"><h1>${esc(escena.nombre)}</h1>${htmlPayload(escena.payload)}</div></body></html>`;
}

// ─── PNG desde un SVG sencillo con resvg ──────────────────────────────────────
const escXml = (t) =>
    String(t ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
const sinMarkdown = (t) =>
    String(t ?? "")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/(^|[^\w])_([^_]+)_/g, "$1$2")
        .replace(/^#{1,3}\s+/, "")
        .replace(/^-#\s+/, "")
        .replace(/<t:(\d+)(?::[a-zA-Z])?>/g, (_, s) => fecha(Number(s)))
        .replace(/<@!?(\d+)>/g, "@$1")
        .replace(/<#(\d+)>/g, "#canal")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1")
        // Deja solo ASCII y Latin-1 (tildes, ñ, ¿, ×, ·) y signos tipográficos: sin emojis ni símbolos que resvg no pinta.
        .replace(/[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/g, "")
        .replace(/[ \t]{2,}/g, " ")
        .trim();

function lineasDe(texto, max) {
    const resultado = [];
    for (const parrafo of String(texto ?? "").split("\n")) {
        const limpio = sinMarkdown(parrafo);
        if (!limpio) {
            resultado.push("");
            continue;
        }
        let linea = "";
        for (const palabra of limpio.split(/\s+/)) {
            if (!linea) linea = palabra;
            else if (`${linea} ${palabra}`.length <= max) linea += ` ${palabra}`;
            else {
                resultado.push(linea);
                linea = palabra;
            }
        }
        if (linea) resultado.push(linea);
    }
    return resultado;
}

function bloquesDe(payload) {
    const p = aJson(payload);
    const bloques = [];
    const texto = (t, opciones = {}) => bloques.push({ tipo: "texto", texto: t, ...opciones });
    const botones = (fila) =>
        bloques.push({ tipo: "botones", botones: (fila.components || []).filter((c) => c.type === 2 || c.type === 3) });
    if (p.title && p.custom_id && (p.components || []).some((r) => r.components?.some((c) => c.type === 4))) {
        texto(`## ${p.title}`);
        for (const c of (p.components || []).flatMap((r) => r.components || []).filter((c) => c.type === 4)) {
            texto(`**${c.label}**`);
            texto(`[ ${c.value || ""} ]`, { subtexto: true });
        }
        return bloques;
    }
    if (p.content) texto(p.content);
    const embeds = p.embeds || [];
    for (const e of embeds) {
        texto(e.title ? `## ${e.title}` : "", { titulo: true, color: colorHex(e.color) });
        if (e.description) texto(e.description);
        for (const f of e.fields || []) {
            texto(`**${f.name}**`);
            texto(f.value);
        }
        const pie = [e.footer?.text, e.timestamp ? fecha(Date.parse(e.timestamp) / 1000) : null].filter(Boolean).join(" · ");
        if (pie) texto(pie, { subtexto: true });
    }
    const v2 = p.components?.find((c) => c.type === 17);
    if (v2) {
        bloques.accent = colorHex(v2.accent_color);
        for (const c of v2.components || []) {
            if (c.type === 10) texto(c.content);
            else if (c.type === 14) bloques.push({ tipo: "separador" });
            else if (c.type === 1) botones(c);
            else if (c.type === 9) {
                const txt = (c.components || []).map((x) => x.content || "").join("\n");
                bloques.push({ tipo: "seccion", texto: txt, boton: c.accessory });
            }
        }
        return bloques;
    }
    for (const fila of p.components || []) botones(fila);
    return bloques;
}

function svgDe(payload) {
    const ancho = 640;
    const pad = 22;
    const bloques = bloquesDe(payload);
    let y = 28;
    const piezas = [];
    for (const b of bloques) {
        if (b.tipo === "separador") {
            piezas.push(`<line x1="${pad}" y1="${y}" x2="${ancho - pad}" y2="${y}" stroke="#3f4147"/>`);
            y += 18;
        } else if (b.tipo === "texto") {
            const max = b.titulo ? 42 : 66;
            const tam = b.titulo ? 20 : b.subtexto ? 12 : 14;
            for (const linea of lineasDe(b.texto, max)) {
                if (!linea) {
                    y += 8;
                    continue;
                }
                piezas.push(
                    `<text x="${pad}" y="${y}" fill="${b.titulo ? "#f2f3f5" : b.subtexto ? "#949ba4" : "#dbdee1"}" font-size="${tam}" font-family="DejaVu Sans, Arial, sans-serif" font-weight="${b.titulo ? "700" : "400"}">${escXml(linea)}</text>`,
                );
                y += tam + 7;
            }
        } else if (b.tipo === "seccion") {
            const lineas = lineasDe(b.texto, 48);
            const alto = Math.max(34, lineas.length * 20 + 10);
            lineas.forEach((linea, n) => {
                piezas.push(
                    `<text x="${pad}" y="${y + 15 + n * 20}" fill="${n === 0 ? "#f2f3f5" : "#dbdee1"}" font-size="${n === 0 ? 15 : 13}" font-weight="${n === 0 ? "700" : "400"}" font-family="DejaVu Sans, Arial, sans-serif">${escXml(linea)}</text>`,
                );
            });
            if (b.boton) {
                const bx = ancho - pad - 112;
                piezas.push(
                    `<rect x="${bx}" y="${y + 4}" width="112" height="32" rx="5" fill="${COLOR_BOTON[b.boton.style] || COLOR_BOTON[2]}"/>`,
                );
                piezas.push(
                    `<text x="${bx + 56}" y="${y + 25}" text-anchor="middle" fill="#fff" font-size="13" font-family="DejaVu Sans, Arial, sans-serif">${escXml(b.boton.label || "")}</text>`,
                );
            }
            y += alto + 14;
        } else if (b.tipo === "botones") {
            let x = pad;
            for (const boton of b.botones) {
                const etiqueta = boton.type === 3 ? boton.placeholder || "Elige…" : boton.label || "";
                const w = Math.min(250, Math.max(66, sinMarkdown(etiqueta).length * 7 + 22));
                if (x + w > ancho - pad) {
                    x = pad;
                    y += 42;
                }
                const color = boton.type === 3 ? "#1e1f22" : COLOR_BOTON[boton.style] || COLOR_BOTON[2];
                piezas.push(`<rect x="${x}" y="${y}" width="${w}" height="32" rx="5" fill="${color}" stroke="#111214"/>`);
                piezas.push(
                    `<text x="${x + w / 2}" y="${y + 21}" text-anchor="middle" fill="#f2f3f5" font-size="12" font-family="DejaVu Sans, Arial, sans-serif">${escXml(sinMarkdown(etiqueta).slice(0, 30))}</text>`,
                );
                x += w + 8;
            }
            y += 46;
        }
    }
    const alto = y + 14;
    const accent = bloques.accent || "#5865f2";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">
        <rect width="${ancho}" height="${alto}" fill="#313338"/>
        <rect x="14" y="12" width="${ancho - 28}" height="${alto - 24}" rx="10" fill="#2b2d31"/>
        <rect x="14" y="12" width="4" height="${alto - 24}" rx="2" fill="${accent}"/>
        ${piezas.join("\n")}
    </svg>`;
}

function sembrarRanking() {
    const fila = db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, ?, ?, 100, ?, '{}')");
    for (const [id, nombre, resultados] of [
        ["leo", "Leo", [180, 150, -80, 120, 130]],
        ["marta", "Marta", [90, -120, 60, 40, 30]],
    ]) {
        usuario(id, nombre, 5000);
        resultados.forEach((resultado, n) => fila.run(id, "ruleta", new Date(AHORA - (n + 1) * HORA).toISOString(), resultado));
    }
}

async function escenaPortadaAvisos() {
    const g = "g-portada-avisos";
    const id = usuario("portada-avisos", "Ana", 12480);
    guildSettings.setSetting(g, "eventos.casino_activo", 1);
    guildSettings.setSetting(g, "eventos.casino_pct", 150);
    autoexclusion.activar(id, "semana");
    const realNow = Date.now;
    Date.now = () => Date.UTC(2026, 9, 17, 10); // sábado, para que salga el fin de semana del casino
    try {
        return await casino.buildHome(id, g);
    } finally {
        Date.now = realNow;
    }
}

// ─── Muestras de ⚔️ Retos y 📋 Lo mío (#1012) ───────────────────────────────
const G_RETOS = "g-retos-muestra";
const C_RETOS = "c-retos";

function retoConMensaje(reto, nombre) {
    retos.guardarMensaje(reto.id, C_RETOS, nombre);
    return retos.obtener(reto.id);
}

function prepararRetosMuestras() {
    usuario("leo", "Leo", 20000);
    usuario("marta", "Marta", 20000);
    usuario("r1", "Rita", 20000);
    usuario("r2", "Rafa", 20000);
    usuario("r3", "Rosa", 20000);
    const guardar = (reto, nombre) => {
        retos.guardarMensaje(reto.id, C_RETOS, nombre);
        return reto;
    };
    const recibido = guardar(
        retos.crearDuelo({ creador: "leo", rival: "ana", juego: "ppt", cantidad: 500, guildId: G_RETOS, channelId: C_RETOS }).reto,
        "m-reto-recibido",
    );
    const enviado = guardar(
        retos.crearDuelo({ creador: "ana", rival: "leo", juego: "dados", cantidad: 250, guildId: G_RETOS, channelId: C_RETOS }).reto,
        "m-reto-enviado",
    );
    const partidoEnJuego = guardar(
        retos.crearPartido({
            creador: "leo",
            rival: "ana",
            matchId: "muestra-p1",
            eleccion: "home",
            cantidad: 1000,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto,
        "m-reto-partido",
    );
    retos.aceptar(partidoEnJuego.id, "ana");
    const ganado = retos.crearDuelo({
        creador: "ana",
        rival: "marta",
        juego: "ppt",
        cantidad: 100,
        guildId: G_RETOS,
        channelId: C_RETOS,
    }).reto;
    retos.aceptar(ganado.id, "marta");
    retos.jugarPpt(ganado.id, "ana", "piedra");
    retos.jugarPpt(ganado.id, "marta", "tijera");
    guardar(ganado, "m-reto-ganado");
    const perdido = retos.crearDuelo({
        creador: "ana",
        rival: "leo",
        juego: "ppt",
        cantidad: 100,
        guildId: G_RETOS,
        channelId: C_RETOS,
    }).reto;
    retos.aceptar(perdido.id, "leo");
    retos.jugarPpt(perdido.id, "ana", "tijera");
    retos.jugarPpt(perdido.id, "leo", "piedra");
    guardar(perdido, "m-reto-perdido");
    const cancelado = retos.crearDuelo({
        creador: "ana",
        rival: "leo",
        juego: "dados",
        cantidad: 100,
        guildId: G_RETOS,
        channelId: C_RETOS,
    }).reto;
    retos.cancelar(cancelado.id, "ana");
    guardar(cancelado, "m-reto-cancelado");
    bloqueosRetos.bloquear("ana", "marta");

    // Mensajes públicos en todos los estados.
    const partidoPendiente = guardar(
        retos.crearPartido({
            creador: "r1",
            rival: "r2",
            matchId: "muestra-p2",
            eleccion: "away",
            cantidad: 500,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto,
        "m-pub-partido",
    );
    const dueloPendiente = guardar(
        retos.crearDuelo({ creador: "r1", rival: "r2", juego: "ppt", cantidad: 500, guildId: G_RETOS }).reto,
        "m-pub-duelo",
    );
    const dueloEnJuego = retos.crearDuelo({ creador: "r1", rival: "r2", juego: "ppt", cantidad: 500, guildId: G_RETOS }).reto;
    retos.aceptar(dueloEnJuego.id, "r2");
    retos.jugarPpt(dueloEnJuego.id, "r1", "piedra");
    guardar(dueloEnJuego, "m-pub-duelo-juego");
    const resuelto = retos.crearDuelo({
        creador: "r1",
        rival: "r2",
        juego: "ppt",
        cantidad: 500,
        guildId: G_RETOS,
        channelId: C_RETOS,
    }).reto;
    retos.aceptar(resuelto.id, "r2");
    retos.jugarPpt(resuelto.id, "r1", "papel");
    retos.jugarPpt(resuelto.id, "r2", "piedra");
    guardar(resuelto, "m-pub-resuelto");
    const canceladoPub = retos.crearDuelo({ creador: "r1", rival: "r2", juego: "dados", cantidad: 300, guildId: G_RETOS }).reto;
    retos.cancelar(canceladoPub.id, "r1");
    guardar(canceladoPub, "m-pub-cancelado");

    const porraAbierta = guardar(
        retos.crearPorra({
            creador: "r1",
            pregunta: "¿Lloverá el sábado?",
            opciones: ["Sí", "No", "Ni idea"],
            cantidad: 100,
            guildId: G_RETOS,
        }).reto,
        "m-pub-porra",
    );
    retos.entrarPorra(porraAbierta.id, "r2", 0);
    retos.entrarPorra(porraAbierta.id, "r3", 1);
    const porraCerrada = retos.crearPorra({
        creador: "r1",
        pregunta: "¿Ganará el Betis?",
        opciones: ["Sí", "No"],
        cantidad: 100,
        guildId: G_RETOS,
    }).reto;
    retos.entrarPorra(porraCerrada.id, "r2", 0);
    retos.cerrarPorra(porraCerrada.id, "r1", true);
    guardar(porraCerrada, "m-pub-porra-cerrada");
    const porraResuelta = retos.crearPorra({
        creador: "r1",
        pregunta: "¿Qué día es hoy?",
        opciones: ["Lunes", "Martes"],
        cantidad: 100,
        guildId: G_RETOS,
    }).reto;
    retos.entrarPorra(porraResuelta.id, "r2", 0);
    retos.entrarPorra(porraResuelta.id, "r3", 1);
    retos.resolverPorra(porraResuelta.id, 0, true);
    guardar(porraResuelta, "m-pub-porra-resuelta");
    const porraDevuelta = retos.crearPorra({
        creador: "r1",
        pregunta: "¿Empate?",
        opciones: ["Sí", "No"],
        cantidad: 100,
        guildId: G_RETOS,
    }).reto;
    retos.entrarPorra(porraDevuelta.id, "r2", 1);
    retos.resolverPorra(porraDevuelta.id, 0, true);
    guardar(porraDevuelta, "m-pub-porra-devuelta");

    const blackjack = retos.crearDuelo({ creador: "r1", rival: "r2", juego: "blackjack", cantidad: 300, guildId: G_RETOS }).reto;
    retos.aceptar(blackjack.id, "r2");
    guardar(blackjack, "m-pub-blackjack");

    // Reto a un partido con nombres muy largos.
    const largo = "Selección de los Países Bajos ".repeat(4);
    db.prepare(
        "INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'mundial', 2, 3, 4)",
    ).run("muestra-reto-largo", `${largo} local`, `${largo} visitante`, new Date(AHORA + 2 * DIA).toISOString());
    const partidoLargo = guardar(
        retos.crearPartido({
            creador: "r1",
            rival: "r2",
            matchId: "muestra-reto-largo",
            eleccion: "home",
            cantidad: 250,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto,
        "m-pub-largo",
    );

    // Se relee cada reto de la BD después de todos sus cambios para pintar el estado real.
    const ver = (reto) => retos.obtener(reto.id);
    return {
        recibido: ver(recibido),
        enviado: ver(enviado),
        partidoEnJuego: ver(partidoEnJuego),
        ganado: ver(ganado),
        perdido: ver(perdido),
        cancelado: ver(cancelado),
        partidoPendiente: ver(partidoPendiente),
        dueloPendiente: ver(dueloPendiente),
        dueloEnJuego: ver(dueloEnJuego),
        resuelto: ver(resuelto),
        canceladoPub: ver(canceladoPub),
        porraAbierta: ver(porraAbierta),
        porraCerrada: ver(porraCerrada),
        porraResuelta: ver(porraResuelta),
        porraDevuelta: ver(porraDevuelta),
        blackjack: ver(blackjack),
        partidoLargo: ver(partidoLargo),
    };
}

function escenaRetosLargo() {
    const objetivo = usuario("u-retos-largo", "Largo", 200000);
    const largo = "Equipo con un nombre larguísimo para la muestra ".repeat(3);
    for (let i = 0; i < 6; i++) {
        usuario(`r-largo-${i}`, `Rival ${i}`, 20000);
        const matchId = `muestra-retos-largo-${i}`;
        db.prepare(
            "INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'mundial', 2, 3, 4)",
        ).run(matchId, `${largo} ${i}`, `${largo} visita ${i}`, new Date(AHORA + (i + 2) * DIA).toISOString());
        const r = retos.crearPartido({
            creador: `r-largo-${i}`,
            rival: objetivo,
            matchId,
            eleccion: "home",
            cantidad: 100,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto;
        retoConMensaje(r, `m-reto-largo-${i}`);
    }
    for (let i = 0; i < 4; i++) {
        const env = retos.crearDuelo({
            creador: objetivo,
            rival: `r-largo-${i}`,
            juego: "dados",
            cantidad: 100,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto;
        retoConMensaje(env, `m-reto-largo-env-${i}`);
        const enJuego = retos.crearDuelo({
            creador: `r-largo-${i}`,
            rival: objetivo,
            juego: "ppt",
            cantidad: 100,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto;
        retos.aceptar(enJuego.id, objetivo);
        retoConMensaje(enJuego, `m-reto-largo-juego-${i}`);
        const cerrado = retos.crearDuelo({
            creador: objetivo,
            rival: `r-largo-${i}`,
            juego: "ppt",
            cantidad: 100,
            guildId: G_RETOS,
            channelId: C_RETOS,
        }).reto;
        retos.aceptar(cerrado.id, `r-largo-${i}`);
        retos.jugarPpt(cerrado.id, objetivo, "piedra");
        retos.jugarPpt(cerrado.id, `r-largo-${i}`, "tijera");
        retoConMensaje(cerrado, `m-reto-largo-fin-${i}`);
    }
    return buildRetos(objetivo);
}

function escenaLomioLargo() {
    const u = usuario("u-lomio-largo", "Largo", 100000);
    const largo = "Equipo con un nombre larguísimo para la muestra ".repeat(3);
    for (let i = 0; i < 12; i++) {
        const matchId = `muestra-lomio-largo-${i}`;
        db.prepare(
            "INSERT OR IGNORE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, 'abierto', 'laliga', 2.1, 3.3, 3.6)",
        ).run(matchId, `${largo} ${i}`, `${largo} visita ${i}`, new Date(AHORA + (i + 2) * DIA).toISOString());
        db.prepare(
            "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, ?, 'home', 100, 2.1, 0)",
        ).run(u, matchId);
    }
    return buildMisJugadas(u, "activas");
}

function escenaRepetir() {
    const u = usuario("muestra-repetir", "Repetir", 5000);
    db.prepare(
        "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado) VALUES (?, 'muestra-p1', 'home', 100, 2.1, 0)",
    ).run(u);
    const ultima = jugadasSistema.ultimaApuestaAPartido(u);
    const partido = apostarSistema.partidoPorMatch("muestra-p2");
    return {
        elegir: repetir.pantallaElegir(u),
        confirmar: partido ? repetir.pantallaConfirmar(u, ultima, partido) : repetir.pantallaElegir(u),
    };
}

const TABLA_CRC = (() => {
    const tabla = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        tabla[n] = c >>> 0;
    }
    return tabla;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (const b of buf) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function bloquePng(tipo, datos) {
    const largo = Buffer.alloc(4);
    largo.writeUInt32BE(datos.length);
    const nombre = Buffer.from(tipo, "ascii");
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([nombre, datos])));
    return Buffer.concat([largo, nombre, datos, crc]);
}

/** PNG RGBA (sin librerías) para la hoja de fotogramas de la muestra. */
function pngDesdeRgba(pixeles, ancho, alto) {
    const fila = ancho * 4 + 1;
    const crudo = Buffer.alloc(fila * alto);
    const fuente = Buffer.from(pixeles.buffer, pixeles.byteOffset, pixeles.length);
    for (let y = 0; y < alto; y++) {
        crudo[y * fila] = 0;
        fuente.copy(crudo, y * fila + 1, y * ancho * 4, (y + 1) * ancho * 4);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(ancho, 0);
    ihdr.writeUInt32BE(alto, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        bloquePng("IHDR", ihdr),
        bloquePng("IDAT", zlib.deflateSync(crudo, { level: 9 })),
        bloquePng("IEND", Buffer.alloc(0)),
    ]);
}

function fotogramasDeGif(buf) {
    const lector = new GifReader(buf);
    const lienzo = new Uint8Array(lector.width * lector.height * 4);
    const fotos = [];
    for (let f = 0; f < lector.numFrames(); f++) {
        lector.decodeAndBlitFrameRGBA(f, lienzo);
        fotos.push(Uint8Array.from(lienzo));
    }
    return { ancho: lector.width, alto: lector.height, fotos };
}

function hojaFotogramas(gif, indices) {
    const { ancho, alto, fotos } = fotogramasDeGif(gif);
    const separacion = 12;
    const columnas = 2;
    const filas = Math.ceil(indices.length / columnas);
    const W = columnas * ancho + (columnas + 1) * separacion;
    const H = filas * alto + (filas + 1) * separacion;
    const lienzo = new Uint8Array(W * H * 4);
    for (let i = 0; i < lienzo.length; i += 4) lienzo.set([30, 31, 34, 255], i);
    indices.forEach((numero, n) => {
        const foto = fotos[Math.min(numero, fotos.length - 1)];
        const dx = separacion + (n % columnas) * (ancho + separacion);
        const dy = separacion + Math.floor(n / columnas) * (alto + separacion);
        for (let y = 0; y < alto; y++) {
            lienzo.set(foto.subarray(y * ancho * 4, (y + 1) * ancho * 4), ((dy + y) * W + dx) * 4);
        }
    });
    return pngDesdeRgba(lienzo, W, H);
}

function guardarMuestrasTragaperras(casos) {
    let gifTriple = null;
    for (const [slug, payload] of casos) {
        const archivo = (payload.files || []).find((f) => String(f.name || "").endsWith(".gif"));
        if (!archivo) continue;
        const gif = Buffer.from(archivo.attachment);
        const ruta = path.join(outDir, `tragaperras-${slug}.gif`);
        fs.writeFileSync(ruta, gif);
        console.log(`tragaperras-${slug}.gif: ${ruta}`);
        if (slug === "triple") gifTriple = gif;
    }
    if (gifTriple) {
        const ruta = path.join(outDir, "tragaperras-fotogramas.png");
        fs.writeFileSync(ruta, hojaFotogramas(gifTriple, [0, 6, 13, 18, 24, 25]));
        console.log(`tragaperras-fotogramas.png: ${ruta}`);
    }
}

async function main() {
    // Las pantallas vacías se sacan con la base recién creada, antes de llenar los datos de Ana.
    const escenasVacias = [
        { slug: "stats-vacio", nombre: "📊 Stats · sin partidas", payload: casino.buildStats("nadie", "Nadie") },
        { slug: "historial-vacio", nombre: "📜 Historial · sin partidas", payload: casino.buildHistorial("nadie") },
        { slug: "ranking-vacio", nombre: "🏆 Ranking · sin datos", payload: casino.buildRanking() },
        { slug: "jackpots-vacio", nombre: "🏆 Jackpots · sin ganadores", payload: casino.buildJackpots() },
        { slug: "autoexclusion", nombre: "🔒 Autoexclusión · elegir periodo", payload: casino.buildAutoexclusion("nadie") },
        {
            slug: "autoexclusion-confirmar",
            nombre: "🔒 Autoexclusión · confirmar un periodo",
            payload: casino.buildConfirmarAutoexclusion("nadie", "semana"),
        },
    ];
    llenarDatosDeAna();
    sembrarRanking();
    sembrarUltimosRuleta();
    const escenaAutoActivada = {
        slug: "autoexclusion-activada",
        nombre: "🔒 Autoexclusión · activada",
        payload: casino.buildAutoexclusionActivada(usuario("autoex-muestra", "Ana", 5000), "mes"),
    };
    const panelesRuleta = {
        elegir: casino.buildPickRuleta("ana"),
        docenas: casino.buildPickDocenas("ana"),
        rangos: casino.buildPickRangoNumero("ana"),
        numeros: casino.buildPickNumeroRuleta("ana", 1),
        calle: casino.buildPickCalle("ana"),
        montoColor: casino.buildPickMontoRuleta("ana", "color", "negro"),
        montoDocena: casino.buildPickMontoRuleta("ana", "docena", "2"),
        montoNumero: casino.buildPickMontoRuleta("ana", "numero", "17"),
        montoCalle: casino.buildPickMontoRuleta("ana", "calle", "7"),
    };
    const ruletaGanar = await correrRuleta({ id: "ruleta-muestra-gana", numero: 17, tipo: "color:negro" });
    const ruletaPerder = await correrRuleta({ id: "ruleta-muestra-pierde", numero: 17, tipo: "color:rojo" });
    const ruletaCero = await correrRuleta({ id: "ruleta-muestra-cero", numero: 0, tipo: "color:negro" });
    const ruleta36 = await correrRuleta({ id: "ruleta-muestra-36", numero: 36, tipo: "color:rojo" });
    const tpSinPremio = await correrTragaperras("sin-premio", { carretes: ["🍒", "🍋", "🍊"], apuesta: 500, bote: 14300 });
    const tpDobleRecupera = await correrTragaperras("doble-recupera", { carretes: ["🍒", "🍒", "🍋"], apuesta: 100, bote: 14300 });
    const tpDoble = await correrTragaperras("doble", { carretes: ["🍇", "🍇", "🍒"], apuesta: 500, bote: 14300 });
    const tpTriple = await correrTragaperras("triple", { carretes: ["🔔", "🔔", "🔔"], apuesta: 500, bote: 14300 });
    const tpAuto = await correrAutoTragaperras();
    const tpBote = await escenaBoteTragaperras();
    const tpJackpots = escenaJackpotsTragaperras();
    const tpJackpot = await correrTragaperras("jackpot", { carretes: ["7️⃣", "7️⃣", "7️⃣"], apuesta: 500, bote: 40000 });
    const tpAyuda = await escenaAyudaTragaperras();
    await escenaApuestas();
    const combinadaBase = escenasCombinadaBase();
    const exchangeEscenas = escenasExchange();
    const qMuestras = prepararQuinielaMuestras();
    usuario("muestra-confirma", "Confirma", 5000);
    const quinielaAbierta = await escenaQuiniela("luis", "laliga");
    const quinielaConApuesta = await escenaQuiniela("ana", "laliga");
    const quinielaCerrada = await escenaQuiniela("luis", "eurocopa");
    const quinielaSin = await escenaQuiniela("luis", "champions");
    const quinielaSinAdmin = await escenaQuiniela("luis", "champions", {
        memberPermissions: { has: (p) => p === "Administrator" },
    });
    const quinielaEditor = await escenaEditorQuiniela("muestra-editor", qMuestras.id, []);
    const quinielaEditorPicks = await escenaEditorQuiniela("muestra-editor-2", qMuestras.id, ["1", "X"]);
    const quinielaEditorLarga = await escenaEditorQuiniela("muestra-editor-larga", qMuestras.larga, []);
    const quinielaConfirmada = await escenaConfirmarQuiniela("muestra-confirma", qMuestras.larga, "1111111111", "100");
    const apuestasPagina2 = await escenaApuestasPagina(2);
    const apuestasVacia = await escenaApuestasSinApi([]);
    const apuestasCaida = await escenaApuestasSinApi(new Error("sin red"));
    const apuestasPartido = await escenaPartido("muestra-a5");
    const apuestasPartidoCerrado = await escenaPartido("muestra-cerrado");
    const apuestasPartidoLargo = await escenaPartido("muestra-largo-m");
    const apuestaConfirmada = await escenaApuestaConfirmada();
    const advRonda1 = await correrAdivinar("ronda1");
    const advRonda2 = await correrAdivinar("ronda2", { pasos: ["adivinar_color_rojo"] });
    const advRonda3 = await correrAdivinar("ronda3", { pasos: ["adivinar_color_rojo", "adivinar_menor"] });
    const advRonda4 = await correrAdivinar("ronda4", { pasos: ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera"] });
    const advGana = await correrAdivinar("gana", {
        pasos: ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera", "adivinar_palo_♦"],
    });
    const advPierde1 = await correrAdivinar("pierde-ronda1", { pasos: ["adivinar_color_negro"] });
    const advPierde2 = await correrAdivinar("pierde-ronda2", { pasos: ["adivinar_color_rojo", "adivinar_mayor"] });
    const advPierde4 = await correrAdivinar("pierde-ronda4", {
        pasos: ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera", "adivinar_palo_♠"],
    });
    const advRetiro3 = await correrAdivinar("retiro-ronda3", {
        pasos: ["adivinar_color_rojo", "adivinar_menor", "adivinar_retirarse_3"],
    });
    const advRetiro4 = await correrAdivinar("retiro-ronda4", {
        pasos: ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera", "adivinar_retirarse_4"],
    });
    const advLarga = await correrAdivinar("apuesta-larga", {
        apuesta: 100000,
        pasos: ["adivinar_color_rojo", "adivinar_menor", "adivinar_fuera", "adivinar_palo_♦"],
    });
    const rascaUvas = await correrRasca("uvas", { apuesta: 100, azar: 0.985 });
    const rascaDiamante = await correrRasca("diamante", { apuesta: 100000, azar: 0.9985 });
    const rascaPerdida = await correrRasca("perdida", { apuesta: 500, azar: 0.1 });
    const pptGana = await correrPpt("gana", { duende: 0.7 }); // piedra contra tijera
    const pptPierde = await correrPpt("pierde", { duende: 0.4 }); // piedra contra papel
    const pptEmpata = await correrPpt("empata", { duende: 0.1 }); // piedra contra piedra
    const pptSerieGana = await correrPptSerie("gana", { pasos: ["piedra", "piedra"], duendes: [0.7, 0.7] });
    const pptSeriePierde = await correrPptSerie("pierde", { pasos: ["piedra", "piedra"], duendes: [0.4, 0.4] });
    const pptSerieEmpata = await correrPptSerie("empata", {
        pasos: ["piedra", "piedra", "piedra"],
        duendes: [0.7, 0.4, 0.1],
    });
    const dobleGana = await correrDoble("gana", { ganancia: 500, azar: 0.2 });
    const doblePierde = await correrDoble("pierde", { ganancia: 500, azar: 0.8 });
    const dobleLargaGana = await correrDoble("larga-gana", { ganancia: 100000, azar: 0.2 });
    const dobleLargaPierde = await correrDoble("larga-pierde", { ganancia: 100000, azar: 0.8 });
    const retosMuestras = prepararRetosMuestras();
    const lomioLargo = escenaLomioLargo();
    const repetirEscenas = escenaRepetir();
    const escenasSalas = [...(await escenasBingo()), ...(await escenasCarreras())];
    const escenasPokerTorneo = [...(await escenasPoker()), ...(await escenasTorneo())];
    const escenas = [
        { slug: "salas-vacio", nombre: "🃏 Salas · sin salas abiertas", payload: buildSalas("g-sin-salas") },
        { slug: "salas-llenas", nombre: "🃏 Salas · con bingo, póker, carrera y torneo", payload: pintarSalasConDatos() },
        { slug: "modal-fichas-poker", nombre: "🃏 Póker · formulario de fichas", payload: modalAbrirMesa() },
        { slug: "boton-bingo", nombre: "🎱 Salas → Bingo · sala pública en el canal", payload: await escenaBotonBingo() },
        { slug: "boton-poker", nombre: "🃏 Salas → Póker · mesa pública en el canal", payload: await escenaBotonPoker() },
        {
            slug: "boton-poker-ver",
            nombre: "🃏 Salas → Póker · Ver mesa (aviso privado con enlace)",
            payload: await escenaBotonPokerVer(),
        },
        { slug: "boton-carreras", nombre: "🏇 Salas → Carreras · carrera en privado", payload: await escenaBotonCarreras() },
        { slug: "boton-torneo", nombre: "🏆 Salas → Torneo · torneo en privado", payload: await escenaBotonTorneo() },
        ...escenasSalas,
        ...escenasPokerTorneo,
        { slug: "lomio-vacio", nombre: "📋 Lo mío · sin jugadas", payload: buildMisJugadas("u-lomio-vacio", "activas") },
        { slug: "lomio-lleno", nombre: "📋 Lo mío · en juego con datos", payload: buildMisJugadas("ana", "activas") },
        { slug: "lomio-resueltas", nombre: "📋 Lo mío · resueltas con datos", payload: buildMisJugadas("ana", "historial") },
        { slug: "lomio-stats", nombre: "📋 Lo mío · Stats con póker", payload: buildStatsJuegos("ana", "Ana") },
        {
            slug: "lomio-aviso",
            nombre: "📋 Lo mío · en juego con aviso",
            payload: buildMisJugadas("ana", "activas", "✅ Aviso de prueba en el panel."),
        },
        { slug: "lomio-largo", nombre: "📋 Lo mío · muchas jugadas largas", payload: lomioLargo },
        { slug: "repetir-elegir", nombre: "🔁 Repetir · elegir partido", payload: repetirEscenas.elegir },
        { slug: "repetir-confirmar", nombre: "🔁 Repetir · confirmar apuesta", payload: repetirEscenas.confirmar },
        {
            slug: "apuesta-tragaperras",
            nombre: "🎰 Elige tu apuesta · Tragaperras",
            payload: casino.buildPickApuesta("ana", "tragaperras"),
        },
        { slug: "apuesta-blackjack", nombre: "🃏 Elige tu apuesta · Blackjack", payload: casino.buildPickApuesta("ana", "blackjack") },
        { slug: "apuesta-adivinar", nombre: "🔮 Elige tu apuesta · Adivinar", payload: casino.buildPickApuesta("ana", "adivinar") },
        { slug: "apuesta-rasca", nombre: "🎟️ Elige tu apuesta · Rasca y gana", payload: casino.buildPickApuesta("ana", "rasca") },
        { slug: "apuesta-ppt-jugada", nombre: "✂️ Elige tu jugada · PPT (100)", payload: casino.buildPickJugadaPpt("ana", 100) },
        { slug: "stats-llenas", nombre: "📊 Stats · con datos", payload: casino.buildStats("ana", "Ana") },
        { slug: "stats-juego", nombre: "📊 Stats · solo tragaperras", payload: casino.buildStats("ana", "Ana", "tragaperras") },
        { slug: "historial-lleno", nombre: "📜 Historial · con datos", payload: casino.buildHistorial("ana") },
        { slug: "ranking-lleno", nombre: "🏆 Ranking · lleno", payload: casino.buildRanking("ana") },
        { slug: "juegos-portada", nombre: "🎰 Juegos · portada", payload: await casino.buildHome("ana", "g-portada") },
        {
            slug: "juegos-portada-avisos",
            nombre: "🎰 Juegos · portada con fin de semana y autoexclusión",
            payload: await escenaPortadaAvisos(),
        },
        ...escenasVacias,
        escenaAutoActivada,
        { slug: "apuestas-listado", nombre: "⚽ Apuestas · listado de partidos", payload: await escenaApuestas() },
        { slug: "apuestas-listado-pagina2", nombre: "⚽ Apuestas · listado · página 2", payload: apuestasPagina2 },
        { slug: "apuestas-lista-vacia", nombre: "⚽ Apuestas · sin partidos en la API", payload: apuestasVacia },
        { slug: "apuestas-api-caida", nombre: "⚽ Apuestas · la API de cuotas no responde", payload: apuestasCaida },
        {
            slug: "apuestas-lista-larga",
            nombre: "⚽ Apuestas · jornada larga con nombres largos",
            payload: await escenaApuestasDe("mundial", 1),
        },
        { slug: "apuestas-partido", nombre: "⚽ Apuestas · ficha de un partido con mercados", payload: apuestasPartido },
        { slug: "apuestas-partido-cerrado", nombre: "⚽ Apuestas · partido empezado (cerrado)", payload: apuestasPartidoCerrado },
        { slug: "apuestas-partido-largo", nombre: "⚽ Apuestas · ficha con nombres largos", payload: apuestasPartidoLargo },
        { slug: "apuestas-confirmada", nombre: "⚽ Apuestas · apuesta registrada", payload: apuestaConfirmada },
        { slug: "combinada-vacia", nombre: "🧩 Combinada · vacía", payload: combinadaBase.vacia },
        { slug: "combinada-con-patas", nombre: "🧩 Combinada · con dos patas", payload: combinadaBase.conPatas },
        { slug: "combinada-larga", nombre: "🧩 Combinada · cinco patas y nombres largos", payload: escenaCombinadaLarga() },
        { slug: "exchange-libro-vacio", nombre: "🔁 Exchange · libro sin órdenes", payload: exchangeEscenas.libroVacio },
        { slug: "exchange-libro", nombre: "🔁 Exchange · libro con órdenes", payload: exchangeEscenas.libro },
        { slug: "exchange-confirmar-publicar", nombre: "🔁 Exchange · confirmar publicar", payload: exchangeEscenas.publicar },
        { slug: "exchange-confirmar-casar", nombre: "🔁 Exchange · confirmar en contra", payload: exchangeEscenas.casar },
        { slug: "exchange-mis-ordenes", nombre: "🔁 Exchange · mis órdenes", payload: exchangeEscenas.mias },
        { slug: "exchange-mis-ordenes-vacio", nombre: "🔁 Exchange · mis órdenes vacías", payload: exchangeEscenas.miasVacio },
        { slug: "exchange-mis-ordenes-largo", nombre: "🔁 Exchange · mis órdenes llenas y largas", payload: exchangeEscenas.miasLarga },
        { slug: "quiniela-sin", nombre: "🧾 Quiniela · sin quiniela activa", payload: quinielaSin },
        { slug: "quiniela-sin-admin", nombre: "🧾 Quiniela · sin quiniela (admin)", payload: quinielaSinAdmin },
        { slug: "quiniela-abierta", nombre: "🧾 Quiniela · abierta sin apuesta", payload: quinielaAbierta },
        { slug: "quiniela-con-apuesta", nombre: "🧾 Quiniela · abierta con apuesta", payload: quinielaConApuesta },
        { slug: "quiniela-cerrada", nombre: "🧾 Quiniela · cerrada", payload: quinielaCerrada },
        { slug: "quiniela-editor", nombre: "🧾 Quiniela · editor", payload: quinielaEditor },
        { slug: "quiniela-editor-picks", nombre: "🧾 Quiniela · editor con pronósticos", payload: quinielaEditorPicks },
        { slug: "quiniela-editor-larga", nombre: "🧾 Quiniela · editor con jornada de 10 y nombres largos", payload: quinielaEditorLarga },
        { slug: "quiniela-confirmada", nombre: "🧾 Quiniela · registrada", payload: quinielaConfirmada },
        { slug: "liga-panel", nombre: "🏅 Liga de pronósticos", payload: pantallaLiga("g-apuestas", "ana", AHORA) },
        { slug: "retos-vacio", nombre: "⚔️ Retos · pestaña vacía", payload: buildRetos("u-retos-vacio") },
        { slug: "retos-pestana", nombre: "⚔️ Retos · pestaña", payload: buildRetos("ana") },
        { slug: "retos-largo", nombre: "⚔️ Retos · pestaña con muchos retos largos", payload: escenaRetosLargo() },
        { slug: "retos-bloqueos", nombre: "⚔️ Retos · bloqueos", payload: buildBloqueos("ana") },
        {
            slug: "retos-pasos-partido",
            nombre: "⚔️ Retos · elegir partido",
            payload: buildElegirPartido(retos.partidosParaRetar()),
        },
        { slug: "retos-pasos-lado", nombre: "⚔️ Retos · elegir lado", payload: buildElegirLado(retos.partidoDe("muestra-p1")) },
        { slug: "retos-pasos-juego", nombre: "⚔️ Retos · elegir juego", payload: buildElegirJuego() },
        {
            slug: "retos-pasos-rival",
            nombre: "⚔️ Retos · elegir rival",
            payload: buildElegirRival("d_ppt", "Duelo de 🪨 **Piedra, papel o tijera**. Elige a quién retas, o lánzalo **abierto**."),
        },
        {
            slug: "retos-mano-blackjack",
            nombre: "⚔️ Retos · tu mano de blackjack (privada)",
            payload: vistaManoBlackjack(retosMuestras.blackjack, "r1"),
        },
        {
            slug: "retos-porra-ganadora",
            nombre: "⚔️ Retos · elegir opción ganadora (admin)",
            payload: elegirGanadoraPorra(retosMuestras.porraAbierta),
        },
        { slug: "retos-cara-a-cara-selector", nombre: "⚔️ Retos · elegir rival del cara a cara", payload: elegirRivalCaraACara() },
        {
            slug: "retos-cara-a-cara",
            nombre: "⚔️ Retos · cara a cara",
            payload: vistaCaraACara("ana", "marta", retos.caraACara("ana", "marta")),
        },
        {
            slug: "retos-cara-a-cara-vacio",
            nombre: "⚔️ Retos · cara a cara sin retos",
            payload: vistaCaraACara("r2", "r3", retos.caraACara("r2", "r3")),
        },
        {
            slug: "reto-publico-partido",
            nombre: "⚔️ Reto público · partido pendiente",
            payload: mensajeReto(retosMuestras.partidoPendiente, { mencion: "<@r2>, <@r1> te ha retado." }),
        },
        {
            slug: "reto-publico-partido-juego",
            nombre: "⚔️ Reto público · partido en juego",
            payload: mensajeReto(retosMuestras.partidoEnJuego),
        },
        { slug: "reto-publico-duelo", nombre: "⚔️ Reto público · duelo pendiente", payload: mensajeReto(retosMuestras.dueloPendiente) },
        { slug: "reto-publico-duelo-juego", nombre: "⚔️ Reto público · duelo en juego", payload: mensajeReto(retosMuestras.dueloEnJuego) },
        { slug: "reto-publico-ganado", nombre: "⚔️ Reto público · resuelto (gana quien retó)", payload: mensajeReto(retosMuestras.ganado) },
        { slug: "reto-publico-perdido", nombre: "⚔️ Reto público · resuelto (gana el rival)", payload: mensajeReto(retosMuestras.perdido) },
        {
            slug: "reto-publico-blackjack",
            nombre: "⚔️ Reto público · duelo de blackjack en juego",
            payload: mensajeReto(retosMuestras.blackjack),
        },
        {
            slug: "reto-publico-cancelado",
            nombre: "⚔️ Reto público · cancelado (devuelto)",
            payload: mensajeReto(retosMuestras.canceladoPub),
        },
        { slug: "reto-publico-porra", nombre: "⚔️ Reto público · porra abierta", payload: mensajeReto(retosMuestras.porraAbierta) },
        { slug: "reto-publico-porra-cerrada", nombre: "⚔️ Reto público · porra cerrada", payload: mensajeReto(retosMuestras.porraCerrada) },
        {
            slug: "reto-publico-porra-resuelta",
            nombre: "⚔️ Reto público · porra resuelta",
            payload: mensajeReto(retosMuestras.porraResuelta),
        },
        {
            slug: "reto-publico-porra-devuelta",
            nombre: "⚔️ Reto público · porra devuelta",
            payload: mensajeReto(retosMuestras.porraDevuelta),
        },
        {
            slug: "reto-publico-largo",
            nombre: "⚔️ Reto público · partido con nombres largos",
            payload: mensajeReto(retosMuestras.partidoLargo),
        },
        { slug: "partida-blackjack", nombre: "🃏 Una partida · blackjack", payload: await escenaPartida() },
        ...(await escenasBlackjack()),
        { slug: "ruleta-elegir-tipo", nombre: "🎡 Ruleta · elegir tipo de apuesta", payload: panelesRuleta.elegir },
        { slug: "ruleta-docenas", nombre: "🎡 Ruleta · docenas", payload: panelesRuleta.docenas },
        { slug: "ruleta-rangos", nombre: "🎡 Ruleta · número exacto · rango", payload: panelesRuleta.rangos },
        { slug: "ruleta-numeros", nombre: "🎡 Ruleta · número exacto · desplegable", payload: panelesRuleta.numeros },
        { slug: "ruleta-calle", nombre: "🎡 Ruleta · calle", payload: panelesRuleta.calle },
        { slug: "ruleta-monto-color", nombre: "🎡 Ruleta · importe (color)", payload: panelesRuleta.montoColor },
        { slug: "ruleta-monto-docena", nombre: "🎡 Ruleta · importe (docena)", payload: panelesRuleta.montoDocena },
        { slug: "ruleta-monto-numero", nombre: "🎡 Ruleta · importe (número exacto)", payload: panelesRuleta.montoNumero },
        { slug: "ruleta-monto-calle", nombre: "🎡 Ruleta · importe (calle)", payload: panelesRuleta.montoCalle },
        {
            slug: "ruleta-girando",
            nombre: "🎡 Ruleta · girando (GIF y fotograma final en PNG)",
            payload: ruletaGanar.giro,
            pngFinal: () => pngFinalRuleta(17),
        },
        { slug: "ruleta-ganar", nombre: "🎡 Ruleta · ganar (sale el 17 al negro)", payload: ruletaGanar.resultado },
        { slug: "ruleta-perder", nombre: "🎡 Ruleta · perder (sale el 17 al rojo)", payload: ruletaPerder.resultado },
        { slug: "ruleta-cero", nombre: "🎡 Ruleta · sale el 0", payload: ruletaCero.resultado },
        { slug: "ruleta-36", nombre: "🎡 Ruleta · sale el 36", payload: ruleta36.resultado },
        { slug: "tragaperras-girando", nombre: "🎰 Tragaperras · girando (GIF)", payload: tpTriple.giro },
        { slug: "tragaperras-sin-premio", nombre: "🎰 Tragaperras · sin premio", payload: tpSinPremio.resultado },
        { slug: "tragaperras-doble-recupera", nombre: "🎰 Tragaperras · doble que recupera", payload: tpDobleRecupera.resultado },
        { slug: "tragaperras-doble", nombre: "🎰 Tragaperras · doble con premio", payload: tpDoble.resultado },
        { slug: "tragaperras-triple", nombre: "🎰 Tragaperras · triple campana", payload: tpTriple.resultado },
        { slug: "tragaperras-jackpot", nombre: "🎰 Tragaperras · jackpot", payload: tpJackpot.resultado },
        { slug: "tragaperras-auto-progreso", nombre: "🎰 Tragaperras · automática en marcha", payload: tpAuto.progreso },
        { slug: "tragaperras-auto-resumen", nombre: "🎰 Tragaperras · resumen de la automática", payload: tpAuto.final },
        { slug: "tragaperras-bote", nombre: "🎰 Tragaperras · elegir apuesta y bote", payload: tpBote },
        { slug: "tragaperras-jackpots", nombre: "🎰 Tragaperras · jackpots", payload: tpJackpots },
        { slug: "tragaperras-ayuda", nombre: "🎰 Tragaperras · ayuda", payload: tpAyuda },
        { slug: "adivinar-ronda1", nombre: "🃏 Adivinar · ronda 1 (color)", payload: advRonda1.inicio },
        { slug: "adivinar-ronda2", nombre: "🃏 Adivinar · ronda 2 (mayor o menor)", payload: advRonda2.pasos.at(-1) },
        { slug: "adivinar-ronda3", nombre: "🃏 Adivinar · ronda 3 (dentro o fuera)", payload: advRonda3.pasos.at(-1) },
        { slug: "adivinar-ronda4", nombre: "🃏 Adivinar · ronda 4 (palo)", payload: advRonda4.pasos.at(-1) },
        { slug: "adivinar-gana", nombre: "🃏 Adivinar · ganar las cuatro", payload: advGana.pasos.at(-1) },
        { slug: "adivinar-pierde-ronda1", nombre: "🃏 Adivinar · pierde en la ronda 1", payload: advPierde1.pasos.at(-1) },
        { slug: "adivinar-pierde-ronda2", nombre: "🃏 Adivinar · pierde en la ronda 2", payload: advPierde2.pasos.at(-1) },
        { slug: "adivinar-pierde-ronda4", nombre: "🃏 Adivinar · pierde en la ronda 4", payload: advPierde4.pasos.at(-1) },
        { slug: "adivinar-retiro-ronda3", nombre: "🃏 Adivinar · retirarse en la ronda 3", payload: advRetiro3.pasos.at(-1) },
        { slug: "adivinar-retiro-ronda4", nombre: "🃏 Adivinar · retirarse en la ronda 4", payload: advRetiro4.pasos.at(-1) },
        { slug: "adivinar-apuesta-larga", nombre: "🃏 Adivinar · apuesta larga (100.000)", payload: advLarga.pasos.at(-1) },
        { slug: "rasca-uvas", nombre: "🎟️ Rasca · tres uvas ×8", payload: rascaUvas },
        { slug: "rasca-diamante", nombre: "🎟️ Rasca · tres diamantes ×30 (apuesta larga)", payload: rascaDiamante },
        { slug: "rasca-perdida", nombre: "🎟️ Rasca · sin premio", payload: rascaPerdida },
        { slug: "ppt-gana", nombre: "✂️ PPT · ganar", payload: pptGana },
        { slug: "ppt-pierde", nombre: "✂️ PPT · perder", payload: pptPierde },
        { slug: "ppt-empata", nombre: "✂️ PPT · empate", payload: pptEmpata },
        { slug: "ppt-serie-mano1", nombre: "✂️ PPT al mejor de 3 · tras la mano 1", payload: pptSerieGana.inicio },
        { slug: "ppt-serie-gana", nombre: "✂️ PPT al mejor de 3 · gana la serie", payload: pptSerieGana.siguientes.at(-1) },
        { slug: "ppt-serie-pierde", nombre: "✂️ PPT al mejor de 3 · pierde la serie", payload: pptSeriePierde.siguientes.at(-1) },
        { slug: "ppt-serie-empata-mano2", nombre: "✂️ PPT al mejor de 3 · 1—1 tras la mano 2", payload: pptSerieEmpata.siguientes[0] },
        { slug: "ppt-serie-empata", nombre: "✂️ PPT al mejor de 3 · serie empatada", payload: pptSerieEmpata.siguientes.at(-1) },
        { slug: "doble-gana", nombre: "🎲 Doble o nada · gana (cara)", payload: dobleGana },
        { slug: "doble-pierde", nombre: "🎲 Doble o nada · pierde (cruz)", payload: doblePierde },
        { slug: "doble-larga-gana", nombre: "🎲 Doble o nada · gana con 100.000", payload: dobleLargaGana },
        { slug: "doble-larga-pierde", nombre: "🎲 Doble o nada · pierde con 100.000", payload: dobleLargaPierde },
    ];
    for (const escena of escenas) {
        const base = path.join(outDir, escena.slug);
        fs.writeFileSync(`${base}.html`, renderHtml(escena), "utf8");
        const salidas = [];
        const imagenes = imagenesDe(escena.payload);
        if (imagenes.size) {
            const primero = escena.payload.files[0];
            const datos = Buffer.isBuffer(primero.attachment) ? primero.attachment : Buffer.from(primero.attachment);
            if ((primero.name || "").toLowerCase().endsWith(".gif")) {
                fs.writeFileSync(`${base}.gif`, datos);
                salidas.push(`${base}.gif`);
                if (escena.pngFinal) {
                    fs.writeFileSync(`${base}.png`, escena.pngFinal());
                    salidas.push(`${base}.png`);
                }
            } else {
                fs.writeFileSync(`${base}.png`, datos);
                salidas.push(`${base}.png`);
            }
        } else {
            try {
                const svg = svgDe(escena.payload);
                fs.writeFileSync(`${base}.png`, new Resvg(svg).render().asPng());
                salidas.push(`${base}.png`);
            } catch (e) {
                console.warn(`No se pudo sacar el PNG de ${escena.slug}: ${e.message}`);
            }
        }
        console.log(`${escena.slug}: ${base}.html${salidas.length ? ` y ${salidas.join(" y ")}` : ""}`);
    }
    guardarMuestrasTragaperras([
        ["sin-premio", tpSinPremio.giro],
        ["doble", tpDoble.giro],
        ["triple", tpTriple.giro],
        ["jackpot", tpJackpot.giro],
    ]);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
