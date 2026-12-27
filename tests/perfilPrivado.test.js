// /perfil privado:sí (#992): la respuesta, la comparación y todo lo que se abre desde ella (economía, juegos,
// apuestas, casino...) se quedan en privado. Sin la opción, o desde mensajes públicos antiguos, todo sigue igual.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const privacidad = require("../src/systems/privacidadEconomia");
const perfilCmd = require("../src/commands/progresion/perfil");
const juegos = require("../src/commands/juegos/juegos");
const apuestas = require("../src/juegos/apuestas/apuestas");
const { heredarEfimero, mensajeEsEfimero } = require("../src/discord/respuestas");

const G = "g-priv";
const guild = {
    id: G,
    name: "Servidor",
    members: { cache: new Map(), fetch: async () => null },
    iconURL: () => null,
};
const esEfimero = (payload) => Boolean(payload?.flags & MessageFlags.Ephemeral);

const interaccion = (extra = {}) => ({
    guild,
    guildId: G,
    user: { id: "yo", username: "yo", tag: "yo" },
    client: { users: { fetch: async (id) => ({ id, username: id }) } },
    message: { interaction: { user: { id: "yo" } } },
    options: { getUser: () => null, getString: () => null, getBoolean: () => null },
    reply: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    deferReply: jest.fn(async () => {}),
    showModal: jest.fn(async () => {}),
    ...extra,
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("con privado:sí el perfil y la comparación se responden en privado; sin la opción, en público", async () => {
    const privado = interaccion({
        options: { getUser: () => null, getString: () => null, getBoolean: (n) => (n === "privado" ? true : null) },
    });
    await perfilCmd.run(null, privado);
    expect(esEfimero(privado.reply.mock.calls[0][0])).toBe(true);

    const publico = interaccion({ options: { getUser: () => null, getString: () => null, getBoolean: () => null } });
    await perfilCmd.run(null, publico);
    expect(publico.reply.mock.calls[0][0].flags).toBeUndefined();

    const con = interaccion({
        options: {
            getUser: (n) => (n === "con" ? { id: "otra" } : n === "usuario" ? { id: "yo" } : null),
            getString: () => null,
            getBoolean: (n) => (n === "privado" ? true : null),
        },
    });
    await perfilCmd.run(null, con);
    expect(esEfimero(con.reply.mock.calls[0][0])).toBe(true);
});

test("abrirPerfil reutilizable en privado respeta lo que oculta la otra persona", async () => {
    privacidad.fijar("oculta", true);
    const i = interaccion();
    await perfilCmd.abrirPerfil(i, { targetId: "oculta", privado: true });
    const payload = i.reply.mock.calls[0][0];
    expect(esEfimero(payload)).toBe(true);
    expect(payload.embeds[0].data.fields.some((f) => f.name === "💰 Dinero")).toBe(false);
});

test("una respuesta nueva desde un botón de mensaje efímero hereda el privado; desde uno público, no", async () => {
    const futuro = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES ('priv-1', 'Celta', 'Alavés', ?, 'abierto', 'laliga', 2, 3, 4)",
    ).run(futuro);
    global.fetch = jest.fn(async () => ({ json: async () => ({ teams: null }) }));
    try {
        const privado = interaccion({
            customId: "apuestas_select_partido",
            values: ["priv-1"],
            message: { flags: MessageFlags.Ephemeral, interaction: { user: { id: "yo" } } },
        });
        const replyPrivado = privado.reply;
        heredarEfimero(privado);
        await apuestas.handleSelectMenu(null, privado);
        expect(esEfimero(replyPrivado.mock.calls[0][0])).toBe(true);

        const viejo = interaccion({ customId: "apuestas_select_partido", values: ["priv-1"] });
        heredarEfimero(viejo);
        await apuestas.handleSelectMenu(null, viejo);
        expect(viejo.reply.mock.calls[0][0].flags).toBeUndefined();
    } finally {
        delete global.fetch;
    }
});

test("heredarEfimero cubre reply y deferReply, conserva flags y no toca update", async () => {
    const privado = interaccion({ message: { flags: MessageFlags.Ephemeral } });
    const reply = privado.reply;
    const deferReply = privado.deferReply;
    heredarEfimero(privado);
    await privado.reply({ content: "hola", flags: 1 << 15 });
    expect(reply.mock.calls[0][0].flags).toBe((1 << 15) | MessageFlags.Ephemeral);
    await privado.deferReply();
    expect(esEfimero(deferReply.mock.calls[0][0])).toBe(true);

    const publico = interaccion();
    heredarEfimero(publico);
    await publico.reply("hola");
    expect(publico.reply).toBeDefined();
    expect(publico.reply.mock.calls[0][0]).toBe("hola");
    expect(mensajeEsEfimero(publico.message)).toBe(false);
});

test("navegar por las pestañas y abrir una partida desde un perfil privado no publica nada", async () => {
    dinero.asegurarCuenta("yo");
    db.prepare("UPDATE banco SET enMano = 1000, saldo = 0 WHERE userId = 'yo'").run();
    const mensaje = { flags: MessageFlags.Ephemeral, interaction: { user: { id: "yo" } } };

    for (let n = 0; n < 2; n++) {
        const tab = interaccion({ customId: "perfil_juegos_yo_yo", message: mensaje });
        const reply = tab.reply;
        heredarEfimero(tab);
        await perfilCmd.handleButton(null, tab);
        expect(tab.update).toHaveBeenCalled();
        expect(reply).not.toHaveBeenCalled();
    }

    const casino = interaccion({ customId: "casino_tragaperras", message: mensaje });
    const replyCasino = casino.reply;
    heredarEfimero(casino);
    await juegos.handleButton(null, casino);
    expect(casino.update).toHaveBeenCalled();
    expect(replyCasino).not.toHaveBeenCalled();

    const partida = interaccion({ customId: "casino_play_ppt_100_piedra", message: mensaje });
    const replyPartida = partida.reply;
    heredarEfimero(partida);
    await juegos.handleButton(null, partida);
    expect(partida.update).toHaveBeenCalled();
    expect(replyPartida).not.toHaveBeenCalled();
});
