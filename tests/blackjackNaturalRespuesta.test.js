// #1060: si falla la respuesta inicial de un blackjack natural, la mano ya está liquidada y cerrada;
// se reintenta solo con texto o se avisa en privado del resultado, sin devolver ni pagar dos veces.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const bj = require("../src/systems/blackjack");
const blackjack = require("../src/juegos/casino/blackjack");
const blackjackDibujo = require("../src/juegos/casino/blackjackDibujo");
const { partidasBJ } = require("../src/juegos/casino/blackjackMesa");
const juegos = require("../src/commands/juegos/juegos");

const EFIMERO = MessageFlags.Ephemeral;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const realNuevaPartida = bj.nuevaPartida;
const c = (value) => ({ value, suit: "♠️", display: String(value) });
let n = 0;
const usuarios = [];

function jugador(efectivo = 1000, negro = 0) {
    const id = `bj-nat-${++n}`;
    usuarios.push(id);
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, negro = ? WHERE userId = ?").run(efectivo, negro, id);
    return id;
}
const saldos = (id) => {
    const { efectivo, negro } = dinero.cuenta(id);
    return { efectivo, negro };
};
const filasBJ = (id) => db.prepare("SELECT apuesta, resultado FROM casino WHERE userId = ? AND juego = 'blackjack' ORDER BY rowid").all(id);
function conBaraja(valores) {
    jest.spyOn(bj, "nuevaPartida").mockImplementationOnce((o) => realNuevaPartida({ ...o, baraja: valores.map(c), rng: () => 0 }));
}
function interaccion(userId, extra = {}) {
    const i = {
        id: `nat-int-${++n}`,
        guildId: null,
        user: { id: userId, username: userId, tag: `${userId}#0` },
        message: { id: "m-panel", interaction: { user: { id: userId } } },
        options: { getInteger: (k) => (k === "apuesta" ? 100 : null), getString: () => null },
        reply: jest.fn(async () => ({})),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: "m-editado" })),
        deleteReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "m-aviso" })),
        ...extra,
    };
    return i;
}
const caido = async () => {
    throw new Error("Discord no responde");
};
const avisoDe = (i) => i.followUp.mock.calls[0]?.[0];

beforeEach(() => {
    jest.spyOn(blackjackDibujo, "renderizarMesa").mockResolvedValue(PNG);
});

afterEach(() => {
    jest.restoreAllMocks();
    for (const u of usuarios.splice(0)) {
        activeGames.cerrar(u, "blackjack");
        delete partidasBJ[u];
    }
});

test("comando: si falla el envío con imagen, reintenta solo con texto y enseña el natural", async () => {
    const u = jugador();
    conBaraja([11, 10, 10, 7]);
    const llamadas = [];
    const editReply = jest.fn(async (p) => {
        llamadas.push(p);
        if (llamadas.length === 1 && p.files) throw new Error("Discord no acepta el adjunto");
        return {};
    });
    const i = interaccion(u, { editReply });
    await blackjack.run(null, i);
    expect(llamadas).toHaveLength(2);
    expect(llamadas[0].files).toHaveLength(1);
    expect(llamadas[1].files).toBeUndefined();
    expect(i.followUp).not.toHaveBeenCalled();
    expect(saldos(u)).toEqual({ efectivo: 1150, negro: 0 });
    expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: 150 }]);
});

test("comando: si tampoco se puede enseñar el natural, avisa en privado del resultado y no devuelve ni paga dos veces", async () => {
    const u = jugador();
    conBaraja([11, 10, 10, 7]);
    const editReply = jest.fn(caido);
    const i = interaccion(u, { editReply });
    await expect(blackjack.run(null, i)).resolves.toBeUndefined();
    expect(editReply).toHaveBeenCalledTimes(2);
    expect(i.deleteReply).toHaveBeenCalledTimes(1);
    expect(i.followUp).toHaveBeenCalledTimes(1);
    const aviso = avisoDe(i);
    expect(aviso.flags & EFIMERO).toBe(EFIMERO);
    expect(aviso.content).toMatch(/Blackjack natural/);
    expect(aviso.content).toMatch(/Has ganado `250` monedas/);
    expect(i.reply).not.toHaveBeenCalled();
    expect(saldos(u)).toEqual({ efectivo: 1150, negro: 0 });
    expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: 150 }]);
    expect(partidasBJ[u]).toBeUndefined();
    expect(activeGames.reembolsarPendientes()).toBe(0);
});

test("panel: si falla la respuesta del natural, no borra el panel, avisa en privado y no devuelve la apuesta", async () => {
    const u = jugador();
    conBaraja([11, 10, 10, 7]);
    const i = interaccion(u, { customId: "casino_play_blackjack_100", editReply: caido });
    await expect(juegos.handleButton(null, i)).resolves.toBeUndefined();
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    expect(i.deleteReply).not.toHaveBeenCalled();
    expect(i.update).not.toHaveBeenCalled();
    expect(i.followUp).toHaveBeenCalledTimes(1);
    const aviso = avisoDe(i);
    expect(aviso.flags & EFIMERO).toBe(EFIMERO);
    expect(aviso.content).toMatch(/Has ganado `250` monedas/);
    expect(saldos(u)).toEqual({ efectivo: 1150, negro: 0 });
    expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: 150 }]);
    expect(partidasBJ[u]).toBeUndefined();
});

test("comando y panel: si Discord tampoco responde al aviso, no rompe y cobra y paga una sola vez", async () => {
    for (const desdePanel of [false, true]) {
        const u = jugador();
        conBaraja([11, 10, 10, 7]);
        const i = interaccion(u, {
            editReply: caido,
            deleteReply: caido,
            followUp: caido,
            ...(desdePanel ? { customId: "casino_play_blackjack_100" } : {}),
        });
        if (desdePanel) await expect(juegos.handleButton(null, i)).resolves.toBeUndefined();
        else await expect(blackjack.run(null, i)).resolves.toBeUndefined();
        expect(saldos(u)).toEqual({ efectivo: 1150, negro: 0 });
        expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: 150 }]);
        expect(partidasBJ[u]).toBeUndefined();
    }
});

test("natural tras el seguro: si falla la edición, avisa en privado con el resultado y el seguro", async () => {
    const u = jugador();
    conBaraja([10, 7, 11, 10]); // crupier A + 10: natural tras decidir el seguro
    const inicio = interaccion(u);
    await blackjack.run(null, inicio);
    const update = jest.fn(caido);
    const seguro = interaccion(u, { customId: "bj_insure", update });
    await expect(blackjack.handleButton(null, seguro)).resolves.toBeUndefined();
    expect(update).toHaveBeenCalledTimes(2);
    expect(seguro.reply).toHaveBeenCalledTimes(1);
    const aviso = seguro.reply.mock.calls[0][0];
    expect(aviso.flags & EFIMERO).toBe(EFIMERO);
    expect(aviso.content).toMatch(/El crupier tiene blackjack/);
    expect(aviso.content).toMatch(/pierdes la apuesta \(`100` monedas\)/);
    expect(aviso.content).toMatch(/el seguro paga 2 a 1/);
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: -100 }]);
    expect(partidasBJ[u]).toBeUndefined();

    // Pulsar otra vez el seguro no cobra ni paga dos veces.
    const otra = interaccion(u, { customId: "bj_insure" });
    await blackjack.handleButton(null, otra);
    expect(otra.update).not.toHaveBeenCalled();
    expect(otra.reply).not.toHaveBeenCalled();
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: -100 }]);
});

test("natural tras el seguro: si Discord tampoco responde a la edición ni al aviso, no rompe ni paga dos veces", async () => {
    const u = jugador();
    conBaraja([10, 7, 11, 10]);
    await blackjack.run(null, interaccion(u));
    const seguro = interaccion(u, { customId: "bj_insure", update: caido, reply: caido });
    await expect(blackjack.handleButton(null, seguro)).resolves.toBeUndefined();
    expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    expect(filasBJ(u)).toEqual([{ apuesta: 100, resultado: -100 }]);
    expect(partidasBJ[u]).toBeUndefined();
});
