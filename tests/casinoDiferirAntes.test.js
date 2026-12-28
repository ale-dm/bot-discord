// #1049: apuestas, quiniela, póker, bingo y la portada de /casino difieren la interacción antes de llamar a APIs o
// dibujar, los avisos privados siguen siendo privados después de diferir y un doble clic no actúa dos veces.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const apuestas = require("../src/juegos/apuestas/apuestas");
const quiniela = require("../src/juegos/apuestas/quiniela");
const juegos = require("../src/commands/juegos/juegos");
const pokerCmd = require("../src/commands/juegos/poker");
const juegoPoker = require("../src/discord/envios/poker");
const bingoCmd = require("../src/commands/juegos/bingo");
const mesas = require("../src/systems/poker/mesas");
const mano = require("../src/systems/poker/mano");
const bingo = require("../src/systems/bingo");
const portadaDibujo = require("../src/juegos/casino/portadaDibujo");
const pokerDibujo = require("../src/paneles/pokerDibujo");
const bingoDibujo = require("../src/paneles/bingoDibujo");
const { responderPortada } = require("../src/juegos/casino/respuesta");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto } = require("./helpers/v2");
const oddsApi = require("../src/services/oddsApi");

jest.mock("../src/services/oddsApi", () => ({
    ...jest.requireActual("../src/services/oddsApi"),
    sincronizarPartidos: jest.fn(async () => [{ id: "ok" }]),
}));

const HORA = 60 * 60 * 1000;
let n = 0;
const nuevo = (prefijo = "dif") => `${prefijo}-${++n}`;
const futuro = (horas = 24) => new Date(Date.now() + horas * HORA).toISOString();
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function jugador(efectivo = 5000) {
    const id = nuevo("dif-u");
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}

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
        reply: jest.fn(async () => {
            i.llamadas.push("reply");
            return {};
        }),
        update: jest.fn(async () => {
            i.llamadas.push("update");
        }),
        deferReply: jest.fn(async (opciones) => {
            i.llamadas.push("deferReply");
            i.deferOpciones = opciones;
        }),
        deferUpdate: jest.fn(async () => {
            i.llamadas.push("deferUpdate");
        }),
        editReply: jest.fn(async (payload) => {
            i.llamadas.push("editReply");
            i.respuesta = payload;
            return { id: "m-editado" };
        }),
        deleteReply: jest.fn(async () => {
            i.llamadas.push("deleteReply");
        }),
        followUp: jest.fn(async (payload) => {
            i.llamadas.push("followUp");
            i.aviso = payload;
            return {};
        }),
        showModal: jest.fn(async () => {}),
        llamadas: [],
        ...extra,
    };
    return i;
}

function partido(id, deporte = "laliga") {
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, 'Betis', 'Sevilla', ?, 'abierto', ?, 2.1, 3.3, 3.4)",
    ).run(id, futuro(48), deporte);
}

function bloqueoApi() {
    let soltar;
    let marcar;
    const bloqueo = new Promise((r) => {
        soltar = r;
    });
    const empezado = new Promise((r) => {
        marcar = r;
    });
    oddsApi.sincronizarPartidos.mockImplementationOnce(async () => {
        marcar();
        await bloqueo;
        return [{ id: "ok" }];
    });
    return { soltar, empezado };
}

beforeEach(() => {
    oddsApi.sincronizarPartidos.mockReset();
    oddsApi.sincronizarPartidos.mockResolvedValue([{ id: "ok" }]);
    db.prepare("DELETE FROM quiniela_partidos").run();
    db.prepare("DELETE FROM quinielas").run();
    db.prepare("DELETE FROM apuestas_partidos").run();
});

afterEach(() => jest.restoreAllMocks());

describe("apuestas difiere antes de sincronizar con la Odds API", () => {
    test("la lista del comando responde antes de esperar a la API y luego edita el mensaje", async () => {
        partido("dif-lista");
        const { soltar, empezado } = bloqueoApi();
        const i = interaccion({ options: { getString: () => "apuestas" } });
        const p = apuestas.run(null, i, 1, "laliga");
        await empezado;
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.editReply).not.toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        soltar();
        await p;
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
        expect(texto(payload)).toContain("Betis – Sevilla");
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("si la API de cuotas no responde, sale un aviso privado tras diferir y el panel no se publica", async () => {
        oddsApi.sincronizarPartidos.mockRejectedValueOnce(new Error("sin red"));
        const i = interaccion({ options: { getString: () => "apuestas" } });
        await apuestas.run(null, i, 1, "laliga");
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).toHaveBeenCalledTimes(1);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(i.reply).not.toHaveBeenCalled();
        const aviso = i.followUp.mock.calls[0][0];
        expect(aviso.flags & FLAG_V2).toBe(FLAG_V2);
        expect(aviso.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(texto(aviso)).toMatch(/No se pudo obtener la información de la API/);
    });

    test("desde un botón se difiere la edición antes de la API y el aviso privado va aparte", async () => {
        oddsApi.sincronizarPartidos.mockRejectedValueOnce(new Error("sin red"));
        const i = interaccion({ customId: "apuestas_pagina_laliga_1" });
        await apuestas.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
        expect(i.followUp).toHaveBeenCalledTimes(1);
        const aviso = i.followUp.mock.calls[0][0];
        expect(aviso.flags & FLAG_V2).toBe(FLAG_V2);
        expect(aviso.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(texto(aviso)).toMatch(/No se pudo obtener/);
    });
});

test("crear quiniela difiere antes de la API y un doble clic no llama dos veces ni crea dos", async () => {
    for (let k = 0; k < 6; k++) partido(`dif-q-${n}-${k}`);
    const { soltar, empezado } = bloqueoApi();
    const admin = jugador();
    const adminPermisos = { has: (p) => p === "Administrator" };
    const i1 = interaccion({ customId: "quiniela_crear_laliga", userId: admin, memberPermissions: adminPermisos });
    const i2 = interaccion({ customId: "quiniela_crear_laliga", userId: admin, memberPermissions: adminPermisos });
    const p1 = quiniela.handleButton(null, i1);
    await empezado;
    expect(i1.deferReply).toHaveBeenCalledTimes(1);
    expect(i1.deferOpciones).toMatchObject({ flags: MessageFlags.Ephemeral });
    const p2 = quiniela.handleButton(null, i2);
    await Promise.resolve();
    expect(i2.reply).toHaveBeenCalledTimes(1);
    expect(i2.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(i2.reply.mock.calls[0][0].content).toMatch(/creando/);
    expect(oddsApi.sincronizarPartidos).toHaveBeenCalledTimes(1);
    soltar();
    await Promise.all([p1, p2]);
    expect(i1.editReply).toHaveBeenCalledTimes(1);
    expect(i1.editReply.mock.calls[0][0]).toMatch(/creada/);
    expect(db.prepare("SELECT COUNT(*) AS n FROM quinielas").get().n).toBe(1);
});

describe("póker difiere antes de actuar y de repintar", () => {
    function mesaConMano() {
        const g = nuevo("g-pk");
        const u1 = jugador(10000);
        const u2 = jugador(10000);
        const abierta = mesas.abrir({ guildId: g, channelId: "c-poker", userId: u1, compra: 2000 });
        mesas.sentarse(abierta.mesa.id, u2, 2000);
        mesas.guardarMensaje(abierta.mesa.id, "m-pk");
        const canal = { messages: { edit: jest.fn(async () => ({ id: "m-pk", components: [] })) } };
        const client = { channels: { fetch: jest.fn(async () => canal) } };
        return { g, mesaId: abierta.mesa.id, client };
    }

    test("la acción aplica y repinta después de deferUpdate; un error tras diferir avisa en privado", async () => {
        const { g, mesaId: id, client } = mesaConMano();
        jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(null);
        try {
            await juegoPoker.iniciarMano(client, id, { rng: () => 0, seguir: false, turnoMs: 600000 });
            const m = juegoPoker.enJuego.get(id).mano;
            const turno = m.jugadores[m.turno].userId;

            // Un error después de diferir (pasar con una apuesta pendiente) sigue siendo privado.
            const mal = interaccion({ customId: `poker_pasar_${id}`, userId: turno, guildId: g });
            await pokerCmd.handleButton(client, mal);
            expect(mal.deferUpdate).toHaveBeenCalledTimes(1);
            expect(mal.reply).not.toHaveBeenCalled();
            expect(mal.followUp).toHaveBeenCalledTimes(1);
            expect(mal.followUp.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
            expect(mal.followUp.mock.calls[0][0].content).toMatch(/No puedes pasar/);

            const orden = [];
            const i = interaccion({ customId: `poker_igualar_${id}`, userId: turno, guildId: g });
            i.deferUpdate.mockImplementation(async () => orden.push("deferUpdate"));
            pokerDibujo.renderizarMesa.mockImplementationOnce(async () => {
                orden.push("dibujar");
                return null;
            });
            const boteAntes = mano.bote(m);
            await pokerCmd.handleButton(client, i);
            expect(i.deferUpdate).toHaveBeenCalledTimes(1);
            expect(orden).toEqual(["deferUpdate", "dibujar"]);
            expect(mano.bote(m)).toBeGreaterThan(boteAntes);
            expect(i.reply).not.toHaveBeenCalled();
            expect(i.followUp).not.toHaveBeenCalled();
        } finally {
            juegoPoker.limpiar(id);
        }
    });

    test("pulsar dos veces la misma acción solo la aplica una; la segunda avisa en privado", async () => {
        const { g, mesaId: id, client } = mesaConMano();
        jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(null);
        try {
            await juegoPoker.iniciarMano(client, id, { rng: () => 0, seguir: false, turnoMs: 600000 });
            const m = juegoPoker.enJuego.get(id).mano;
            const turno = m.jugadores[m.turno].userId;
            const boteAntes = mano.bote(m);
            let soltar;
            let marcar;
            const bloqueo = new Promise((r) => {
                soltar = r;
            });
            const empezado = new Promise((r) => {
                marcar = r;
            });
            pokerDibujo.renderizarMesa.mockImplementationOnce(async () => {
                marcar();
                await bloqueo;
                return null;
            });
            const i1 = interaccion({ customId: `poker_igualar_${id}`, userId: turno, guildId: g });
            const i2 = interaccion({ customId: `poker_igualar_${id}`, userId: turno, guildId: g });
            const p1 = pokerCmd.handleButton(client, i1);
            const p2 = pokerCmd.handleButton(client, i2);
            await empezado;
            soltar();
            await Promise.all([p1, p2]);
            expect(i1.deferUpdate).toHaveBeenCalledTimes(1);
            const aviso = (i2.followUp.mock.calls[0] || i2.reply.mock.calls[0])?.[0];
            expect(aviso.content).toMatch(/No es tu turno/);
            expect(aviso.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
            expect(i2.update).not.toHaveBeenCalled();
            expect(mano.bote(m)).toBe(boteAntes + 50);
        } finally {
            juegoPoker.limpiar(id);
        }
    });

    test("las cartas privadas difieren antes de dibujar y siguen siendo privadas", async () => {
        const { g, mesaId: id, client } = mesaConMano();
        jest.spyOn(pokerDibujo, "renderizarMesa").mockResolvedValue(null);
        jest.spyOn(pokerDibujo, "renderizarPrivada").mockResolvedValue(null);
        try {
            await juegoPoker.iniciarMano(client, id, { rng: () => 0, seguir: false, turnoMs: 600000 });
            const m = juegoPoker.enJuego.get(id).mano;
            const turno = m.jugadores[m.turno].userId;
            const i = interaccion({ customId: `poker_cartas_${id}`, userId: turno, guildId: g });
            await pokerCmd.handleButton(client, i);
            expect(i.deferReply).toHaveBeenCalledTimes(1);
            expect(i.deferOpciones).toMatchObject({ flags: MessageFlags.Ephemeral });
            expect(i.reply).not.toHaveBeenCalled();
            expect(i.editReply).toHaveBeenCalledTimes(1);
            const payload = i.editReply.mock.calls[0][0];
            expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
            expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
            expect(texto(payload)).toContain("Tus cartas");
        } finally {
            juegoPoker.limpiar(id);
        }
    });
});

describe("bingo difiere antes de actuar y de repintar", () => {
    function salaConDos() {
        const g = nuevo("g-bin");
        guildSettings.setSetting(g, "bingo.entrada", 100);
        const u1 = jugador(1000);
        const u2 = jugador(1000);
        const partida = bingo.abrir({ guildId: g, channelId: "c-bingo", userId: u1 }, { azar: () => 0.37 }).partida;
        bingo.entrar(partida.id, u2, { azar: () => 0.41 });
        bingo.guardarMensaje(partida.id, "m-bingo");
        const canal = {
            messages: { edit: jest.fn(async () => ({ id: "m-bingo", components: [] })) },
            send: jest.fn(async () => ({ id: "m-envio" })),
        };
        const client = { channels: { fetch: jest.fn(async () => canal) } };
        return { g, u1, partida: bingo.obtener(partida.id), client, canal };
    }

    test("empezar difiere antes de dibujar y un doble clic solo inicia la sala una vez", async () => {
        jest.useFakeTimers();
        const { g, u1, partida, client, canal } = salaConDos();
        const orden = [];
        let soltar;
        let marcar;
        const bloqueo = new Promise((r) => {
            soltar = r;
        });
        const empezado = new Promise((r) => {
            marcar = r;
        });
        jest.spyOn(bingoDibujo, "renderizarSala").mockImplementationOnce(async () => {
            orden.push("dibujar");
            marcar();
            await bloqueo;
            return null;
        });
        try {
            const i1 = interaccion({ customId: `bingo_empezar_${partida.id}`, userId: u1, guildId: g });
            i1.deferReply.mockImplementation(async (opciones) => {
                orden.push("deferReply");
                i1.deferOpciones = opciones;
            });
            const p1 = bingoCmd.handleButton(client, i1);
            await empezado;
            expect(orden).toEqual(["deferReply", "dibujar"]);
            expect(i1.deferOpciones).toMatchObject({ flags: MessageFlags.Ephemeral });
            expect(bingo.obtener(partida.id).estado).toBe("jugando");

            const i2 = interaccion({ customId: `bingo_empezar_${partida.id}`, userId: u1, guildId: g });
            await bingoCmd.handleButton(client, i2);
            expect(i2.editReply.mock.calls[0][0]).toMatch(/ya ha empezado/);
            expect(i2.reply).not.toHaveBeenCalled();

            soltar();
            await p1;
            expect(i1.editReply).toHaveBeenCalledTimes(1);
            expect(i1.editReply.mock.calls[0][0]).toContain("Empieza el canto");
            expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        } finally {
            soltar();
            jest.clearAllTimers();
            jest.useRealTimers();
        }
    });

    test("el cartón privado difiere antes de dibujar y sigue siendo privado", async () => {
        const { g, u1, partida, client } = salaConDos();
        jest.clearAllMocks();
        const orden = [];
        jest.spyOn(bingoDibujo, "renderizarCarton").mockImplementation(async () => {
            orden.push("dibujar");
            return null;
        });
        const i = interaccion({ customId: `bingo_carton_${partida.id}`, userId: u1, guildId: g });
        i.deferReply.mockImplementation(async (opciones) => {
            orden.push("deferReply");
            i.deferOpciones = opciones;
        });
        await bingoCmd.handleButton(client, i);
        expect(orden).toEqual(["deferReply", "dibujar"]);
        expect(i.deferOpciones).toMatchObject({ flags: MessageFlags.Ephemeral });
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
        expect(texto(payload)).toContain("Tu cartón");
    });
});

describe("la portada de /casino difiere antes de dibujar la cabecera", () => {
    test("el comando responde antes de dibujar y luego edita la portada", async () => {
        const li = jugador(1000);
        let soltar;
        let marcar;
        const bloqueo = new Promise((r) => {
            soltar = r;
        });
        const empezado = new Promise((r) => {
            marcar = r;
        });
        jest.spyOn(portadaDibujo, "renderizarPortada").mockImplementationOnce(async () => {
            marcar();
            await bloqueo;
            return PNG;
        });
        const i = interaccion({ userId: li, options: { getString: (k) => (k === "seccion" ? "juegos" : null) } });
        const p = juegos.run(null, i);
        await empezado;
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.reply).not.toHaveBeenCalled();
        soltar();
        await p;
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(texto(payload)).toContain("en efectivo");
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("el botón ◄ Casino difiere la edición antes de dibujar y limpia el mensaje anterior", async () => {
        const li = jugador(1000);
        let soltar;
        let marcar;
        const bloqueo = new Promise((r) => {
            soltar = r;
        });
        const empezado = new Promise((r) => {
            marcar = r;
        });
        jest.spyOn(portadaDibujo, "renderizarPortada").mockImplementationOnce(async () => {
            marcar();
            await bloqueo;
            return PNG;
        });
        const i = interaccion({ customId: "casino_home", userId: li });
        const p = juegos.handleButton(null, i);
        await empezado;
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        soltar();
        await p;
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(i.update).not.toHaveBeenCalled();
    });

    test("una portada privada se difiere en privado y la edición final no cambia a público", async () => {
        const li = jugador(1000);
        jest.spyOn(portadaDibujo, "renderizarPortada").mockResolvedValue(PNG);
        const i = interaccion({ userId: li });
        await responderPortada(i, "reply", {
            userId: li,
            guildId: null,
            extra: { flags: MessageFlags.Ephemeral, withResponse: true },
        });
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.deferReply.mock.calls[0][0]).toMatchObject({ flags: MessageFlags.Ephemeral, withResponse: true });
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
    });
});
