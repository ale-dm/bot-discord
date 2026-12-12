// OpenCode como complemento de Gemini para las tareas de fondo: cliente OpenAI-compatible,
// activación por OPENCODE_FONDO y caída a Gemini si OpenCode falla.
jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(),
}));
jest.mock("../src/services/duende/gemini", () => ({
    generarConGemini: jest.fn(),
}));
const geminiClient = require("../src/services/geminiClient");
const { generarConGemini } = require("../src/services/duende/gemini");
const opencode = require("../src/services/llm/opencode");
const fondo = require("../src/services/llm/fondo");
const { generarTextoFondo } = require("../src/services/llm/fondoTexto");
const { configPensamiento, INSTRUCCION_BREVE } = require("../src/services/duende/geminiAjustes");

const fetchOriginal = global.fetch;
const CLAVES = [
    "GOOGLE_API_KEY",
    "OPENCODE_FONDO",
    "OPENCODE_API_KEY",
    "OPENCODE_BASE_URL",
    "OPENCODE_MODEL",
    "OPENCODE_SESSION",
    "OPENCODE_TIMEOUT_MS",
];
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
    generarConGemini.mockReset();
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

test("OPENCODE_TIMEOUT_MS fija el timeout por defecto del cliente", async () => {
    process.env.OPENCODE_TIMEOUT_MS = "1234";
    const timeout = jest.spyOn(AbortSignal, "timeout");
    global.fetch = jest.fn(async () => respuesta("hola"));

    await opencode.generarTexto({ prompt: "hola" });
    await opencode.generarTexto({ prompt: "hola", timeoutMs: 999 });

    expect(timeout.mock.calls.map((c) => c[0])).toEqual([1234, 999]);
    timeout.mockRestore();
});

test("con OPENCODE_FONDO=1, el texto de fondo usa OpenCode con la instrucción breve y margen de tokens", async () => {
    global.fetch = jest.fn(async () => respuesta("desde OpenCode"));

    const texto = await generarTextoFondo([{ text: "hola" }], { maxTokens: 200, thinkingBudget: 0 });

    expect(texto).toBe("desde OpenCode");
    const cuerpo = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(cuerpo.messages[0]).toEqual({ role: "system", content: INSTRUCCION_BREVE });
    expect(cuerpo.max_tokens).toBe(1024);
    expect(generarConGemini).not.toHaveBeenCalled();
});

test.each([
    ["falla", async () => ({ ok: false, status: 500, text: async () => "caído" })],
    ["devuelve texto vacío", async () => respuesta("   ")],
])("si OpenCode %s, el texto de fondo pasa a generarConGemini con las mismas opciones", async (_, fetchSimulado) => {
    global.fetch = jest.fn(fetchSimulado);
    generarConGemini.mockResolvedValue("desde Gemini");
    const parts = [{ text: "hola" }];

    expect(await generarTextoFondo(parts, { maxTokens: 100, thinkingBudget: 0 })).toBe("desde Gemini");
    expect(generarConGemini).toHaveBeenCalledWith(parts, { maxTokens: 100, thinkingBudget: 0, sinOpencode: true });
});

test("con OPENCODE_FONDO=0 no se llama a OpenCode y el texto va por generarConGemini como antes", async () => {
    process.env.OPENCODE_FONDO = "0";
    global.fetch = jest.fn();
    generarConGemini.mockResolvedValue("desde Gemini");

    expect(await generarTextoFondo([{ text: "hola" }])).toBe("desde Gemini");
    expect(global.fetch).not.toHaveBeenCalled();
});

test("el JSON de fondo usa OpenCode y, si falla, Gemini con responseMimeType JSON y sin pensar", async () => {
    global.fetch = jest.fn(async () => respuesta('{"a":1}'));
    expect(await fondo.generarJsonFondo("devuelve JSON")).toBe('{"a":1}');
    expect(geminiClient.generateContentWithTimeout).not.toHaveBeenCalled();

    global.fetch = jest.fn(async () => {
        throw new Error("sin red");
    });
    geminiClient.generateContentWithTimeout.mockResolvedValue({ text: '{"b":2}' });
    expect(await fondo.generarJsonFondo("devuelve JSON", { model: "gemini-2.5-flash-lite", temperature: 0.9, maxTokens: 200 })).toBe(
        '{"b":2}',
    );
    expect(geminiClient.generateContentWithTimeout.mock.calls[0][0].config).toMatchObject({
        responseMimeType: "application/json",
        temperature: 0.9,
        maxOutputTokens: 200,
        thinkingConfig: { thinkingBudget: 0 },
    });

    geminiClient.generateContentWithTimeout.mockResolvedValue({ text: "" });
    await expect(fondo.generarJsonFondo("devuelve JSON")).rejects.toThrow("Respuesta vacía de Gemini");
});

test("disponible: con clave de Gemini o con OpenCode activo", () => {
    delete process.env.GOOGLE_API_KEY;
    expect(fondo.disponible()).toBe(true);
    process.env.OPENCODE_FONDO = "0";
    expect(fondo.disponible()).toBe(false);
    process.env.GOOGLE_API_KEY = "x";
    expect(fondo.disponible()).toBe(true);
});

test("configPensamiento: thinkingBudget en los 2.x y el nivel más bajo admitido en los 3.x", () => {
    expect(configPensamiento("gemini-2.5-flash-lite", 0)).toEqual({ thinkingConfig: { thinkingBudget: 0 } });
    expect(configPensamiento("gemini-3.1-flash-lite", 0)).toEqual({ thinkingConfig: { thinkingLevel: "MINIMAL" } });
    expect(configPensamiento("gemini-3.6-flash", 0)).toEqual({ thinkingConfig: { thinkingLevel: "MINIMAL" } });
    expect(configPensamiento("gemini-3.8-flash", 0)).toEqual({ thinkingConfig: { thinkingLevel: "LOW" } });
    expect(configPensamiento("gemini-4-hydrogen", 0)).toEqual({ thinkingConfig: { thinkingLevel: "LOW" } });
    expect(configPensamiento("gemini-3.1-flash-lite", 512)).toEqual({});
    expect(configPensamiento("gemini-3.1-flash-lite", undefined)).toEqual({});
});
