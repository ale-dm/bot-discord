// Cliente compartido de Gemini (SDK @google/genai, sustituto del deprecado
// @google/generative-ai). Una sola instancia para todo el bot en vez de crear
// un cliente nuevo en cada mensaje.
const { GoogleGenAI } = require("@google/genai");
const { createLogger } = require("../core/logger");

const log = createLogger("Gemini");

let client = null;
let clientKey = null;

function getGenAI() {
    const apiKey = process.env.GOOGLE_API_KEY || "";
    if (!apiKey) throw new Error("Falta GOOGLE_API_KEY en variables de entorno");
    if (!client || clientKey !== apiKey) {
        client = new GoogleGenAI({ apiKey });
        clientKey = apiKey;
    }
    return client;
}

// Consumo acumulado desde el arranque (lo muestra /paneladmin → 🩺 Sistema).
const usage = { llamadas: 0, errores: 0, cuotaAgotada: 0, tokensEntrada: 0, tokensSalida: 0 };

// Tope de llamadas de texto al día, de todo el bot (chat, tareas de fondo, comprobación al arrancar...). Se guarda en la base
// de datos: sobrevive a los reinicios, así que encender el bot no puede gastar el saldo de golpe. 0 = sin tope.
const CLAVE_TOPE = "gemini:llamadas";
const topeDiario = () => Number(process.env.GEMINI_MAX_LLAMADAS_DIA ?? 300);

function reservarLlamada(label, model) {
    const cuotas = require("../systems/duende/cuotas");
    if (cuotas.consumir([[CLAVE_TOPE, topeDiario()]]).ok) return;
    log.warn(`${label}: ${model} no se llama, tope diario de Gemini alcanzado (GEMINI_MAX_LLAMADAS_DIA=${topeDiario()})`);
    require("../systems/alertas")
        .alertar({
            clave: "gemini-tope",
            titulo: "🤖 Tope diario de Gemini alcanzado",
            detalle:
                `Hoy ya se han hecho ${topeDiario()} llamadas de texto a Gemini (GEMINI_MAX_LLAMADAS_DIA). Hasta mañana no se le ` +
                "llama más: lo que no pueda hacer OpenCode se queda sin responder.",
            cooldownMs: 12 * 60 * 60 * 1000,
        })
        .catch((e) => log.warn(`No se pudo avisar del tope de Gemini: ${e.message}`));
    throw new Error(`Tope diario de llamadas a Gemini alcanzado (${topeDiario()})`);
}

function isQuotaError(err) {
    const text = String(err?.message || "");
    return err?.status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(text);
}

/**
 * generateContent con timeout que CANCELA la petición HTTP (AbortSignal), no solo
 * deja de esperarla como hacía el Promise.race anterior.
 * @param {object} params - { model, contents, config }
 * @param {number} timeoutMs - 0 o negativo = sin timeout
 * @param {string} [label] - quién llama (Duende, IA...), para el mensaje de error y el log
 */
async function generateContentWithTimeout(params, timeoutMs, label = "Gemini") {
    const config = { ...(params.config || {}) };
    if (timeoutMs > 0) config.abortSignal = AbortSignal.timeout(timeoutMs);
    reservarLlamada(label, params.model);
    const t0 = Date.now();
    usage.llamadas++;
    try {
        const response = await getGenAI().models.generateContent({ ...params, config });
        const u = response?.usageMetadata || {};
        usage.tokensEntrada += Number(u.promptTokenCount) || 0;
        usage.tokensSalida += Number(u.candidatesTokenCount) || 0;
        log.debug(
            `${label}: ${params.model} ok en ${Date.now() - t0} ms · tokens entrada=${u.promptTokenCount ?? "?"} salida=${u.candidatesTokenCount ?? "?"} · fin=${response?.candidates?.[0]?.finishReason ?? "?"}`,
        );
        return response;
    } catch (err) {
        usage.errores++;
        // Una llamada que falla no se cobra: no cuenta para el tope (un timeout sí, por si Google llegó a procesarla).
        if (topeDiario() > 0 && !config.abortSignal?.aborted) require("../systems/duende/cuotas").devolver(CLAVE_TOPE);
        const ms = Date.now() - t0;
        if (config.abortSignal?.aborted) {
            log.warn(`${label}: ${params.model} cancelado por timeout (${timeoutMs} ms)`);
            throw new Error(`${label} timeout tras ${timeoutMs}ms`);
        }
        if (isQuotaError(err)) {
            usage.cuotaAgotada++;
            const motivo = String(err.message).split("\n")[0];
            log.warn(`${label}: ${params.model} sin cuota o con rate limit (${ms} ms): ${motivo}`);
            require("../systems/alertas")
                .alertar({
                    clave: "gemini-cuota",
                    titulo: "🤖 Gemini sin cuota",
                    detalle:
                        `${label} con **${params.model}**: ${motivo.slice(0, 500)}\n\n` +
                        "El Duende, /ia y /imagen fallan hasta que se renueve la cuota (o baja el uso).",
                })
                .catch((e) => log.warn(`No se pudo avisar de la cuota de Gemini: ${e.message}`));
        } else {
            log.warn(`${label}: ${params.model} falló en ${ms} ms (status ${err?.status ?? "?"}): ${String(err.message).split("\n")[0]}`);
        }
        throw err;
    }
}

function getUsage() {
    return { ...usage };
}

module.exports = { getGenAI, generateContentWithTimeout, getUsage };
