// Blackjack y adivinar (#1046): se responde dentro de los 3 s aunque el dibujo tarde y, si la respuesta inicial falla,
// la apuesta se devuelve y la partida queda libre (sin poder jugarla gratis).
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const bj = require("../src/systems/blackjack");
const blackjack = require("../src/juegos/casino/blackjack");
const dibujoMesa = require("../src/juegos/casino/blackjackDibujo");
const { partidasBJ } = require("../src/juegos/casino/blackjackMesa");
const adivinar = require("../src/juegos/casino/adivinar");
const dibujoAdivinar = require("../src/juegos/casino/adivinarDibujo");
const { titulo: tituloV2 } = require("./helpers/v2");

const EFIMERO = 64;
const realNuevaPartida = bj.nuevaPartida;
const c = (value) => ({ value, suit: "♠️", display: String(value) });
let n = 0;
const usuarios = [];

function jugador(efectivo = 1000, negro = 0) {
    const id = `resp-ini-${++n}`;
    usuarios.push(id);
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, negro = ? WHERE userId = ?").run(efectivo, negro, id);
    return id;
}
const saldos = (id) => {
    const { efectivo, negro } = dinero.cuenta(id);
    return { efectivo, negro };
};
const filasActivas = (id, juego) =>
    db.prepare("SELECT apuesta, negro FROM casino_partidas_activas WHERE userId = ? AND juego = ?").all(id, juego);
function conBaraja(valores) {
    jest.spyOn(bj, "nuevaPartida").mockImplementationOnce((o) => realNuevaPartida({ ...o, baraja: valores.map(c), rng: () => 0 }));
}
function interaccion(userId, extra = {}) {
    const respuestas = [];
    return {
        respuestas,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        guildId: null,
        message: { interaction: { user: { id: userId } } },
        options: {
            getInteger: (nombre) => (nombre === "apuesta" ? 100 : null),
            getString: () => null,
        },
        reply: jest.fn(async (p) => respuestas.push(p)),
        update: jest.fn(async (p) => respuestas.push(p)),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async (p) => respuestas.push(p)),
        followUp: jest.fn(async () => {}),
        ...extra,
    };
}
function bloquearDibujo(modulo, metodo) {
    const real = modulo[metodo];
    let soltar;
    let marcar;
    const bloqueo = new Promise((r) => {
        soltar = r;
    });
    const empezado = new Promise((r) => {
        marcar = r;
    });
    jest.spyOn(modulo, metodo).mockImplementationOnce(async (...args) => {
        marcar();
        await bloqueo;
        return real.apply(modulo, args);
    });
    return { soltar, empezado };
}
afterEach(() => {
    jest.restoreAllMocks();
    for (const u of usuarios.splice(0)) {
        activeGames.cerrar(u, "blackjack");
        activeGames.cerrar(u, "adivinar");
        delete partidasBJ[u];
        adivinar.__test.partidas.delete(u);
    }
});

describe("interacción respondida dentro de los 3 s", () => {
    test("blackjack difiere la respuesta antes de dibujar la mesa y la edita al terminar", async () => {
        const u = jugador();
        conBaraja([10, 9, 10, 7]);
        const { soltar, empezado } = bloquearDibujo(dibujoMesa, "renderizarMesa");
        const i = interaccion(u);
        const p = blackjack.run(null, i);
        await empezado;
        const diferidoAntesDeDibujar = i.deferReply.mock.calls.length;
        soltar();
        await p;
        expect(diferidoAntesDeDibujar).toBe(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        expect(tituloV2(i.editReply.mock.calls[0][0])).toBe("🃏 Blackjack");
        expect(saldos(u)).toEqual({ efectivo: 900, negro: 0 });
    });

    test("adivinar difiere la respuesta antes de dibujar la escena y la edita al terminar", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador();
        const { soltar, empezado } = bloquearDibujo(dibujoAdivinar, "renderizarEscena");
        const i = interaccion(u);
        const p = adivinar.run(null, i);
        await empezado;
        const diferidoAntesDeDibujar = i.deferReply.mock.calls.length;
        soltar();
        await p;
        expect(diferidoAntesDeDibujar).toBe(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        expect(tituloV2(i.editReply.mock.calls[0][0])).toMatch(/Ronda 1\/4/);
        expect(saldos(u)).toEqual({ efectivo: 900, negro: 0 });
    });
});

describe("si falla la respuesta inicial", () => {
    test("blackjack devuelve la apuesta como se pagó, libera la partida y no deja jugar la fallida", async () => {
        const u = jugador(0, 100); // toda con dinero negro
        conBaraja([10, 9, 10, 7]);
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        const i = interaccion(u, { reply: caido, editReply: caido });
        await expect(blackjack.run(null, i)).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldos(u)).toEqual({ efectivo: 0, negro: 100 });
        expect(partidasBJ[u]).toBeUndefined();
        expect(filasActivas(u, "blackjack")).toEqual([]);
        expect(activeGames.reembolsarPendientes()).toBe(0);

        // La partida fallida no se puede jugar.
        const stand = interaccion(u, { customId: "bj_stand" });
        await blackjack.handleButton(null, stand);
        expect(stand.update).not.toHaveBeenCalled();
        expect(stand.reply).not.toHaveBeenCalled();

        // Y se puede empezar otra, cobrando una sola vez.
        conBaraja([10, 8, 10, 7]);
        const otra = interaccion(u);
        await blackjack.run(null, otra);
        expect(tituloV2(otra.editReply.mock.calls[0][0])).toBe("🃏 Blackjack");
        expect(saldos(u)).toEqual({ efectivo: 0, negro: 0 });
        expect(filasActivas(u, "blackjack")).toEqual([{ apuesta: 100, negro: 100 }]);
    });

    test("adivinar devuelve la apuesta, libera la partida y no deja jugar la fallida", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador();
        const caido = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        const i = interaccion(u, { reply: caido, editReply: caido });
        await expect(adivinar.run(null, i)).resolves.toBeUndefined();
        expect(caido).toHaveBeenCalledTimes(2);
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
        expect(adivinar.__test.partidas.has(u)).toBe(false);
        expect(filasActivas(u, "adivinar")).toEqual([]);
        expect(activeGames.reembolsarPendientes()).toBe(0);

        // La partida fallida no se puede jugar.
        const boton = interaccion(u, { customId: "adivinar_color_rojo" });
        await adivinar.handleButton(null, boton);
        expect(boton.update).not.toHaveBeenCalled();
        expect(boton.reply.mock.calls[0][0].content).toContain("No tienes una partida activa");

        // Y se puede empezar otra, cobrando una sola vez.
        const otra = interaccion(u);
        await adivinar.run(null, otra);
        expect(tituloV2(otra.editReply.mock.calls[0][0])).toMatch(/Ronda 1\/4/);
        expect(saldos(u)).toEqual({ efectivo: 900, negro: 0 });
        expect(filasActivas(u, "adivinar")).toEqual([{ apuesta: 100, negro: 0 }]);
    });
});

test("los avisos privados siguen siendo privados y no se difieren", async () => {
    const u = jugador();
    conBaraja([10, 6, 10, 7]);
    const inicio = interaccion(u);
    await blackjack.run(null, inicio);
    expect(inicio.deferReply).toHaveBeenCalledTimes(1);
    const tip = interaccion(u, { customId: "bj_tip" });
    await blackjack.handleButton(null, tip);
    expect(tip.reply.mock.calls[0][0].flags & EFIMERO).toBe(EFIMERO);
    expect(tip.deferReply).not.toHaveBeenCalled();

    const sinSaldo = jugador(50);
    const i = interaccion(sinSaldo);
    await blackjack.run(null, i);
    expect(i.deferReply).not.toHaveBeenCalled();
    expect(i.reply.mock.calls[0][0].flags & EFIMERO).toBe(EFIMERO);
});
