// 🥷 Las devoluciones vuelven al sitio del que salió el dinero: lo que se pagó con dinero negro (que se gasta primero) vuelve
// como dinero negro, y el resto, al efectivo. Cancelar, retirar, reembolsos del exchange, sistemas, quinielas, bingo y casino.
process.env.ODDS_API_KEY = "clave-de-prueba";

const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const { cobrarApuesta } = require("../src/systems/apuestas/apostar");
const cancelar = require("../src/systems/apuestas/cancelar");
const cancelarCombinada = require("../src/systems/apuestas/cancelarCombinada");
const combinadas = require("../src/systems/apuestas/combinadas");
const sistemas = require("../src/systems/apuestas/sistemas");
const cashout = require("../src/systems/apuestas/cashout");
const exchange = require("../src/systems/apuestas/exchange");
const quinielas = require("../src/systems/apuestas/quinielas");
const { caducarSinResultado } = require("../src/systems/apuestas/liquidacion/caducidad");
const impuestos = require("../src/systems/impuestos");
const bingo = require("../src/systems/bingo");
const activeGames = require("../src/systems/activeGames");
const pptSerie = require("../src/systems/casino/pptSerie");
const ppt = require("../src/systems/casino/ppt");
const blackjackCobros = require("../src/systems/blackjackCobros");
const { descontarApuesta, descontarExtra } = require("../src/systems/casinoTransactions");

const G = "g-devoluciones";
const guildSettings = require("../src/systems/guildSettings");
guildSettings.setSetting(G, "logros.enabled", false);
guildSettings.setSetting(G, "pase.activo", false);
const FUTURO = "2099-01-01T20:00:00.000Z";
let n = 0;

/** Alguien con justo esos dos saldos. */
function persona(efectivo, negro) {
    const u = `dn-${++n}`;
    dinero.asegurarCuenta(u);
    db.prepare("UPDATE banco SET enMano = ?, negro = ? WHERE userId = ?").run(efectivo, negro, u);
    return u;
}
const saldos = (u) => {
    const { efectivo, negro } = dinero.cuenta(u);
    return { efectivo, negro };
};
function partido() {
    const id = `dnp-${++n}`;
    db.prepare(
        `INSERT INTO apuestas_partidos (match_id, deporte, home_team, away_team, start_time, estado, cuota_home, cuota_draw, cuota_away, cuotas_ts)
         VALUES (?, 'laliga', 'Betis', 'Sevilla', ?, 'abierto', 2, 3, 4, ?)`,
    ).run(id, FUTURO, Date.now());
    return id;
}
const fila = (id) => db.prepare("SELECT * FROM apuestas_partidos WHERE match_id = ?").get(id);
function apostar(u, cantidad, matchId = partido()) {
    cobrarApuesta({ userId: u, match_id: matchId, match: fila(matchId), eleccion: "home", cantidad, cuota: 2, linea: null });
    return db.prepare("SELECT id FROM apuestas_usuario WHERE user_id = ? AND match_id = ?").pluck().get(u, matchId);
}
function boleto(u, partidos = 2) {
    const ids = Array.from({ length: partidos }, partido);
    for (const id of ids) combinadas.sumar(u, id, "home");
    return ids;
}
/** Caduca solo esos partidos (los demás del fichero empiezan en 2099). */
function caducar(...ids) {
    for (const id of ids) db.prepare("UPDATE apuestas_partidos SET start_time = '2000-01-01T00:00:00.000Z' WHERE match_id = ?").run(id);
    caducarSinResultado("2001-01-01T00:00:00.000Z", { reembolsos: 0, caducados: 0, pagos: [], retosCerrados: [] });
}

describe("devolver", () => {
    test("la parte negra vuelve al negro y el resto al efectivo", () => {
        const u = persona(0, 0);
        expect(dinero.devolver(u, 100, 30)).toBe(30);
        expect(saldos(u)).toEqual({ efectivo: 70, negro: 30 });
    });

    test("si se devuelve menos de lo que se pagó en negro, vuelve todo como negro", () => {
        const u = persona(0, 0);
        expect(dinero.devolver(u, 50, 80)).toBe(50);
        expect(saldos(u)).toEqual({ efectivo: 0, negro: 50 });
    });

    test("sin parte negra, todo al efectivo", () => {
        const u = persona(0, 0);
        dinero.devolver(u, 50);
        expect(saldos(u)).toEqual({ efectivo: 50, negro: 0 });
    });
});

describe("apuestas a partidos", () => {
    test("cancelar una apuesta suelta devuelve el negro como negro y lo dice", () => {
        const u = persona(1000, 60);
        const r = cancelar.cancelar(u, apostar(u, 100)); // 60 negro + 40 efectivo; comisión de 10
        expect(r).toMatchObject({ ok: true, devolucion: 90 });
        expect(r.mensaje).toContain("**60** vuelven a tu 🥷 dinero negro");
        expect(saldos(u)).toEqual({ efectivo: 990, negro: 60 });
    });

    test("cancelar una apuesta pagada solo con efectivo no menciona el dinero negro", () => {
        const u = persona(1000, 0);
        const r = cancelar.cancelar(u, apostar(u, 100));
        expect(r.mensaje).not.toContain("dinero negro");
        expect(saldos(u)).toEqual({ efectivo: 990, negro: 0 });
    });

    test("cancelar una combinada deja los dos saldos como estaban", () => {
        const u = persona(1000, 60);
        boleto(u);
        const { id } = combinadas.apostar(G, u, 100);
        expect(saldos(u)).toEqual({ efectivo: 960, negro: 0 });
        expect(cancelarCombinada.cancelar(u, id).mensaje).toContain("**60** vuelven a tu 🥷 dinero negro");
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 60 });
    });

    test("retirar una apuesta antes de tiempo no convierte el negro en efectivo", () => {
        const u = persona(0, 100);
        const oferta = cashout.ofrecer(u, "a", apostar(u, 100));
        expect(oferta).toMatchObject({ ok: true, valor: 92 });
        expect(cashout.confirmar(u, oferta.token).ok).toBe(true);
        expect(saldos(u)).toEqual({ efectivo: 0, negro: 92 });
    });

    test("un partido sin resultado devuelve la apuesta y la combinada como se pagaron", () => {
        const u = persona(1000, 60);
        const m = partido();
        apostar(u, 100, m);
        const v = persona(1000, 60);
        const [a] = boleto(v);
        combinadas.apostar(G, v, 100);
        caducar(m, a);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 60 });
        expect(saldos(v)).toEqual({ efectivo: 1000, negro: 60 });
    });

    test("un sistema sin ningún partido jugado se devuelve como se pagó", () => {
        const u = persona(1000, 60);
        const ids = boleto(u, 3);
        expect(sistemas.apostar(G, u, 2, 50).ok).toBe(true); // 3 combinaciones de 50
        expect(saldos(u)).toEqual({ efectivo: 910, negro: 0 });
        caducar(...ids);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 60 });
    });

    test("una quiniela sin resultados se devuelve como se pagó", () => {
        const u = persona(1000, 60);
        const { lastInsertRowid: q } = db
            .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('laliga', 'J-dn', 'abierta', '2000-01-01')")
            .run();
        db.prepare(
            "INSERT INTO quiniela_partidos (quiniela_id, orden, match_id, home_team, away_team, start_time) VALUES (?, 1, 'dn-q', 'A', 'B', '2000-01-01T00:00:00.000Z')",
        ).run(q);
        expect(quinielas.apostarQuiniela({ userId: u, quinielaId: q, pronosticos: "1", cantidad: 100 })).toBe(true);
        caducar();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 60 });
    });
});

describe("exchange", () => {
    const publicar = (u, matchId, cantidad) => exchange.publicar({ userId: u, matchId, eleccion: "home", cuota: 2, cantidad });
    const enContra = (u, matchId, cantidad) => exchange.casar({ userId: u, matchId, eleccion: "home", cuotaMax: 2, cantidad });

    test("cancelar una orden sin cruzar deja los dos saldos como estaban", () => {
        const u = persona(10_000, 60);
        const { id } = publicar(u, partido(), 100);
        expect(exchange.cancelar(u, id)).toEqual({ ok: true, devuelto: 100 });
        expect(saldos(u)).toEqual({ efectivo: 10_000, negro: 60 });
    });

    test("si se cruza una parte y el partido se anula, el negro vuelve una sola vez y nadie gana ni pierde", () => {
        const u = persona(10_000, 60);
        const v = persona(10_000, 25);
        const m = partido();
        const { id } = publicar(u, m, 100);
        expect(enContra(v, m, 30).ok).toBe(true);
        exchange.cancelar(u, id); // devuelve los 70 sin cruzar: 60 negros y 10 de efectivo
        expect(saldos(u)).toEqual({ efectivo: 9970, negro: 60 });
        caducar(m);
        expect(saldos(u)).toEqual({ efectivo: 10_000, negro: 60 });
        expect(saldos(v)).toEqual({ efectivo: 10_000, negro: 25 });
    });

    test("ir en contra de varias órdenes reparte el negro entre los cruces", () => {
        const v = persona(10_000, 40);
        const m = partido();
        for (let i = 0; i < 2; i++) publicar(persona(10_000, 0), m, 30);
        expect(enContra(v, m, 60).ok).toBe(true);
        expect(db.prepare("SELECT negro FROM exchange_cruces WHERE contraparte_id = ? ORDER BY id").pluck().all(v)).toEqual([30, 10]);
        caducar(m);
        expect(saldos(v)).toEqual({ efectivo: 10_000, negro: 40 });
    });
});

describe("bingo y casino", () => {
    test("una sala de bingo sin gente devuelve la entrada como se pagó", () => {
        const u = persona(1000, 10);
        const { partida } = bingo.abrir({ guildId: G, channelId: "c", userId: u });
        expect(dinero.negro(u)).toBe(0);
        expect(bingo.empezar(partida.id).cancelada).toBe(true);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 10 });
    });

    test("una partida interrumpida por un reinicio devuelve la apuesta y lo añadido después como se pagaron", () => {
        const u = persona(1000, 150);
        const cobro = descontarApuesta(u, 100, G, "blackjack");
        activeGames.registrar(u, "blackjack", G, 100, cobro.negro);
        const extra = descontarExtra(u, 100, G); // 50 negro + 50 efectivo
        activeGames.sumarApuesta(u, "blackjack", 100, extra.negro);
        expect(activeGames.reembolsarPendientes()).toBe(1);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 150 });
    });

    test("una serie de piedra, papel o tijera abandonada devuelve la apuesta como se pagó", () => {
        const u = persona(1000, 30);
        const cobro = descontarApuesta(u, 100, G, "ppt");
        pptSerie.iniciar(u, G, 100, { negro: cobro.negro });
        pptSerie.abandonar(u);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 30 });
    });

    test("un empate a piedra, papel o tijera deja los dos saldos como estaban, y una victoria se cobra en efectivo", () => {
        const u = persona(1000, 30);
        let cobro = descontarApuesta(u, 100, G, "ppt");
        ppt.liquidarJugada(u, G, 100, "empate", "papel", "papel", cobro.negro);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 30 });
        cobro = descontarExtra(u, 100, G);
        ppt.liquidarJugada(u, G, 100, "victoria", "papel", "piedra", cobro.negro);
        const { impuesto } = impuestos.calcularImpuesto(G, "casino", 100);
        expect(saldos(u)).toEqual({ efectivo: 1130 - impuesto, negro: 0 });
    });

    /** Una mano de blackjack de 100 ya cobrada. */
    const mano = (u) => ({ apuesta: 100, guildId: G, userHand: [], botHand: [], negro: descontarExtra(u, 100, G).negro });

    test("empatar dos naturales al blackjack devuelve la apuesta como se pagó", () => {
        const u = persona(1000, 60);
        blackjackCobros.cobrarNatural(u, G, mano(u), "empate_blackjack");
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 60 });
    });

    test("rendirse al blackjack devuelve la mitad, empezando por el dinero negro", () => {
        const u = persona(1000, 60);
        blackjackCobros.cobrarRendicion(u, mano(u), 50);
        expect(saldos(u)).toEqual({ efectivo: 960, negro: 50 });
    });

    test("si empatan las dos manos de un split, el dinero negro vuelve una sola vez", () => {
        const u = persona(1000, 130);
        const state = mano(u);
        state.negro += blackjackCobros.cobrarExtraBJ(u, G, 100).negro;
        for (const n of [1, 2]) blackjackCobros.liquidarManoSplit(u, G, state, { cartas: [], resultado: "empate" }, n, 18);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 130 });
    });
});
