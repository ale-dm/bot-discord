// Tareas de fondo del Duende con OpenCode (trofeos, espontáneos, recuerdos y /trabajar). Gemini sigue siendo el
// proveedor por defecto; con OPENCODE_FONDO=1 se prueba OpenCode primero y, si falla, se cae a Gemini para que la tarea
// no se pierda. El texto libre está en ./fondoTexto (necesita el chat del Duende); aquí, lo que usan los trofeos, que no
// puede cargar services/duende/gemini sin hacer un ciclo.
const opencode = require("./opencode");
const { generateContentWithTimeout } = require("../geminiClient");
const { SAFETY_SETTINGS, configPensamiento } = require("../duende/geminiAjustes");
const { GEMINI_MODEL } = require("../../systems/duende/config");
const { createLogger } = require("../../core/logger");

const log = createLogger("IAFondo");

// Los modelos de OpenCode que razonan gastan tokens antes de escribir; con un tope tan bajo como el de los recuerdos
// (200) la respuesta podría salir vacía. La brevedad ya la pide la instrucción de sistema.
const MIN_TOKENS_OPENCODE = 1024;

function activo() {
    return String(process.env.OPENCODE_FONDO || "0") === "1" && Boolean(process.env.OPENCODE_API_KEY);
}

/** ¿Hay alguna IA con la que hacer tareas de fondo? (Gemini con clave u OpenCode activo). */
function disponible() {
    return Boolean(process.env.GOOGLE_API_KEY) || activo();
}

/**
 * Avisa a los admins (categoría 🤖 Gemini) de que algo que debía ir por OpenCode ha caído a Gemini y gasta su saldo. Como
 * mucho una alerta cada 3 h: si OpenCode está caído, no hace falta un DM por mensaje.
 */
function avisarRespaldoGemini(tarea, motivo) {
    require("../../systems/alertas")
        .alertar({
            clave: "gemini-respaldo",
            titulo: "🤖 Se está usando Gemini en vez de OpenCode",
            detalle:
                `${tarea}: OpenCode falló (${String(motivo || "?").slice(0, 300)}) y ha respondido Gemini, que gasta saldo.\n\n` +
                "Mientras OpenCode no vuelva, el chat y las tareas de fondo tiran de Gemini (con el tope de GEMINI_MAX_LLAMADAS_DIA).",
            cooldownMs: 3 * 60 * 60 * 1000,
        })
        .catch((e) => log.warn(`No se pudo avisar del respaldo de Gemini: ${e.message}`));
}

/** OpenCode para una tarea de fondo, o null si está apagado o ha fallado (y entonces toca Gemini). */
async function probarOpencode(peticion, options = {}) {
    if (!activo()) return null;
    try {
        return await opencode.generarTexto({
            ...peticion,
            maxTokens: Math.max(Number(options.maxTokens) || 0, MIN_TOKENS_OPENCODE),
            temperature: options.temperature,
            timeoutMs: options.timeoutMs,
        });
    } catch (e) {
        log.warn(`OpenCode no pudo con la tarea de fondo; uso Gemini: ${e.message}`);
        avisarRespaldoGemini("Una tarea de fondo", e.message);
        return null;
    }
}

function textoDe(respuesta) {
    if (typeof respuesta?.text === "string") return respuesta.text;
    return (respuesta?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
}

/** Respuesta JSON de fondo (nombres de trofeos): OpenCode si está activo; si falla, Gemini con responseMimeType JSON. */
async function generarJsonFondo(prompt, options = {}) {
    const deOpencode = await probarOpencode({ prompt, json: true }, options);
    if (deOpencode) return deOpencode;
    const modelo = options.model || GEMINI_MODEL;
    const respuesta = await generateContentWithTimeout(
        {
            model: modelo,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            config: {
                responseMimeType: "application/json",
                temperature: options.temperature ?? 0.7,
                maxOutputTokens: options.maxTokens ?? 1024,
                ...configPensamiento(modelo, 0),
                safetySettings: SAFETY_SETTINGS,
            },
        },
        options.timeoutMs || 45000,
        "Fondo",
    );
    const texto = textoDe(respuesta);
    if (!texto.trim()) throw new Error("Respuesta vacía de Gemini");
    return texto;
}

module.exports = { activo, disponible, probarOpencode, generarJsonFondo, avisarRespaldoGemini };
