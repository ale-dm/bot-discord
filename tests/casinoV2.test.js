// 🎰 /casino en Components V2 (#1005): todas las pantallas usan el adaptador común, respetan los límites de Discord
// (40 componentes y 4.000 caracteres), los botones de mensajes antiguos en embed convierten el mensaje y el ranking de
// casino de /perfil sigue en embed y sin quien ya no está en el servidor.
const { EmbedBuilder } = require("discord.js");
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
const { metaDe } = require("../src/paneles/perfil/imagenBase");
const banco = require("../src/perfil/dinero");
const retosSistema = require("../src/systems/retos");
const botonesRetos = require("../src/juegos/retos/retos");
const { FLAG_V2, aV2, interaccionV2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, titulo, selects, ids } = require("./helpers/v2");

jest.mock("../src/services/oddsApi", () => ({
    ...jest.requireActual("../src/services/oddsApi"),
    sincronizarPartidos: jest.fn(async () => []),
}));

const G = "g-casino-v2";
let n = 0;
const nuevo = (prefijo, efectivo = 1000) => {
    const id = `${prefijo}-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};

function comprobarV2(payload, nombre, { edicion = false } = {}) {
    expect({ nombre, flags: payload.flags & FLAG_V2 }).toEqual({ nombre, flags: FLAG_V2 });
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
        expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    } else {
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
    }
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

test("las pantallas principales de /casino salen en V2 con un contenedor y dentro de los límites", async () => {
    const u = nuevo("pant");
    const p = db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, 'A', 'B', ?, 'abierto', 'laliga', 2, 3, 4)",
    );
    const futuro = new Date(Date.now() + 86400000).toISOString();
    p.run(`cam-${n}-a`, futuro);
    p.run(`cam-${n}-b`, futuro);
    const pantallas = [
        ["home", await casino.buildHome(u, G)],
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
    // Lo más nuevo va primero y el último bloque visible viene con el aviso de los que no caben.
    expect(texto(panel)).toContain("…y ");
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
    comprobarV2(trasBoton, "botón antiguo", { edicion: true });
    expect(ids(trasBoton)).toEqual(expect.arrayContaining(["casino_blackjack", "casino_stats"]));

    const selectViejo = boton("casino_ruleta_numero_sel", { values: ["17"] });
    await juegos.handleSelect(null, selectViejo);
    const trasSelect = selectViejo.update.mock.calls[0][0];
    comprobarV2(trasSelect, "select antiguo", { edicion: true });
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
    comprobarV2(trasModal, "modal antiguo", { edicion: true });
    expect(titulo(trasModal)).toMatch(/Elige tu apuesta/);
    expect(JSON.parse(JSON.stringify(trasModal)).components[0].accent_color).toBe(0x1b8a55);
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
        comprobarV2(update.mock.calls[0][0], "update error", { edicion: true });
        expect(texto(update.mock.calls[0][0])).toContain("❌ Error dentro del panel");
    });
});

test("el recorte quita líneas enteras desde el final y conserva el pie sin partir menciones ni fechas", () => {
    const lineas = Array.from(
        { length: 20 },
        (_, i) => `linea ${i} completa · <@${100000 + i}> · <t:${1700000000 + i}:R> · ${"x".repeat(152)}`,
    );
    const embed = new EmbedBuilder()
        .setTitle("Pantalla larga")
        .setDescription(lineas.join("\n"))
        .setFooter({ text: "Pie que tiene que quedarse" });
    const payload = aV2({ embeds: [embed], components: [] });
    comprobarV2(payload, "recorte");
    const recortado = texto(payload);
    expect(recortado.length).toBeLessThanOrEqual(4000);
    const salida = recortado.split("\n");
    expect(salida[0]).toBe("## Pantalla larga");
    expect(salida.at(-1)).toBe("-# Pie que tiene que quedarse");
    const cuerpo = salida.slice(1, -1);
    expect(cuerpo.at(-1)).toBe("…");
    const lineasSalida = cuerpo[0] === "" ? cuerpo.slice(1) : cuerpo;
    for (const [i, linea] of lineasSalida.slice(0, -1).entries()) {
        expect(linea).toBe(lineas[i]);
    }
});

test("los pasos del panel de retos convierten el mensaje antiguo, y el mensaje público del reto sale en V2", async () => {
    const u = nuevo("retosv2", 5000);
    const rival = nuevo("retosrival", 5000);
    const matchId = `retos-v2-${++n}`;
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES (?, 'Betis', 'Sevilla', ?, 'abierto', 'laliga', 2, 3, 4)",
    ).run(matchId, new Date(Date.now() + 2 * 86400000).toISOString());
    const viejo = (customId, extra = {}) => ({
        customId,
        guildId: G,
        guildChannel: null,
        channelId: "c-retos",
        user: { id: u, username: u, tag: u },
        message: { id: "viejo", embeds: [{ data: { title: "Panel viejo" } }], interaction: { user: { id: u } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: `msg-${n}`, channelId: "c-retos" })),
        ...extra,
    });

    const duelo = viejo("retos_nuevo_duelo");
    await botonesRetos.handleButton(null, duelo);
    comprobarV2(duelo.update.mock.calls[0][0], "retos duelo", { edicion: true });

    const sinPartidos = jest.spyOn(retosSistema, "partidosParaRetar").mockReturnValueOnce([]);
    const conApi = viejo("retos_nuevo_partido");
    await botonesRetos.handleButton(null, conApi);
    sinPartidos.mockRestore();
    expect(conApi.deferUpdate).toHaveBeenCalled();
    comprobarV2(conApi.editReply.mock.calls[0][0], "retos editReply", { edicion: true });

    const elige = viejo("retos_partido_select", { values: [matchId] });
    await botonesRetos.handleSelect(null, elige);
    comprobarV2(elige.update.mock.calls[0][0], "retos select", { edicion: true });

    const modal = viejo(`retos_modal_d_ppt_${rival}`, {
        message: { id: "viejo" },
        guildId: G,
        channelId: "c-retos",
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "100" },
    });
    await botonesRetos.handleModal(null, modal);
    comprobarV2(modal.update.mock.calls[0][0], "retos modal", { edicion: true });
    const publico = modal.followUp.mock.calls[0][0];
    expect(publico.flags & FLAG_V2).toBe(FLAG_V2);
    expect(publico.embeds).toBeUndefined();
    expect(texto(publico)).toMatch(/Duelo/);

    const reto = db.prepare("SELECT * FROM retos WHERE creador = ? ORDER BY id DESC LIMIT 1").get(u);
    expect(reto).toMatchObject({ tipo: "duelo", rival, juego: "ppt" });
    const rechazo = {
        customId: `retos_rechazar_${reto.id}`,
        guildId: G,
        channelId: "c-retos",
        user: { id: rival, username: rival, tag: rival },
        message: { embeds: [{ data: { title: "Reto público" } }] },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
    await botonesRetos.handleButton(null, rechazo);
    const editado = rechazo.update.mock.calls[0][0];
    expect(editado.flags & FLAG_V2).toBe(FLAG_V2);
    expect(editado.content).toBeNull();
    expect(editado.embeds).toEqual([]);
    expect(texto(editado)).toMatch(/Devuelto/);
});

test("la vuelta de Sacar del banco a Economía sale en V2", async () => {
    const u = nuevo("economia", 0);
    db.prepare("UPDATE banco SET saldo = 500 WHERE userId = ?").run(u);
    const i = {
        customId: "dinero_modal_sacar",
        guildId: G,
        guild: { id: G },
        user: { id: u, username: u, tag: u },
        message: { id: "viejo", embeds: [{ data: { title: "Economía" } }] },
        isFromMessage: () => true,
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "100" },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
    await banco.handleModal(null, i);
    const payload = i.update.mock.calls[0][0];
    comprobarV2(payload, "vuelta a Economía", { edicion: true });
    expect(texto(payload)).toContain("Patrimonio neto");
});

test("el ranking de casino de /perfil sale en V2 y sin quien ya no está en el servidor", async () => {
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
    comprobarV2(payload, "ranking casino", {});
    expect(titulo(payload)).toBe("🏆 Ranking del Casino");
    expect(texto(payload)).not.toContain("Ido Casino");
    expect(metaDe(payload).podio[0].filas).toEqual([{ userId: "sigue", valor: "+500" }]);
});
