// #661: lo que El Duende contesta por su cuenta (sin mención ni su nombre) no gasta ni depende del cupo personal,
// pero sí del global. Con mención o nombre se descuenta igual que antes. Gemini y Discord simulados.
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "el-duende-cupo-no-pedida-"));
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.DUENDE_GIF_PROB = "0";
process.env.DUENDE_DAILY_LIMIT = "3";
process.env.DUENDE_DAILY_LIMIT_USER = "1";

const respuestas = [];
jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(async () => {
        const siguiente = respuestas.shift();
        if (siguiente instanceof Error) throw siguiente;
        return siguiente || { text: "Respuesta", candidates: [] };
    }),
}));
jest.mock("../src/systems/duende/recuerdosAuto", () => ({ observar: jest.fn() }));
jest.mock("../src/services/duende/voz", () => ({ tryVoiceReply: jest.fn(async () => false) }));
jest.mock("../src/services/giphy", () => ({ getGifForText: jest.fn(async () => null) }));

const guildSettings = require("../src/systems/guildSettings");
const xpSystem = require("../src/systems/xpSystem");
const cuotas = require("../src/systems/duende/cuotas");
const { registrarMensajes } = require("../src/core/mensajes");

const G = "g-cupo-no-pedida";
const U = "u1";
let n = 0;
let c;

function cliente() {
    return {
        user: { id: "bot-id" },
        on: (evento, fn) => evento === "messageCreate" && (c.emitir = fn),
    };
}

function mensaje({ contenido, mencion = false } = {}) {
    const canalId = `canal-cupo-${++n}`;
    return {
        id: `msg-cupo-${++n}`,
        content: contenido,
        channelId: canalId,
        guildId: G,
        guild: { id: G },
        member: { id: U, displayName: "Usuario" },
        author: { id: U, bot: false, tag: "usuario#1", username: "usuario" },
        attachments: new Map(),
        mentions: { has: (x) => mencion && x === "bot-id" },
        channel: { id: canalId, sendTyping: jest.fn(async () => {}), send: jest.fn(async () => ({})) },
        react: jest.fn(async () => {}),
    };
}

function agotarPersonal() {
    cuotas.consumir([[`chat:${U}`, 1]]);
    expect(cuotas.usadas(`chat:${U}`)).toBe(1);
}

beforeEach(() => {
    jest.clearAllMocks();
    respuestas.length = 0;
    require("../src/core/db").prepare("DELETE FROM duende_cuotas WHERE clave LIKE 'chat:%'").run();
    c = cliente();
    registrarMensajes(c);
    jest.spyOn(xpSystem, "handleMessageXp").mockResolvedValue();
    guildSettings.setSetting(G, "duende.allowed_channel_id", "");
    jest.spyOn(Math, "random").mockReturnValue(0); // siempre contesta si decide hacerlo
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("cupo personal de respuestas del Duende (#661)", () => {
    test("sin mención ni nombre no gasta el cupo personal, pero sí el global", async () => {
        agotarPersonal();
        const m = mensaje({ contenido: "qué buen día hace" });
        await c.emitir(m);

        expect(m.channel.send).toHaveBeenCalledTimes(1);
        expect(cuotas.usadas(`chat:${U}`)).toBe(1);
        expect(cuotas.usadas("chat:global")).toBe(1);
    });

    test("con su nombre gasta el cupo personal y, si está agotado, avisa y no llama a la IA", async () => {
        agotarPersonal();
        respuestas.push({ text: "No debería salir" });
        const m = mensaje({ contenido: "duende, ¿qué tal?" });
        await c.emitir(m);

        expect(m.channel.send).toHaveBeenCalledTimes(1);
        expect(m.channel.send.mock.calls[0][0].content).toMatch(/Ya has gastado tus 1 respuestas de hoy/);
        expect(cuotas.usadas(`chat:${U}`)).toBe(1);
        expect(cuotas.usadas("chat:global")).toBe(0); // al fallar el personal no gasta nada
    });

    test("con mención gasta el cupo personal y el global igual que antes", async () => {
        const m = mensaje({ contenido: "hola", mencion: true });
        await c.emitir(m);

        expect(m.channel.send).toHaveBeenCalledTimes(1);
        expect(m.channel.send.mock.calls[0][0].content).toBe("Respuesta");
        expect(cuotas.usadas(`chat:${U}`)).toBe(1);
        expect(cuotas.usadas("chat:global")).toBe(1);
    });

    test("sin mención, con el global agotado se calla y no suelta el aviso de cupo personal", async () => {
        cuotas.consumir([["chat:global", 3]]);
        cuotas.consumir([["chat:global", 3]]);
        cuotas.consumir([["chat:global", 3]]);
        const m = mensaje({ contenido: "qué buen día hace" });
        await c.emitir(m);

        expect(m.channel.send).not.toHaveBeenCalled();
        expect(cuotas.usadas(`chat:${U}`)).toBe(0);
    });

    test("si falla la IA en una respuesta no pedida, se devuelve solo el cupo global", async () => {
        agotarPersonal();
        respuestas.push(new Error("caída simulada"));
        const m = mensaje({ contenido: "qué buen día hace" });
        await c.emitir(m);

        expect(m.channel.send).not.toHaveBeenCalled();
        expect(cuotas.usadas("chat:global")).toBe(0);
        expect(cuotas.usadas(`chat:${U}`)).toBe(1); // no se toca un cupo que no se había gastado
    });
});
