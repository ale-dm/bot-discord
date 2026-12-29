// Editar un mensaje antiguo en embed a Components V2 (casino, apuestas y retos): todo `update`/`editReply` que manda V2
// debe llevar `content: null`, `embeds: []` y `attachments: []`, también al editar con imagen (sin perder el adjunto nuevo).
const { EmbedBuilder, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const retos = require("../src/systems/retos");
const apuestas = require("../src/juegos/apuestas/apuestas");
const combinada = require("../src/juegos/apuestas/combinada");
const exchangeUi = require("../src/juegos/apuestas/exchange");
const quiniela = require("../src/juegos/apuestas/quiniela");
const repetir = require("../src/juegos/apuestas/repetir");
const botonesRetos = require("../src/juegos/retos/retos");
const juegos = require("../src/commands/juegos/juegos");
const misJugadas = require("../src/paneles/misJugadas");
const { responderConImagen } = require("../src/juegos/casino/respuesta");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto } = require("./helpers/v2");

jest.mock("../src/services/oddsApi", () => ({
    ...jest.requireActual("../src/services/oddsApi"),
    sincronizarPartidos: jest.fn(async () => [{ id: "ok" }]),
}));

const G = "g-edicion-v2";
const HORA = 60 * 60 * 1000;
let n = 0;

guildSettings.setSetting(G, "casino.global_cooldown_sec", 0);
guildSettings.setSetting(G, "casino.daily_limit", 0);
guildSettings.setSetting(G, "apuestas.tope_diario", 0);
guildSettings.setSetting(G, "apuestas.max_partido", 0);

const nuevo = (efectivo = 100000) => {
    const id = `ed-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const futuro = (h = 24) => new Date(Date.now() + h * HORA).toISOString();

function partido({ id = `ed-m-${++n}`, home = "Betis", away = "Sevilla", estado = "abierto", inicio = futuro() } = {}) {
    db.prepare(
        "INSERT OR REPLACE INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, ?, ?, ?, ?, 'laliga', 2.1, 3.3, 3.4)",
    ).run(id, home, away, inicio, estado);
    return id;
}

function quinielaAbierta() {
    const id = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en) VALUES ('laliga', 'Jornada edición', 'abierta', ?)")
        .run(new Date().toISOString()).lastInsertRowid;
    for (let i = 0; i < 2; i++) {
        db.prepare(
            "INSERT INTO quiniela_partidos (quiniela_id, match_id, orden, home_team, away_team, start_time) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(id, `ed-q-${n}-${i}`, i + 1, `Local ${i}`, `Visitante ${i}`, futuro(24 + i));
    }
    return Number(id);
}

function vieja(userId, customId, extra = {}) {
    const msg = {
        id: "msg-viejo",
        content: "texto viejo",
        embeds: [{ data: { title: "Panel antiguo", description: "en embed" } }],
        interaction: { user: { id: userId } },
    };
    return {
        customId,
        guildId: G,
        guild: { id: G, members: { cache: new Map() } },
        channelId: "c-ed",
        user: { id: userId, username: userId, tag: userId },
        memberPermissions: { has: () => false },
        message: msg,
        isButton: () => true,
        isFromMessage: () => true,
        values: [],
        options: { getString: () => null, getInteger: () => null },
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "m2", channelId: "c-ed" })),
        ...extra,
    };
}

const cliente = { channels: { fetch: jest.fn(async () => null) }, users: { fetch: async () => null } };

function comprobarEdicion(i, nombre, metodo = "update") {
    expect({ nombre, llamada: i[metodo].mock.calls.length }).toEqual({ nombre, llamada: 1 });
    const payload = i[metodo].mock.calls[0][0];
    expect({ nombre, flags: payload.flags & FLAG_V2 }).toEqual({ nombre, flags: FLAG_V2 });
    expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
    expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
    expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
}

describe("editar mensajes antiguos en embed desde casino, apuestas y retos", () => {
    const u = nuevo();
    partido({ id: "ed-apuesta" });

    test("apuestas: paginación, Mis jugadas y liga", async () => {
        const pag = vieja(u, "apuestas_pagina_laliga_1");
        await apuestas.handleButton(null, pag);
        expect(pag.deferUpdate).toHaveBeenCalledTimes(1);
        comprobarEdicion(pag, "paginar apuestas", "editReply");

        const mis = vieja(u, "ver_mis_apuestas");
        await apuestas.handleButton(null, mis);
        comprobarEdicion(mis, "ver mis apuestas");

        const liga = vieja(u, "liga_ver", { values: ["general"] });
        await apuestas.handleLiga(null, liga);
        comprobarEdicion(liga, "liga");
    });

    test("combinada: ver, vaciar, quitar y sistema", async () => {
        for (const [id, nombre] of [
            ["combinada_ver", "combinada ver"],
            ["combinada_vaciar", "combinada vaciar"],
            ["combinada_quitar_ed-apuesta", "combinada quitar"],
            ["combinada_sistema", "combinada sistema"],
        ]) {
            const i = vieja(u, id);
            await combinada.handleButton(null, i);
            comprobarEdicion(i, nombre);
        }
    });

    test("quiniela: refrescar, editor y cancelar", async () => {
        const qid = quinielaAbierta();
        const refrescar = vieja(u, "quiniela_refrescar_laliga");
        await quiniela.handleButton(null, refrescar);
        comprobarEdicion(refrescar, "quiniela refrescar");

        const abrir = vieja(u, `quiniela_apostar_${qid}`);
        await quiniela.handleButton(null, abrir);
        const pick = vieja(u, `quiniela_pick_${qid}_1_0`);
        await quiniela.handleButton(null, pick);
        comprobarEdicion(pick, "quiniela pick");

        const cancelar = vieja(u, `quiniela_cancelar_${qid}`);
        await quiniela.handleButton(null, cancelar);
        comprobarEdicion(cancelar, "quiniela cancelar");
    });

    test("exchange: libro, confirmación y menú de cancelar", async () => {
        const m = partido({ id: "ed-exchange" });
        const mensajeEphemero = {
            id: "msg-ex",
            content: "texto viejo",
            embeds: [{ data: { title: "Exchange antiguo" } }],
            flags: { has: (f) => f === MessageFlags.Ephemeral },
            interaction: { user: { id: u } },
        };
        const ver = vieja(u, `exchange_ver_${m}`, { message: mensajeEphemero });
        await exchangeUi.handleButton(null, ver);
        comprobarEdicion(ver, "exchange ver");

        const confirmar = vieja(u, `exchange_okpub_${m}_home_200_100`, { message: mensajeEphemero });
        await exchangeUi.handleButton(null, confirmar);
        comprobarEdicion(confirmar, "exchange confirmar");

        const sel = vieja(u, "exchange_cancelar", { message: mensajeEphemero, values: ["999"] });
        await exchangeUi.handleSelect(null, sel);
        comprobarEdicion(sel, "exchange cancelar select");
    });

    test("retos: mano de blackjack y resolver porra", async () => {
        retos.__test.setRng(() => 0);
        const a = nuevo();
        const b = nuevo();
        const duelo = retos.crearDuelo({ creador: a, rival: b, juego: "blackjack", cantidad: 100, guildId: G }).reto;
        retos.aceptar(duelo.id, b);
        const mano = vieja(a, `retos_bj_pedir_${duelo.id}`);
        await botonesRetos.handleButton(cliente, mano);
        comprobarEdicion(mano, "retos mano blackjack");

        const porra = retos.crearPorra({ creador: a, pregunta: "¿Sí?", opciones: ["Sí", "No"], cantidad: 100, guildId: G }).reto;
        retos.entrarPorra(porra.id, b, 0);
        const admin = {
            ...vieja("admin-ed", `retos_porra_ganadora_${porra.id}`, { values: ["0"] }),
            memberPermissions: { has: () => true },
        };
        await botonesRetos.handleSelect(cliente, admin);
        comprobarEdicion(admin, "retos resolver porra");
        retos.__test.setRng(null);
    });

    test("Lo mío, repetir, autoexclusión y portada del casino", async () => {
        const mis = vieja(u, `misapuestas_activas_${u}`);
        await misJugadas.handleButton(null, mis);
        comprobarEdicion(mis, "Lo mío vista");

        const rep = vieja(u, `misapuestas_repetir_${u}`);
        await repetir.handleButton(null, rep);
        comprobarEdicion(rep, "repetir");

        const auto = vieja(u, "casino_autoex");
        await juegos.handleButton(null, auto);
        comprobarEdicion(auto, "autoexclusión");

        const portada = vieja(u, "casino_home");
        await juegos.handleButton(null, portada);
        expect(portada.deferUpdate).toHaveBeenCalledTimes(1);
        comprobarEdicion(portada, "portada del casino", "editReply");
    });
});

describe("editar con imagen no pierde el adjunto nuevo", () => {
    test("responderConImagen vacía content/embeds pero conserva files al editar", async () => {
        const update = jest.fn(async () => {});
        await responderConImagen({ update }, "update", {
            payload: { embeds: [new EmbedBuilder().setTitle("Mesa antigua")], components: [] },
            imagen: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
            nombre: "mesa.png",
        });
        const payload = update.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toBe("mesa.png");
        expect(texto(payload)).toContain("Mesa antigua");
    });

    test("el respaldo sin imagen al editar también deja el mensaje viejo en V2 limpio", async () => {
        const update = jest.fn(async () => {});
        await responderConImagen({ update }, "update", {
            payload: { embeds: [new EmbedBuilder().setTitle("Resultado sin imagen")], components: [] },
            imagen: null,
        });
        const payload = update.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toContain("Resultado sin imagen");
    });

    test("responderConImagen devuelve el mensaje respondido y null si falla el envío", async () => {
        const mensaje = { id: "m1" };
        const update = jest.fn(async () => mensaje);
        await expect(responderConImagen({ update }, "update", { payload: { components: [] } })).resolves.toBe(mensaje);
        const falla = jest.fn(async () => {
            throw new Error("Discord no responde");
        });
        await expect(responderConImagen({ update: falla }, "update", { payload: { components: [] } })).resolves.toBeNull();
    });
});
