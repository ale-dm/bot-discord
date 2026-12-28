// #1059: si falla lo que va después de diferir, no queda un «pensando…» colgado y el aviso es privado.
// Nunca se borra el panel del jugador (deferUpdate o interacción falsa del panel) y el dinero se devuelve una vez.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const activeGames = require("../src/systems/activeGames");
const guildSettings = require("../src/systems/guildSettings");
const mesas = require("../src/systems/poker/mesas");
const bingo = require("../src/systems/bingo");
const pokerCmd = require("../src/commands/juegos/poker");
const bingoCmd = require("../src/commands/juegos/bingo");
const juegos = require("../src/commands/juegos/juegos");
const quiniela = require("../src/juegos/apuestas/quiniela");
const apuestas = require("../src/juegos/apuestas/apuestas");
const blackjack = require("../src/juegos/casino/blackjack");
const blackjackDibujo = require("../src/juegos/casino/blackjackDibujo");
const { partidasBJ } = require("../src/juegos/casino/blackjackMesa");
const bj = require("../src/systems/blackjack");
const adivinar = require("../src/juegos/casino/adivinar");
const adivinarDibujo = require("../src/juegos/casino/adivinarDibujo");
const pokerDibujo = require("../src/paneles/pokerDibujo");
const bingoDibujo = require("../src/paneles/bingoDibujo");
const portadaDibujo = require("../src/juegos/casino/portadaDibujo");
const { responderPortada } = require("../src/juegos/casino/respuesta");
const oddsApi = require("../src/services/oddsApi");

jest.mock("../src/services/oddsApi", () => ({
    ...jest.requireActual("../src/services/oddsApi"),
    sincronizarPartidos: jest.fn(async () => [{ id: "ok" }]),
}));

const EFIMERO = MessageFlags.Ephemeral;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
let n = 0;
const usuarios = [];
const nuevo = (prefijo = "dif") => `${prefijo}-${++n}`;
const futuro = (horas = 48) => new Date(Date.now() + horas * 3600 * 1000).toISOString();

function jugador(efectivo = 5000, negro = 0) {
    const id = nuevo("u-dif");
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
const esPrivado = (payload) => Boolean(payload?.flags & EFIMERO);
const avisoDe = (i) => i.followUp.mock.calls[0]?.[0];

function interaccion(extra = {}) {
    const userId = extra.userId || "u-dif";
    const i = {
        id: nuevo("int"),
        guildId: extra.guildId ?? null,
        channelId: extra.channelId || "c-dif",
        user: { id: userId, username: userId, tag: `${userId}#0` },
        member: { permissions: { has: () => false } },
        memberPermissions: { has: () => false },
        message: { id: "m-panel", interaction: { user: { id: userId } } },
        options: { getString: () => null, getInteger: () => null },
        isButton: () => Boolean(extra.customId),
        values: [],
        fields: { getTextInputValue: () => "", getStringSelectValues: () => null },
        reply: jest.fn(async () => ({})),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async (opciones) => {
            i.deferred = true;
            i.deferOpciones = opciones;
        }),
        deferUpdate: jest.fn(async () => {
            i.deferred = true;
        }),
        editReply: jest.fn(async () => ({ id: "m-editado" })),
        deleteReply: jest.fn(async () => {
            i.deferred = false;
        }),
        followUp: jest.fn(async () => ({ id: "m-follow-up" })),
        fetchReply: jest.fn(async () => ({ id: `reply-${++n}` })),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
    return i;
}

function partido(id, deporte = "laliga") {
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, 'Betis', 'Sevilla', ?, 'abierto', ?, 2.1, 3.3, 3.4)",
    ).run(id, futuro(), deporte);
}

const realNuevaPartida = bj.nuevaPartida;
const carta = (value) => ({ value, suit: "♠️", display: String(value) });
function conBaraja(valores) {
    jest.spyOn(bj, "nuevaPartida").mockImplementationOnce((o) => realNuevaPartida({ ...o, baraja: valores.map(carta), rng: () => 0 }));
}

beforeEach(() => {
    oddsApi.sincronizarPartidos.mockReset();
    oddsApi.sincronizarPartidos.mockResolvedValue([{ id: "ok" }]);
});

afterEach(() => {
    jest.restoreAllMocks();
    db.prepare("DELETE FROM quinielas").run();
    db.prepare("DELETE FROM quiniela_partidos").run();
    db.prepare("DELETE FROM apuestas_partidos").run();
    for (const u of usuarios.splice(0)) {
        activeGames.cerrar(u, "blackjack");
        activeGames.cerrar(u, "adivinar");
        delete partidasBJ[u];
        adivinar.__test.partidas.delete(u);
    }
});

describe("póker y bingo no dejan el diferido colgado al fallar (#1059)", () => {
    test("póker: si falla publicar la mesa, borra el diferido, avisa en privado y devuelve las fichas una vez", async () => {
        jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(null);
        const g = nuevo("g-pk");
        const u = jugador(5000);
        const i = interaccion({
            customId: "poker_modal_abrir",
            guildId: g,
            channelId: "c-pk",
            userId: u,
            fields: { getTextInputValue: () => "2000" },
        });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(pokerCmd.handleModal(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const aviso = avisoDe(i);
        expect(esPrivado(aviso)).toBe(true);
        expect(aviso.content).toMatch(/No se pudo publicar la mesa/);
        expect(i.reply).not.toHaveBeenCalled();
        expect(mesas.activa(g)).toBeNull();
        expect(saldos(u)).toEqual({ efectivo: 5000, negro: 0 });
    });

    test("póker: pulsar dos veces Abrir mesa a la vez no cobra ni devuelve dos veces", async () => {
        jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(null);
        const g = nuevo("g-pk-doble");
        const u = jugador(5000);
        let soltar;
        let marcar;
        const bloqueo = new Promise((r) => {
            soltar = r;
        });
        const empezado = new Promise((r) => {
            marcar = r;
        });
        const i1 = interaccion({
            customId: "poker_modal_abrir",
            guildId: g,
            channelId: "c-pk",
            userId: u,
            fields: { getTextInputValue: () => "2000" },
        });
        i1.editReply.mockImplementation(async () => {
            marcar();
            await bloqueo;
            throw new Error("Discord no responde");
        });
        const p1 = pokerCmd.handleModal(null, i1);
        await empezado;

        const i2 = interaccion({
            customId: "poker_modal_abrir",
            guildId: g,
            channelId: "c-pk",
            userId: u,
            fields: { getTextInputValue: () => "2000" },
        });
        await pokerCmd.handleModal(null, i2);
        expect(i2.deferReply).not.toHaveBeenCalled();
        expect(i2.reply).toHaveBeenCalledTimes(1);
        expect(esPrivado(i2.reply.mock.calls[0][0])).toBe(true);
        expect(i2.reply.mock.calls[0][0].content).toMatch(/Ya hay una mesa/);

        soltar();
        await p1;
        expect(i1.deleteReply).toHaveBeenCalledTimes(1);
        expect(i1.followUp).toHaveBeenCalledTimes(1);
        expect(esPrivado(avisoDe(i1))).toBe(true);
        expect(mesas.activa(g)).toBeNull();
        expect(saldos(u)).toEqual({ efectivo: 5000, negro: 0 });
    });

    test("póker: si Discord tampoco responde al borrar ni al avisar, no rompe y devuelve el efectivo una vez", async () => {
        jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(null);
        const g = nuevo("g-pk-caido");
        const u = jugador(5000);
        const i = interaccion({
            customId: "poker_modal_abrir",
            guildId: g,
            channelId: "c-pk",
            userId: u,
            fields: { getTextInputValue: () => "2000" },
        });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));
        i.deleteReply.mockRejectedValue(new Error("Discord no responde"));
        i.followUp.mockRejectedValue(new Error("Discord no responde"));

        await expect(pokerCmd.handleModal(null, i)).resolves.toBeUndefined();

        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(mesas.activa(g)).toBeNull();
        expect(saldos(u)).toEqual({ efectivo: 5000, negro: 0 });
    });

    test("bingo: si falla publicar la sala, borra el diferido, avisa en privado y devuelve la entrada una vez", async () => {
        jest.spyOn(bingoDibujo, "renderizarSala").mockResolvedValue(null);
        const g = nuevo("g-bin");
        guildSettings.setSetting(g, "bingo.entrada", 100);
        const u = jugador(1000);
        const i = interaccion({ guildId: g, channelId: "c-bin", userId: u });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(bingoCmd.run(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const aviso = avisoDe(i);
        expect(esPrivado(aviso)).toBe(true);
        expect(aviso.content).toMatch(/No se pudo publicar la sala/);
        expect(i.reply).not.toHaveBeenCalled();
        expect(bingo.activa(g)).toBeNull();
        expect(db.prepare("SELECT estado FROM bingo_partidas WHERE guildId = ? ORDER BY id DESC LIMIT 1").get(g).estado).toBe("cancelada");
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    });

    test("bingo desde el panel: si falla publicar la sala, el aviso es privado y el panel no se toca", async () => {
        jest.spyOn(bingoDibujo, "renderizarSala").mockResolvedValue(null);
        const g = nuevo("g-bin-panel");
        guildSettings.setSetting(g, "bingo.entrada", 100);
        const u = jugador(1000);
        const i = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-bin", userId: u });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(juegos.handleButton(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        expect(esPrivado(avisoDe(i))).toBe(true);
        expect(bingo.activa(g)).toBeNull();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    });

    test("bingo: si Discord tampoco responde al borrar ni al avisar, no rompe y devuelve la entrada una vez", async () => {
        jest.spyOn(bingoDibujo, "renderizarSala").mockResolvedValue(null);
        const g = nuevo("g-bin-caido");
        guildSettings.setSetting(g, "bingo.entrada", 100);
        const u = jugador(1000);
        const i = interaccion({ guildId: g, channelId: "c-bin", userId: u });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));
        i.deleteReply.mockRejectedValue(new Error("Discord no responde"));
        i.followUp.mockRejectedValue(new Error("Discord no responde"));

        await expect(bingoCmd.run(null, i)).resolves.toBeUndefined();

        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(bingo.activa(g)).toBeNull();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
    });
});

describe("respuestas iniciales de blackjack y adivinar (#1059)", () => {
    test("blackjack desde el comando: si falla la primera respuesta, borra el diferido, avisa y devuelve la apuesta", async () => {
        jest.spyOn(blackjackDibujo, "renderizarMesa").mockResolvedValue(null);
        const u = jugador(1000);
        conBaraja([10, 9, 10, 7]);
        const i = interaccion({ userId: u, options: { getInteger: (k) => (k === "apuesta" ? 100 : null), getString: () => null } });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(blackjack.run(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const aviso = avisoDe(i);
        expect(esPrivado(aviso)).toBe(true);
        expect(aviso.content).toMatch(/devuelto la apuesta/);
        expect(i.reply).not.toHaveBeenCalled();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
        expect(partidasBJ[u]).toBeUndefined();
        expect(filasActivas(u, "blackjack")).toEqual([]);
    });

    test("adivinar desde el comando: si falla la primera respuesta, borra el diferido, avisa y devuelve la apuesta", async () => {
        jest.spyOn(adivinarDibujo, "renderizarEscena").mockResolvedValue(null);
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador(1000);
        const i = interaccion({ userId: u, options: { getInteger: (k) => (k === "apuesta" ? 100 : null), getString: () => null } });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(adivinar.run(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const aviso = avisoDe(i);
        expect(esPrivado(aviso)).toBe(true);
        expect(aviso.content).toMatch(/devuelto la apuesta/);
        expect(i.reply).not.toHaveBeenCalled();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
        expect(adivinar.__test.partidas.has(u)).toBe(false);
        expect(filasActivas(u, "adivinar")).toEqual([]);
    });

    test("blackjack desde el panel falso: no borra el panel, avisa en privado y devuelve la apuesta", async () => {
        jest.spyOn(blackjackDibujo, "renderizarMesa").mockResolvedValue(null);
        const u = jugador(1000);
        conBaraja([10, 9, 10, 7]);
        const i = interaccion({
            customId: "casino_play_blackjack_100",
            userId: u,
            message: { id: "m-panel", interaction: { user: { id: u } } },
        });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(juegos.handleButton(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).not.toHaveBeenCalled();
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(esPrivado(avisoDe(i))).toBe(true);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
        expect(partidasBJ[u]).toBeUndefined();
        expect(filasActivas(u, "blackjack")).toEqual([]);
    });

    test("adivinar desde el panel falso: no borra el panel, avisa en privado y devuelve la apuesta", async () => {
        jest.spyOn(adivinarDibujo, "renderizarEscena").mockResolvedValue(null);
        jest.spyOn(Math, "random").mockReturnValue(0.999999);
        const u = jugador(1000);
        const i = interaccion({
            customId: "casino_play_adivinar_100",
            userId: u,
            message: { id: "m-panel", interaction: { user: { id: u } } },
        });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(juegos.handleButton(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).not.toHaveBeenCalled();
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(esPrivado(avisoDe(i))).toBe(true);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
        expect(saldos(u)).toEqual({ efectivo: 1000, negro: 0 });
        expect(adivinar.__test.partidas.has(u)).toBe(false);
        expect(filasActivas(u, "adivinar")).toEqual([]);
    });
});

describe("quiniela, apuestas y portada tras diferir (#1059)", () => {
    test("crear quiniela: si falla tras diferir, borra el diferido y avisa en privado", async () => {
        const admin = jugador();
        const i = interaccion({
            customId: "quiniela_crear_laliga",
            userId: admin,
            memberPermissions: { has: (p) => p === "Administrator" },
        });
        oddsApi.sincronizarPartidos.mockRejectedValueOnce(new Error("sin red"));
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(quiniela.handleButton(null, i)).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deferReply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO });
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const aviso = avisoDe(i);
        expect(esPrivado(aviso)).toBe(true);
        expect(aviso.content).toMatch(/No se pudo/);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("apuestas desde el comando: si falla la última edición, borra el diferido y avisa en privado", async () => {
        partido(nuevo("m-ap"));
        const i = interaccion({ userId: jugador(), options: { getString: () => null, getInteger: () => null } });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(apuestas.run(null, i, 1, "laliga")).resolves.toBeUndefined();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(esPrivado(avisoDe(i))).toBe(true);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("apuestas desde un botón: si falla la edición tras deferUpdate, no borra el panel y avisa en privado", async () => {
        partido(nuevo("m-ap-btn"));
        const i = interaccion({
            customId: "apuestas_pagina_laliga_1",
            isButton: () => true,
            userId: jugador(),
            options: { getString: () => null, getInteger: () => null },
        });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(apuestas.handleButton(null, i)).resolves.toBeUndefined();

        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(esPrivado(avisoDe(i))).toBe(true);
    });

    test("portada: si falla tras diferir, borra el diferido y avisa en privado", async () => {
        jest.spyOn(portadaDibujo, "renderizarPortada").mockResolvedValue(PNG);
        const u = jugador(1000);
        const i = interaccion({ userId: u });
        i.editReply.mockRejectedValue(new Error("Discord no responde"));

        await expect(responderPortada(i, "reply", { userId: u, guildId: null })).resolves.toBeNull();

        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(esPrivado(avisoDe(i))).toBe(true);
        expect(i.reply).not.toHaveBeenCalled();
    });
});
