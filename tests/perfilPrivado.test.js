// /perfil privado:sí (#992): la respuesta, la comparación y todo lo que se abre desde ella (economía, juegos,
// apuestas, casino...) se quedan en privado, también tras reiniciar (el id del mensaje queda en la BD). Solo afecta
// al árbol abierto desde el perfil privado; los demás paneles efímeros no cambian.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const privacidad = require("../src/systems/privacidadEconomia");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfilCmd = require("../src/commands/progresion/perfil");
const juegos = require("../src/commands/juegos/juegos");
const apuestas = require("../src/juegos/apuestas/apuestas");
const { protegerPerfilPrivado, publico } = require("../src/discord/respuestas");
const { FLAG_V2 } = require("../src/paneles/v2");
const { titulo } = require("./helpers/v2");

const G = "g-priv";
const guild = {
    id: G,
    name: "Servidor",
    members: { cache: new Map(), fetch: async () => null },
    iconURL: () => null,
};
const esEfimero = (payload) => Boolean(payload?.flags & MessageFlags.Ephemeral);
let n = 0;
const idMensaje = (prefijo) => `${prefijo}-${++n}`;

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
    followUp: jest.fn(async () => {}),
    showModal: jest.fn(async () => {}),
    ...extra,
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("con privado:sí el perfil y la comparación se responden en privado y el mensaje queda marcado; sin la opción, en público", async () => {
    const id = idMensaje("perfil");
    const privado = interaccion({
        options: { getUser: () => null, getString: () => null, getBoolean: (n) => (n === "privado" ? true : null) },
    });
    privado.reply.mockResolvedValue({ resource: { message: { id } } });
    await perfilCmd.run(null, privado);
    const llamada = privado.reply.mock.calls[0][0];
    expect(esEfimero(llamada)).toBe(true);
    expect(llamada.withResponse).toBe(true);
    expect(perfilPrivado.esDePerfilPrivado(id)).toBe(true);
    // Persistido en la BD (config), no en memoria: sobrevive a reinicios.
    expect(db.prepare("SELECT 1 FROM config WHERE clave = ?").get(`${perfilPrivado.PREFIJO}${id}`)).toBeTruthy();

    const idPublico = idMensaje("perfil-pub");
    const publicoI = interaccion({ options: { getUser: () => null, getString: () => null, getBoolean: () => null } });
    publicoI.reply.mockResolvedValue({ resource: { message: { id: idPublico } } });
    await perfilCmd.run(null, publicoI);
    expect(publicoI.reply.mock.calls[0][0].flags).toBeUndefined();
    expect(publicoI.reply.mock.calls[0][0].withResponse).toBeUndefined();
    expect(perfilPrivado.esDePerfilPrivado(idPublico)).toBe(false);

    const idCon = idMensaje("perfil-con");
    const con = interaccion({
        options: {
            getUser: (n) => (n === "con" ? { id: "otra" } : n === "usuario" ? { id: "yo" } : null),
            getString: () => null,
            getBoolean: (n) => (n === "privado" ? true : null),
        },
    });
    con.reply.mockResolvedValue({ resource: { message: { id: idCon } } });
    await perfilCmd.run(null, con);
    expect(esEfimero(con.reply.mock.calls[0][0])).toBe(true);
    expect(perfilPrivado.esDePerfilPrivado(idCon)).toBe(true);
});

test("abrirPerfil reutilizable en privado respeta lo que oculta la otra persona", async () => {
    privacidad.fijar("oculta", true);
    const id = idMensaje("abrir");
    const i = interaccion();
    i.reply.mockResolvedValue({ resource: { message: { id } } });
    await perfilCmd.abrirPerfil(i, { targetId: "oculta", privado: true });
    const payload = i.reply.mock.calls[0][0];
    expect(esEfimero(payload)).toBe(true);
    expect(payload.embeds[0].data.fields.some((f) => f.name === "💰 Dinero")).toBe(false);
    expect(perfilPrivado.esDePerfilPrivado(id)).toBe(true);
});

test("un reply de un mensaje marcado hereda el privado y marca el mensaje nuevo; uno de un efímero no marcado no cambia", async () => {
    const futuro = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    db.prepare(
        "INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away) VALUES ('priv-1', 'Celta', 'Alavés', ?, 'abierto', 'laliga', 2, 3, 4)",
    ).run(futuro);
    global.fetch = jest.fn(async () => ({ json: async () => ({ teams: null }) }));
    try {
        const mensajePrivado = idMensaje("apuestas-padre");
        perfilPrivado.marcar(mensajePrivado);
        const hijo = idMensaje("apuestas-hijo");
        const privado = interaccion({
            customId: "apuestas_select_partido",
            values: ["priv-1"],
            message: { id: mensajePrivado, flags: MessageFlags.Ephemeral, interaction: { user: { id: "yo" } } },
        });
        const replyPrivado = privado.reply;
        replyPrivado.mockResolvedValue({ resource: { message: { id: hijo } } });
        protegerPerfilPrivado(privado);
        await apuestas.handleSelectMenu(null, privado);
        expect(esEfimero(replyPrivado.mock.calls[0][0])).toBe(true);
        expect(perfilPrivado.esDePerfilPrivado(hijo)).toBe(true);

        // Un mensaje efímero cualquiera (no abierto desde el perfil) no se toca.
        const ajeno = interaccion({
            customId: "apuestas_select_partido",
            values: ["priv-1"],
            message: { id: idMensaje("otro-efimero"), flags: MessageFlags.Ephemeral, interaction: { user: { id: "yo" } } },
        });
        const replyAjeno = ajeno.reply;
        protegerPerfilPrivado(ajeno);
        await apuestas.handleSelectMenu(null, ajeno);
        expect(esEfimero(replyAjeno.mock.calls[0][0])).toBe(false);
        expect(replyAjeno.mock.calls[0][0].flags & FLAG_V2).toBe(FLAG_V2);

        // Un mensaje público o antiguo tampoco.
        const viejo = interaccion({ customId: "apuestas_select_partido", values: ["priv-1"] });
        const replyViejo = viejo.reply;
        protegerPerfilPrivado(viejo);
        await apuestas.handleSelectMenu(null, viejo);
        expect(esEfimero(replyViejo.mock.calls[0][0])).toBe(false);
        expect(replyViejo.mock.calls[0][0].flags & FLAG_V2).toBe(FLAG_V2);
    } finally {
        delete global.fetch;
    }
});

test("protegerPerfilPrivado cubre reply, deferReply y followUp; publico() se salta la herencia", async () => {
    const mensaje = idMensaje("envuelto");
    perfilPrivado.marcar(mensaje);
    const privado = interaccion({ message: { id: mensaje, flags: MessageFlags.Ephemeral } });
    const reply = privado.reply;
    const deferReply = privado.deferReply;
    const followUp = privado.followUp;
    reply.mockResolvedValue({ resource: { message: { id: idMensaje("hijo-reply") } } });
    deferReply.mockResolvedValue({ interaction: { responseMessageId: idMensaje("hijo-defer") } });
    followUp.mockResolvedValue({ id: idMensaje("hijo-follow") });
    protegerPerfilPrivado(privado);

    await privado.reply({ content: "hola", flags: 1 << 15 });
    expect(reply.mock.calls[0][0].flags).toBe((1 << 15) | MessageFlags.Ephemeral);
    expect(reply.mock.calls[0][0].withResponse).toBe(true);
    await privado.deferReply();
    expect(esEfimero(deferReply.mock.calls[0][0])).toBe(true);
    const hijoFollow = await privado.followUp({ content: "aviso" });
    expect(esEfimero(followUp.mock.calls[0][0])).toBe(true);
    expect(perfilPrivado.esDePerfilPrivado(hijoFollow.id)).toBe(true);

    // publico(...) mantiene la respuesta fuera del privado y no marca el mensaje nuevo.
    const idPublico = idMensaje("follow-publico");
    const followUpPub = followUp;
    followUpPub.mockResolvedValueOnce({ id: idPublico });
    await privado.followUp(publico({ content: "reto" }));
    expect(followUpPub.mock.calls.at(-1)[0].flags).toBeUndefined();
    expect(perfilPrivado.esDePerfilPrivado(idPublico)).toBe(false);

    // El flag de respuesta pública hace que los followUp siguientes de esa interacción también salgan públicos.
    const deferPub = jest.fn(async () => {});
    const followPub = jest.fn(async () => ({ id: idMensaje("siguiente") }));
    const iPub = interaccion({ message: { id: mensaje, flags: MessageFlags.Ephemeral }, deferReply: deferPub, followUp: followPub });
    protegerPerfilPrivado(iPub);
    await iPub.deferReply(publico({}));
    expect(deferPub.mock.calls[0][0].flags).toBeUndefined();
    await iPub.followUp({ content: "trozo" });
    expect(followPub.mock.calls[0][0].flags).toBeUndefined();
});

test("la pestaña 🎲 Juegos del perfil privado abre el casino en un mensaje nuevo privado y sus partidas no publican nada", async () => {
    dinero.asegurarCuenta("yo");
    db.prepare("UPDATE banco SET enMano = 1000, saldo = 0 WHERE userId = 'yo'").run();
    const mensajePrivado = idMensaje("tabs");
    perfilPrivado.marcar(mensajePrivado);
    const mensaje = { id: mensajePrivado, flags: MessageFlags.Ephemeral, interaction: { user: { id: "yo" } } };

    let idCasino = null;
    for (let n = 0; n < 2; n++) {
        const tab = interaccion({ customId: "perfil_juegos_yo_yo", message: mensaje });
        const reply = tab.reply;
        const id = idMensaje("casino-panel");
        reply.mockResolvedValue({ resource: { message: { id } } });
        protegerPerfilPrivado(tab);
        await perfilCmd.handleButton(null, tab);
        expect(tab.update).not.toHaveBeenCalled();
        expect(esEfimero(reply.mock.calls[0][0])).toBe(true);
        expect(reply.mock.calls[0][0].flags & FLAG_V2).toBe(FLAG_V2);
        expect(titulo(reply.mock.calls[0][0])).toBe("🎰 Casino — Tu resumen");
        expect(perfilPrivado.esDePerfilPrivado(id)).toBe(true);
        idCasino = id;
    }
    const mensajeCasino = { id: idCasino, flags: MessageFlags.Ephemeral, interaction: { user: { id: "yo" } } };

    const casino = interaccion({ customId: "casino_tragaperras", message: mensajeCasino });
    const replyCasino = casino.reply;
    protegerPerfilPrivado(casino);
    await juegos.handleButton(null, casino);
    expect(casino.update).toHaveBeenCalled();
    expect(replyCasino).not.toHaveBeenCalled();

    const partida = interaccion({ customId: "casino_play_ppt_100_piedra", message: mensajeCasino });
    const replyPartida = partida.reply;
    protegerPerfilPrivado(partida);
    await juegos.handleButton(null, partida);
    expect(partida.update).toHaveBeenCalled();
    expect(replyPartida).not.toHaveBeenCalled();
});
