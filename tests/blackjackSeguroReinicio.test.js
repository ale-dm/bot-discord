// Blackjack: el seguro se apunta como dinero en juego y un reinicio lo devuelve como se pagó (#1044).
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const { descontarApuesta } = require("../src/systems/casinoTransactions");
const bj = require("../src/systems/blackjack");
const cobros = require("../src/systems/blackjackCobros");
const blackjack = require("../src/juegos/casino/blackjack");
const { partidasBJ } = require("../src/juegos/casino/blackjackMesa");
const { titulo: tituloV2 } = require("./helpers/v2");

const EFIMERO = 64;
const realNuevaPartida = bj.nuevaPartida;
const c = (value) => ({ value, suit: "♠️", display: String(value) });
let n = 0;
const usuarios = [];

function jugador(efectivo = 1000, negro = 0) {
    const id = `bj-seg-${++n}`;
    usuarios.push(id);
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, negro = ? WHERE userId = ?").run(efectivo, negro, id);
    return id;
}
const saldos = (id) => {
    const { efectivo, negro } = dinero.cuenta(id);
    return { efectivo, negro };
};
const filaActiva = (id) =>
    db.prepare("SELECT apuesta, negro FROM casino_partidas_activas WHERE userId = ? AND juego = 'blackjack'").get(id);
function conBaraja(valores) {
    jest.spyOn(bj, "nuevaPartida").mockImplementationOnce((o) => realNuevaPartida({ ...o, baraja: valores.map(c), rng: () => 0 }));
}
function interaccion(userId, extra = {}) {
    const respuestas = [];
    return {
        respuestas,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId: null,
        options: { getInteger: () => 100 },
        reply: jest.fn(async (p) => respuestas.push(p)),
        update: jest.fn(async (p) => respuestas.push(p)),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async (p) => respuestas.push(p)),
        ...extra,
    };
}
async function empezar(userId) {
    const i = interaccion(userId);
    await blackjack.run(null, i);
    return i;
}
async function pulsar(userId, customId) {
    const i = interaccion(userId, { customId });
    await blackjack.handleButton(null, i);
    return i;
}

afterEach(() => {
    jest.restoreAllMocks();
    for (const u of usuarios.splice(0)) {
        activeGames.cerrar(u, "blackjack");
        delete partidasBJ[u];
    }
});

test("cobrarSeguro apunta el seguro y un reinicio lo devuelve respetando la parte de dinero negro", () => {
    const u = jugador(1000, 120);
    const cobro = descontarApuesta(u, 100, null, "blackjack"); // 100 negros: quedan 20 negros y 1000 de efectivo
    activeGames.registrar(u, "blackjack", null, 100, cobro.negro);
    const state = { apuesta: 100, negro: cobro.negro, guildId: null };

    const seguro = cobros.cobrarSeguro(u, null, state);
    expect(seguro.exito).toBe(true);
    expect(seguro.negro).toBe(20); // el seguro de 50: 20 negros y 30 de efectivo
    expect(state.negro).toBe(120);
    expect(filaActiva(u)).toEqual({ apuesta: 150, negro: 120 });

    expect(activeGames.reembolsarPendientes()).toBe(1);
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 120 });
});

test("un seguro ya liquidado no se devuelve al reiniciar, y pulsarlo dos veces no cobra dos veces", async () => {
    const u = jugador(1000, 150); // la apuesta (100) y el seguro (50) salen de dinero negro
    conBaraja([10, 8, 11, 5, 10, 10]); // crupier A+5: no tiene blackjack, el seguro se pierde
    const inicio = await empezar(u);
    expect(tituloV2(inicio.respuestas.at(-1))).toBe("🃏 Blackjack - ¿Seguro?");
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 50 });

    await pulsar(u, "bj_insure");
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    expect(partidasBJ[u].negro).toBe(100);
    expect(filaActiva(u)).toEqual({ apuesta: 100, negro: 100 });

    const otra = await pulsar(u, "bj_insure");
    expect(otra.respuestas.at(-1)).toEqual({ content: "No hay ningún seguro que decidir.", flags: EFIMERO });
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });

    // Tras un reinicio solo se devuelve la apuesta base, no el seguro que ya se perdió.
    delete partidasBJ[u];
    expect(activeGames.reembolsarPendientes()).toBe(1);
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 100 });
});
