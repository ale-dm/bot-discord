// Chat del Duende por OpenCode (OPENCODE_CHAT=1): mismas herramientas que con Gemini, Gemini de respaldo si OpenCode
// falla antes de ejecutar ninguna, y nunca repetir con Gemini una acción que ya se hizo.
process.env.GOOGLE_API_KEY = "clave-de-prueba";

jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(),
}));
const mockEjecutor = jest.fn();
jest.mock("../src/services/duende/herramientas", () => ({
    DUENDE_CORE_TOOL_DECLARATIONS: [
        {
            name: "ver_nivel",
            description: "Nivel de un usuario",
            parameters: { type: "OBJECT", properties: { usuario: { type: "STRING" } }, required: ["usuario"] },
        },
    ],
    DUENDE_PLEX_TOOL_DECLARATIONS: [],
    DUENDE_SEERR_TOOL_DECLARATIONS: [],
    DUENDE_ECONOMIA_TOOL_DECLARATIONS: [],
    DUENDE_IMAGEN_TOOL_DECLARATIONS: [],
    DUENDE_SONIDOS_TOOL_DECLARATIONS: [],
    DUENDE_VOZ_TOOL_DECLARATIONS: [],
    DUENDE_TOOL_EXECUTORS: { ver_nivel: (...a) => mockEjecutor(...a) },
}));
jest.mock("../src/systems/alertas", () => ({ alertar: jest.fn(() => Promise.resolve(1)) }));
const alertas = require("../src/systems/alertas");
const { generateContentWithTimeout } = require("../src/services/geminiClient");
const { generarConGemini } = require("../src/services/duende/gemini");

const fetchOriginal = global.fetch;
const CLAVES = [
    "OPENCODE_CHAT",
    "OPENCODE_API_KEY",
    "OPENCODE_CHAT_MODEL",
    "OPENCODE_BASE_URL",
    "OPENCODE_REASONING",
    "OPENCODE_MAX_RONDAS",
];
const guardado = {};

const ok = (message) => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ choices: [{ message }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
});
const llamadaNivel = {
    role: "assistant",
    content: null,
    tool_calls: [{ id: "c1", type: "function", function: { name: "ver_nivel", arguments: '{"usuario":"ana"}' } }],
};

beforeEach(() => {
    for (const c of CLAVES) guardado[c] = process.env[c];
    process.env.OPENCODE_CHAT = "1";
    process.env.OPENCODE_API_KEY = "clave-oc";
    process.env.OPENCODE_CHAT_MODEL = "modelo-chat";
    process.env.OPENCODE_BASE_URL = "https://example.test/go";
    generateContentWithTimeout.mockReset();
    mockEjecutor.mockReset();
});

afterEach(() => {
    for (const c of CLAVES) {
        if (guardado[c] === undefined) delete process.env[c];
        else process.env[c] = guardado[c];
    }
    global.fetch = fetchOriginal;
});

test("usa las herramientas por OpenCode y no toca Gemini", async () => {
    mockEjecutor.mockResolvedValue({ nivel: 7 });
    global.fetch = jest
        .fn()
        .mockResolvedValueOnce(ok(llamadaNivel))
        .mockResolvedValueOnce(ok({ role: "assistant", content: "Ana va por el nivel 7." }));

    const texto = await generarConGemini([{ text: "¿qué nivel tiene ana?" }], { toolContext: { guildId: "g" }, maxTokens: 200 });

    expect(texto).toBe("Ana va por el nivel 7.");
    expect(generateContentWithTimeout).not.toHaveBeenCalled();
    expect(mockEjecutor).toHaveBeenCalledWith({ usuario: "ana" }, { guildId: "g" });
    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toBe("https://example.test/go/openai/v1/chat/completions");
    const primero = JSON.parse(init.body);
    expect(primero.model).toBe("modelo-chat");
    expect(primero.max_tokens).toBe(1024);
    expect(primero.reasoning_effort).toBe("none");
    expect(primero.tools[0].function.parameters).toEqual({
        type: "object",
        properties: { usuario: { type: "string" } },
        required: ["usuario"],
    });
    const segundo = JSON.parse(global.fetch.mock.calls[1][1].body);
    expect(segundo.messages.at(-1)).toEqual({ role: "tool", tool_call_id: "c1", content: '{"nivel":7}' });
});

test("en la última vuelta obliga a contestar en texto", async () => {
    mockEjecutor.mockResolvedValue({ nivel: 7 });
    global.fetch = jest.fn(async (_url, init) =>
        JSON.parse(init.body).tool_choice === "none" ? ok({ content: "Nivel 7." }) : ok(llamadaNivel),
    );

    await expect(generarConGemini([{ text: "nivel" }], { toolContext: { guildId: "g" } })).resolves.toBe("Nivel 7.");
    expect(global.fetch).toHaveBeenCalledTimes(3); // 2 vueltas con herramientas y la de contestar
    expect(mockEjecutor).toHaveBeenCalledTimes(2);
});

test("OPENCODE_REASONING vacío no manda reasoning_effort y OPENCODE_MAX_RONDAS cambia las vueltas", async () => {
    process.env.OPENCODE_REASONING = "";
    process.env.OPENCODE_MAX_RONDAS = "1";
    mockEjecutor.mockResolvedValue({ nivel: 7 });
    global.fetch = jest.fn(async (_url, init) =>
        JSON.parse(init.body).tool_choice === "none" ? ok({ content: "Nivel 7." }) : ok(llamadaNivel),
    );

    await generarConGemini([{ text: "nivel" }], { toolContext: { guildId: "g" } });
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(global.fetch.mock.calls[0][1].body)).not.toHaveProperty("reasoning_effort");
});

test("si OpenCode falla antes de usar herramientas, responde Gemini", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503, text: async () => "caído" });
    generateContentWithTimeout.mockResolvedValue({ text: "Hola desde Gemini", candidates: [{ finishReason: "STOP" }] });

    await expect(generarConGemini([{ text: "hola" }], {})).resolves.toBe("Hola desde Gemini");
    expect(generateContentWithTimeout).toHaveBeenCalledTimes(1);
    expect(alertas.alertar).toHaveBeenCalledWith(expect.objectContaining({ clave: "gemini-respaldo" }));
});

test("si falla después de ejecutar una herramienta, no la repite con Gemini", async () => {
    mockEjecutor.mockResolvedValue({ nivel: 7 });
    global.fetch = jest.fn().mockResolvedValueOnce(ok(llamadaNivel)).mockRejectedValueOnce(new Error("timeout"));

    await expect(generarConGemini([{ text: "nivel" }], { toolContext: { guildId: "g" } })).rejects.toThrow("timeout");
    expect(generateContentWithTimeout).not.toHaveBeenCalled();
});

test("con OPENCODE_CHAT=0 o sinOpencode va directo a Gemini", async () => {
    global.fetch = jest.fn();
    generateContentWithTimeout.mockResolvedValue({ text: "Gemini", candidates: [{ finishReason: "STOP" }] });

    await generarConGemini([{ text: "hola" }], { sinOpencode: true });
    process.env.OPENCODE_CHAT = "0";
    await generarConGemini([{ text: "hola" }], {});
    expect(global.fetch).not.toHaveBeenCalled();
    expect(generateContentWithTimeout).toHaveBeenCalledTimes(2);
});

test("quita palabras en chino que se cuelan en la respuesta, salvo si el mensaje las traía", async () => {
    global.fetch = jest.fn().mockResolvedValue(ok({ content: "Esta noche intentamos que no te研究报告 escapes." }));
    await expect(generarConGemini([{ text: "¿qué hacemos?" }], {})).resolves.toBe("Esta noche intentamos que no te escapes.");

    global.fetch = jest.fn().mockResolvedValue(ok({ content: "Se escribe 你好." }));
    await expect(generarConGemini([{ text: "¿cómo se escribe hola en chino? 你好" }], {})).resolves.toBe("Se escribe 你好.");
});
