// #671: las respuestas del Duende a un mensaje del chat salen citándolo, sin notificar de nuevo al autor y sin
// perder las menciones. Trozos, GIF, propuestas e imágenes salen sueltos; si el mensaje original se borró, suelto.
const guildSettings = require("../src/systems/guildSettings");
const xpSystem = require("../src/systems/xpSystem");
const duendeCommand = require("../src/commands/duende/duende");
const { registrarMensajes } = require("../src/core/mensajes");

jest.mock("../src/commands/duende/duende", () => ({ hablar: jest.fn() }));
jest.mock("../src/systems/duende/recuerdosAuto", () => ({ observar: jest.fn() }));

const G = "g-mensajes-cita";
let n = 0;
let c;

function mensaje({ contenido = "duende, hola", canal } = {}) {
    const id = `msg-cita-${++n}`;
    const canalId = canal || `canal-cita-${++n}`;
    return {
        id,
        content: contenido,
        channelId: canalId,
        guildId: G,
        guild: { id: G },
        member: { id: "u1" },
        author: { id: "u1", bot: false, tag: "usuario#1" },
        attachments: new Map(),
        mentions: { has: (x) => x === "bot-id" },
        channel: { id: canalId, sendTyping: jest.fn(async () => {}), send: jest.fn(async () => ({})) },
        react: jest.fn(async () => {}),
    };
}

beforeEach(() => {
    jest.clearAllMocks();
    c = { user: { id: "bot-id" }, on: (evento, fn) => evento === "messageCreate" && (c.emitir = fn) };
    registrarMensajes(c);
    jest.spyOn(xpSystem, "handleMessageXp").mockResolvedValue();
    guildSettings.setSetting(G, "duende.allowed_channel_id", "");
    jest.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => jest.restoreAllMocks());

test("la respuesta principal sale citando el mensaje, sin notificar al autor y con las menciones intactas", async () => {
    duendeCommand.hablar.mockImplementation(async (_client, interaction) => {
        await interaction.editReply({ content: "Hola <@u2>" });
    });
    const m = mensaje();
    await c.emitir(m);

    expect(m.channel.send).toHaveBeenCalledTimes(1);
    expect(m.channel.send.mock.calls[0][0]).toEqual({
        content: "Hola <@u2>",
        allowedMentions: { parse: ["users", "roles", "everyone"], repliedUser: false },
        reply: { messageReference: m.id, failIfNotExists: false },
    });
});

test("los trozos y las propuestas salen sueltos: solo cita la primera respuesta", async () => {
    duendeCommand.hablar.mockImplementation(async (_client, interaction) => {
        await interaction.editReply("Respuesta");
        await interaction.followUp("Un trozo");
        await interaction.followUp({ embeds: [], components: [] });
    });
    const m = mensaje();
    await c.emitir(m);

    expect(m.channel.send).toHaveBeenCalledTimes(3);
    expect(m.channel.send.mock.calls[0][0].reply).toBeTruthy();
    expect(m.channel.send.mock.calls[1][0]).toBe("Un trozo");
    expect(m.channel.send.mock.calls[2][0].reply).toBeUndefined();
});

test("si el mensaje original ya no existe, la respuesta se envía suelta sin avisar de error", async () => {
    duendeCommand.hablar.mockImplementation(async (_client, interaction) => {
        await interaction.editReply("Hola");
    });
    const m = mensaje();
    m.channel.send.mockRejectedValueOnce(new Error("Unknown Message"));
    await c.emitir(m);

    expect(m.channel.send).toHaveBeenCalledTimes(2);
    expect(m.channel.send.mock.calls[0][0].reply).toBeTruthy();
    expect(m.channel.send.mock.calls[1][0]).toBe("Hola");
});

test("el aviso de error también cita el mensaje", async () => {
    duendeCommand.hablar.mockRejectedValueOnce(new Error("boom"));
    const m = mensaje();
    await c.emitir(m);

    expect(m.channel.send).toHaveBeenCalledTimes(1);
    expect(m.channel.send.mock.calls[0][0]).toMatchObject({
        content: expect.stringContaining("Hubo un error"),
        reply: { messageReference: m.id, failIfNotExists: false },
        allowedMentions: { repliedUser: false },
    });
});

test("el aviso de que no ha podido responder también cita el mensaje", async () => {
    duendeCommand.hablar.mockResolvedValueOnce();
    const m = mensaje();
    await c.emitir(m);

    expect(m.channel.send).toHaveBeenCalledTimes(1);
    expect(m.channel.send.mock.calls[0][0]).toMatchObject({
        content: expect.stringContaining("No he podido responder"),
        reply: { messageReference: m.id, failIfNotExists: false },
        allowedMentions: { repliedUser: false },
    });
});
