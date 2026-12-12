// OpenCode como complemento de Gemini para las tareas de fondo: cliente OpenAI-compatible,
// activación por OPENCODE_FONDO y caída a Gemini si OpenCode falla.
jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(),
}));
const geminiClient = require("../src/services/geminiClient");
const opencode = require("../src/services/llm/opencode");
const fondo = require("../src/services/llm/fondo");

const fetchOriginal = global.fetch;
const CLAVES = ["OPENCODE_FONDO", "OPENCODE_API_KEY", "OPENCODE_BASE_URL", "OPENCODE_MODEL", "OPENCODE_SESSION", "OPENCODE_TIMEOUT_MS"];
const guardado = {};

function respuesta(texto, extra = {}) {
    return {
        ok: true,
        status: 200,
        text: async () =>
            JSON.stringify({
                choices: [{ message: { content: texto } }],
                usage: { prompt_tokens: 10, completion_tokens: 5 },
                ...extra,
            }),
    };
}

beforeEach(() => {
    for (const clave of CLAVES) guardado[clave] = process.env[clave];
    process.env.OPENCODE_FONDO = "1";
    process.env.OPENCODE_API_KEY = "clave-de-prueba";
    process.env.OPENCODE_BASE_URL = "https://example.test/go";
    process.env.OPENCODE_MODEL = "modelo-de-prueba";
    process.env.OPENCODE_SESSION = "sesion-de-prueba";
    jest.clearAllMocks();
    geminiClient.generateContentWithTimeout.mockReset();
});

afterEach(() => {
    for (const clave of CLAVES) {
        if (guardado[clave] === undefined) delete process.env[clave];
        else process.env[clave] = guardado[clave];
    }
    global.fetch = fetchOriginal;
});

test("el cliente manda la petición OpenAI-compatible con Bearer y sesión", async () => {
    global.fetch = jest.fn(async () => respuesta("hola"));

    const texto = await opencode.generarTexto({ prompt: "saluda", maxTokens: 100, temperature: 0.2 });

    expect(texto).toBe("hola");
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, opciones] = global.fetch.mock.calls[0];
    expect(url).toBe("https://example.test/go/openai/v1/chat/completions");
    expect(opciones.headers.Authorization).toBe("Bearer clave-de-prueba");
    expect(opciones.headers["x-opencode-session"]).toBe("sesion-de-prueba");
    const cuerpo = JSON.parse(opciones.body);
    expect(cuerpo).toMatchObject({
        model: "modelo-de-prueba",
        messages: [{ role: "user", content: "saluda" }],
        max_tokens: 100,
        temperature: 0.2,
    });
});

test("el modo JSON pide response_format json_object", async () => {
    global.fetch = jest.fn(async () => respuesta('{"id":"uno"}'));

    const texto = await opencode.generarTexto({ prompt: "devuelve JSON", json: true });

    expect(texto).toBe('{"id":"uno"}');
    expect(JSON.parse(global.fetch.mock.calls[0][1].body).response_format).toEqual({ type: "json_object" });
});

test("un error HTTP de OpenCode se propaga con el estado", async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 429, text: async () => "sin cuota" }));

    await expect(opencode.generarTexto({ prompt: "hola" })).rejects.toThrow("OpenCode HTTP 429");
});

test("con OPENCODE_FONDO=1, las tareas de fondo usan OpenCode", async () => {
    global.fetch = jest.fn(async () => respuesta("desde OpenCode"));

    const texto = await fondo.generarTextoFondo([{ text: "hola" }], { maxTokens: 100 });

    expect(texto).toBe("desde OpenCode");
    expect(geminiClient.generateContentWithTimeout).not.toHaveBeenCalled();
});

test("si OpenCode falla, la tarea de fondo cae a Gemini", async () => {
    global.fetch = jest.fn(async () => {
        throw new Error("red caída");
    });
    geminiClient.generateContentWithTimeout.mockResolvedValue({ text: "desde Gemini" });

    const texto = await fondo.generarTextoFondo([{ text: "hola" }], { maxTokens: 100 });

    expect(texto).toBe("desde Gemini");
    expect(geminiClient.generateContentWithTimeout.mock.calls[0][0].config.maxOutputTokens).toBe(100);
});

test("con OPENCODE_FONDO=0 no se llama a OpenCode", async () => {
    process.env.OPENCODE_FONDO = "0";
    global.fetch = jest.fn();
    geminiClient.generateContentWithTimeout.mockResolvedValue({ text: "desde Gemini" });

    const texto = await fondo.generarTextoFondo([{ text: "hola" }]);

    expect(texto).toBe("desde Gemini");
    expect(global.fetch).not.toHaveBeenCalled();
});

test("el JSON de fondo usa OpenCode y, si falla, Gemini con responseMimeType JSON", async () => {
    global.fetch = jest.fn(async () => respuesta('{"a":1}'));
    expect(await fondo.generarJsonFondo("devuelve JSON")).toBe('{"a":1}');
    expect(geminiClient.generateContentWithTimeout).not.toHaveBeenCalled();

    global.fetch = jest.fn(async () => {
        throw new Error("sin red");
    });
    geminiClient.generateContentWithTimeout.mockResolvedValue({ text: '{"b":2}' });
    expect(await fondo.generarJsonFondo("devuelve JSON", { temperature: 0.9, maxTokens: 200 })).toBe('{"b":2}');
    expect(geminiClient.generateContentWithTimeout.mock.calls[0][0].config).toMatchObject({
        responseMimeType: "application/json",
        temperature: 0.9,
        maxOutputTokens: 200,
    });
});
