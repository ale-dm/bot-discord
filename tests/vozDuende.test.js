// Conversación por voz con el Duende (/escuchar → duende.run con silentTextReply): si la respuesta hablada falla (TTS
// sin audio, sin conexión...), el Duende contesta por texto en vez de quedarse mudo. Y la voz recibe el texto sin
// menciones de Discord.
process.env.DATA_DIR = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "el-duende-voz-"));
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.DUENDE_GIF_PROB = "0";

const mockRespuestas = [];
jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(async () => mockRespuestas.shift()),
}));
const mockVoz = jest.fn();
jest.mock("../src/services/duende/voz", () => ({
    ...jest.requireActual("../src/services/duende/voz"),
    tryVoiceReply: (...args) => mockVoz(...args),
}));

const duende = require("../src/commands/duende/duende");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const presencia = require("../src/systems/presencia");
const conversacionVoz = require("../src/systems/conversacionVoz");

const texto = (t) => ({
    text: t,
    functionCalls: undefined,
    candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: t }] } }],
});

function charlaDeVoz() {
    const enviados = [];
    return {
        enviados,
        id: "voz-1",
        user: { id: "u-voz", username: "ale" },
        channel: { id: "canal-voz-test", send: async (c) => enviados.push(c), isTextBased: () => true },
        forceVoiceReply: true,
        silentTextReply: true,
        deferReply: async () => {},
        editReply: async () => {},
        followUp: async () => {},
        options: { getSubcommand: () => "talk", getString: (n) => (n === "texto" ? "hola duende" : null) },
    };
}

beforeEach(() => {
    mockRespuestas.length = 0;
    mockVoz.mockReset();
});

test("si la voz funciona, no se manda nada por texto", async () => {
    mockRespuestas.push(texto("Hola, pesado."));
    mockVoz.mockResolvedValue(true);
    const i = charlaDeVoz();
    await duende.hablar(null, i);
    expect(mockVoz).toHaveBeenCalledWith(null, i, "Hola, pesado.");
    expect(i.enviados).toEqual([]);
});

test("si la voz falla, la respuesta va por texto al canal", async () => {
    mockRespuestas.push(texto("Hola, pesado."));
    mockVoz.mockResolvedValue(false);
    const i = charlaDeVoz();
    await duende.hablar(null, i);
    expect(i.enviados).toEqual([{ content: "🗣️ Hola, pesado.", allowedMentions: { parse: ["users"] } }]);
});

test("si una herramienta desconecta la voz («vete»), no se vuelve a entrar y la respuesta sale por texto", async () => {
    const { DUENDE_TOOL_EXECUTORS } = require("../src/services/duende/herramientas");
    const original = DUENDE_TOOL_EXECUTORS.salir_del_canal;
    DUENDE_TOOL_EXECUTORS.salir_del_canal = (args, ctx) => {
        ctx.vozDesconectada = true;
        return Promise.resolve({ ok: true });
    };
    try {
        mockRespuestas.push(
            {
                text: undefined,
                functionCalls: [{ id: "c1", name: "salir_del_canal", args: {} }],
                candidates: [
                    { finishReason: "STOP", content: { role: "model", parts: [{ functionCall: { name: "salir_del_canal", args: {} } }] } },
                ],
            },
            texto("Adiós."),
        );
        mockVoz.mockResolvedValue(true);
        const i = charlaDeVoz();
        await duende.hablar(null, i);
        expect(mockVoz).not.toHaveBeenCalled();
        expect(i.vozDesconectada).toBe(true);
        expect(i.enviados).toEqual([{ content: "🗣️ Adiós.", allowedMentions: { parse: ["users"] } }]);
    } finally {
        DUENDE_TOOL_EXECUTORS.salir_del_canal = original;
    }
});

test("al colgar la conversación (cancelado) no se intenta hablar ni se manda texto de respaldo", async () => {
    const { responderPorVoz } = require("../src/services/duende/chat/enviar");
    const i = { ...charlaDeVoz(), cancelado: () => true };
    await responderPorVoz(null, i, "Hola, pesado.", "Hola, pesado.");
    expect(mockVoz).not.toHaveBeenCalled();
    expect(i.enviados).toEqual([]);
});

test("en la conversación gratis por turnos «vete» sale del canal y cuelga la conversación", async () => {
    const G = "g-voz-duende-vete";
    conversacionVoz._reiniciar();
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    conversacionVoz.registrar(G, { modo: "gratis", canalId: "canal-voz", abiertaPor: "u-voz", escuchaA: "u-voz" });
    const espiaPresencia = jest
        .spyOn(presencia, "actual")
        .mockReturnValue({ canalId: "canal-voz", canalNombre: "Sala", guardia: null, conexion: {} });
    try {
        mockRespuestas.push(
            {
                text: undefined,
                functionCalls: [{ id: "c1", name: "salir_del_canal", args: {} }],
                candidates: [
                    { finishReason: "STOP", content: { role: "model", parts: [{ functionCall: { name: "salir_del_canal", args: {} } }] } },
                ],
            },
            texto("Adiós."),
        );
        mockVoz.mockResolvedValue(true);
        const i = {
            ...charlaDeVoz(),
            guild: { id: G, members: { me: { voice: { channelId: null } }, cache: new Map() } },
            conversacionGratis: true,
            member: {
                id: "u1",
                displayName: "Ana",
                voice: { channel: { id: "canal-voz", name: "Sala" } },
                roles: { cache: new Map() },
                permissions: { has: () => false },
            },
        };
        await duende.hablar(null, i);
        expect(i.vozDesconectada).toBe(true);
        expect(mockVoz).not.toHaveBeenCalled();
        expect(i.enviados).toEqual([{ content: "🗣️ Adiós.", allowedMentions: { parse: ["users"] } }]);
    } finally {
        espiaPresencia.mockRestore();
        conversacionVoz._reiniciar();
    }
});

test("en el chat normal la voz no se espera ni cambia la respuesta por texto", async () => {
    mockRespuestas.push(texto("Qué quieres."));
    mockVoz.mockReturnValue(new Promise(() => {})); // una voz que no termina nunca no bloquea la respuesta
    const i = { ...charlaDeVoz(), silentTextReply: false, forceVoiceReply: false, enviados: [] };
    i.editReply = async (p) => i.enviados.push(typeof p === "string" ? p : p.content);
    await duende.hablar(null, i);
    expect(i.enviados).toEqual(["Qué quieres."]);
});
