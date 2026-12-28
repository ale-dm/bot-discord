// Paneles efímeros que NO vienen del perfil privado (Duende, Plex) siguen respondiendo como antes; y lo público por
// naturaleza (hablar al Duende, convocar cine) sigue saliendo al canal aunque se llegue desde un perfil privado.
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.DUENDE_GIF_PROB = "0";
const mockRespuestas = [];
jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(async () => mockRespuestas.shift()),
}));

const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const duende = require("../src/commands/duende/duende");
const plex = require("../src/commands/plex/plex");
const perfilPrivado = require("../src/systems/perfilPrivado");
const { protegerPerfilPrivado } = require("../src/discord/respuestas");

const texto = (t) => ({
    text: t,
    functionCalls: undefined,
    candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: t }] } }],
});
const esEfimero = (payload) => Boolean(payload?.flags & MessageFlags.Ephemeral);
let n = 0;
const idMensaje = (prefijo) => `${prefijo}-${++n}`;

function interaccionDuende(id) {
    return {
        customId: "duendepanel_modal_hablar",
        message: { id, flags: MessageFlags.Ephemeral },
        user: { id: "u1", username: "alex", tag: "alex" },
        channel: { id: `canal-duende-${++n}`, send: async () => {} },
        member: { permissions: { has: () => false } },
        fields: { getTextInputValue: (campo) => (campo === "texto" ? "hola" : "") },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
}

function interaccionCine(id, guildId) {
    return {
        customId: "plex_modal_cine",
        message: { id, flags: MessageFlags.Ephemeral },
        guildId,
        channelId: "canal-cine",
        user: { id: "ana" },
        fields: {
            getTextInputValue: () => "Dune",
            getStringSelectValues: (campo) => ({ hora: ["23"], minuto: ["30"] })[campo],
            getRadioGroup: () => "no",
        },
        reply: jest.fn(async () => {}),
        fetchReply: jest.fn(async () => ({ id: idMensaje("sesion") })),
    };
}

beforeEach(() => {
    mockRespuestas.length = 0;
    db.prepare("DELETE FROM cine_asistentes").run();
    db.prepare("DELETE FROM cine_sesiones").run();
});

test("un panel efímero del Duende que no viene del perfil responde como siempre: Hablar usa deferReply público", async () => {
    mockRespuestas.push(texto("Hola, pesado."));
    const i = interaccionDuende(idMensaje("duende-efimero"));
    const deferReply = i.deferReply;
    const editReply = i.editReply;
    protegerPerfilPrivado(i);
    await duende.handleModal(null, i);
    expect(deferReply).toHaveBeenCalled();
    expect(esEfimero(deferReply.mock.calls[0][0])).toBe(false);
    expect(editReply.mock.calls[0][0].content).toBe("Hola, pesado.");
});

test("un formulario de sesión de cine de un panel efímero que no viene del perfil responde en público", async () => {
    const G = `g-cine-pub-${++n}`;
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, xp, nivel, xp_total) VALUES (?, 'ana', 0, 20, 0)").run(G);
    const i = interaccionCine(idMensaje("cine-efimero"), G);
    const reply = i.reply;
    protegerPerfilPrivado(i);
    await plex.handleModal(null, i);
    expect(esEfimero(reply.mock.calls[0][0])).toBe(false);
});

test("dentro de un perfil privado, hablar al Duende y convocar cine siguen saliendo al canal", async () => {
    // Duende.
    const msgDuende = idMensaje("duende-privado");
    perfilPrivado.marcar(msgDuende);
    mockRespuestas.push(texto("Te oigo."));
    const d = interaccionDuende(msgDuende);
    const deferReply = d.deferReply;
    protegerPerfilPrivado(d);
    await duende.handleModal(null, d);
    expect(esEfimero(deferReply.mock.calls[0][0])).toBe(false);

    // Cine.
    const G = `g-cine-priv-${++n}`;
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, xp, nivel, xp_total) VALUES (?, 'ana', 0, 20, 0)").run(G);
    const msgCine = idMensaje("cine-privado");
    perfilPrivado.marcar(msgCine);
    const c = interaccionCine(msgCine, G);
    const sesionId = idMensaje("sesion-publica");
    c.fetchReply.mockResolvedValue({ id: sesionId });
    const reply = c.reply;
    protegerPerfilPrivado(c);
    await plex.handleModal(null, c);
    expect(esEfimero(reply.mock.calls[0][0])).toBe(false);
    expect(perfilPrivado.esDePerfilPrivado(sesionId)).toBe(false);
});
