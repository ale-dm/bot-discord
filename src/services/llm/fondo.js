// Fachada de las tareas de fondo del Duende (trofeos, espontáneos, recuerdos y /trabajar).
// Gemini sigue siendo el proveedor por defecto; con OPENCODE_FONDO=1 se prueba OpenCode primero
// y, si falla, se cae a Gemini para que la tarea no se pierda. La caída usa generateContent
// directamente (sin herramientas) para no meter el bucle de tools en este módulo.
const opencode = require("./opencode");
const { generateContentWithTimeout } = require("../geminiClient");
const { GEMINI_MODEL, GEMINI_TIMEOUT_MS } = require("../../systems/duende/config");
const { createLogger } = require("../../core/logger");

const log = createLogger("IAFondo");

function activo() {
    return String(process.env.OPENCODE_FONDO || "0") === "1" && Boolean(process.env.OPENCODE_API_KEY);
}

function promptDe(parts) {
    return (parts || [])
        .map((p) => (typeof p === "string" ? p : p?.text))
        .filter(Boolean)
        .join("\n");
}

function textoDe(respuesta) {
    if (typeof respuesta?.text === "string") return respuesta.text;
    return (respuesta?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
}

function configGemini(options) {
    return {
        maxOutputTokens: options.maxTokens ?? 1024,
        temperature: options.temperature ?? 0.7,
        ...(options.thinkingBudget != null ? { thinkingConfig: { thinkingBudget: options.thinkingBudget } } : {}),
    };
}

/** Texto de fondo: OpenCode si está activo; si falla, Gemini (una sola vuelta, sin tools). */
async function generarTextoFondo(parts, options = {}) {
    const prompt = promptDe(parts);
    if (activo()) {
        try {
            return await opencode.generarTexto({
                prompt,
                maxTokens: options.maxTokens,
                temperature: options.temperature,
                timeoutMs: options.timeoutMs,
            });
        } catch (e) {
            log.warn(`OpenCode no pudo con la tarea de fondo; uso Gemini: ${e.message}`);
        }
    }
    const respuesta = await generateContentWithTimeout(
        {
            model: options.model || GEMINI_MODEL,
            contents: [{ role: "user", parts: (parts || []).map((p) => (typeof p === "string" ? { text: p } : p)) }],
            config: configGemini(options),
        },
        options.timeoutMs || GEMINI_TIMEOUT_MS,
        "Fondo",
    );
    return textoDe(respuesta);
}

/** Respuesta JSON de fondo (nombres de trofeos): OpenCode si está activo; si falla, Gemini. */
async function generarJsonFondo(prompt, options = {}) {
    if (activo()) {
        try {
            return await opencode.generarTexto({
                prompt,
                json: true,
                maxTokens: options.maxTokens,
                temperature: options.temperature,
                timeoutMs: options.timeoutMs,
            });
        } catch (e) {
            log.warn(`OpenCode no pudo con el JSON de fondo; uso Gemini: ${e.message}`);
        }
    }
    const respuesta = await generateContentWithTimeout(
        {
            model: options.model || GEMINI_MODEL,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            config: {
                responseMimeType: "application/json",
                temperature: options.temperature ?? 0.7,
                maxOutputTokens: options.maxTokens ?? 1024,
            },
        },
        options.timeoutMs || 45000,
        "Fondo",
    );
    return textoDe(respuesta);
}

module.exports = { activo, generarTextoFondo, generarJsonFondo };
