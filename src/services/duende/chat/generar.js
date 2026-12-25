// Generar la respuesta del Duende: el límite diario de respuestas, el recorte del texto y la llamada a la IA (OpenCode
// con OPENCODE_CHAT=1, si no Gemini).

const ventajas = require("../../../systems/ventajas");
const {
    DUENDE_MAX_TOKENS,
    DUENDE_MAX_TOKENS_FALLBACK,
    DUENDE_DAILY_LIMIT,
    DUENDE_DAILY_LIMIT_USER,
} = require("../../../systems/duende/config");
const cuotas = require("../../../systems/duende/cuotas");
const { generarConGemini, isGeminiProhibitedContentError } = require("../gemini");
const { createLogger } = require("../../../core/logger");

const log = createLogger("Duende");

/**
 * Gasta una respuesta del tope global y, si `personal` (por defecto), otra del de la persona (#371); los contadores están
 * en la base de datos y sobreviven a un reinicio. Si alguno está lleno no gasta nada. Lo que el Duende contesta sin que le
 * hablen (#661) solo gasta el global. @returns {{ ok: true } | { ok: false, motivo: "global" | "usuario" }}
 */
/** El tope diario de esa persona en ese servidor, con la ventaja de su nivel (#790). 0 = sin tope. */
function topeDeUsuario(guildId, userId) {
    if (!DUENDE_DAILY_LIMIT_USER || !guildId) return DUENDE_DAILY_LIMIT_USER;
    return ventajas.valor(guildId, userId, "duende_respuestas", DUENDE_DAILY_LIMIT_USER);
}

function checkAndIncrementDailyLimit(userId = "anon", limite = DUENDE_DAILY_LIMIT_USER, { personal = true } = {}) {
    const topes = [["chat:global", DUENDE_DAILY_LIMIT]];
    if (personal) topes.push([`chat:${userId}`, limite]);
    const r = cuotas.consumir(topes);
    return r.ok ? { ok: true } : { ok: false, motivo: r.indice === 0 ? "global" : "usuario" };
}

function truncateText(value, maxLength) {
    const text = typeof value === "string" ? value : String(value || "");
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength);
}

function limitToSentences(value, maxSentences = 2) {
    const raw = String(value || "").trim();
    if (!raw) return raw;
    // Una frase acaba en . ! ? seguido de espacio (o en un salto de línea): así "104.268 XP" o "3.5" no se parten.
    const compact = raw
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
    if (!compact.length) return truncateText(raw, 220);
    return compact.slice(0, Math.max(1, maxSentences)).join(" ").trim();
}

// Pide la respuesta a Gemini. Si el contenido se bloquea (PROHIBITED_CONTENT) reintenta con un prompt seguro; si
// falla de otra forma, devuelve un texto de disculpa. Nunca lanza.
// Lo que se devuelve cuando no hay respuesta de verdad: no se publica a quien no hablaba (#659) ni gasta cupo (#660).
const SIN_RESPUESTA = "Ahora mismo no puedo responder. Inténtalo de nuevo en unos segundos.";
const BLOQUEADA = "No puedo responder a ese contenido. Reformúlalo en términos más neutrales.";
const esFallo = (texto) => texto === SIN_RESPUESTA || texto === BLOQUEADA || texto === "No estoy disponible.";

/** Devuelve la unidad de cupo de una respuesta que no llegó (#660); si no se gastó la personal (#661), solo la global. */
function devolverCupo(userId, { personal = true } = {}) {
    cuotas.devolver("chat:global");
    if (personal) cuotas.devolver(`chat:${userId}`);
}

async function pedirRespuestaGemini({ parts, activeModel, temperature, imageAttachments, toolContext, userName, userInput }) {
    let text = "No estoy disponible.";
    try {
        text = await generarConGemini(parts, {
            maxTokens: DUENDE_MAX_TOKENS,
            model: activeModel,
            temperature,
            images: imageAttachments,
            toolContext,
        });
        log.info("Respuesta del Duende: " + text);
    } catch (err) {
        const errMsg = err && err.message ? err.message : String(err);
        if (isGeminiProhibitedContentError(errMsg)) {
            log.warn("Gemini bloqueó la respuesta por PROHIBITED_CONTENT. Reintentando con prompt seguro.");

            const safeParts = [
                { text: "Eres un asistente de Discord. Responde de forma breve, útil y respetuosa en español." },
                { text: `Usuario actual: ${userName}` },
                { text: `Mensaje del usuario: ${truncateText(userInput, 300)}` },
                {
                    text: 'Evita lenguaje ofensivo, amenazas, acoso o sexual explícito. Si tienes herramientas disponibles que te den datos reales o ejecuten la acción pedida, úsalas con normalidad — pedir contenido multimedia, consultar datos de otro usuario del mismo grupo, etc. no es "problemático", es el uso normal de este bot entre amigos. Solo niégate ante algo realmente dañino (amenazas reales, acoso serio, contenido sexual con menores...), nunca por simple prudencia ante una petición normal.',
                },
                { text: "Responde con una sola frase corta." },
            ];

            try {
                // Con toolContext también en este camino: si lo que se bloqueó fue solo el
                // TONO (personalidad muy agresiva chocando con el filtro de PROHIBITED_CONTENT
                // de Gemini, no configurable vía safetySettings), la acción real pedida por el
                // usuario sigue pudiendo completarse con un tono neutro — antes este fallback
                // no tenía herramientas y la funcionalidad entera se perdía, no solo el tono.
                text = await generarConGemini(safeParts, {
                    maxTokens: DUENDE_MAX_TOKENS_FALLBACK,
                    model: activeModel,
                    temperature,
                    toolContext,
                });
                log.warn("Reintento Gemini con prompt seguro completado (con herramientas). Texto: " + text);
            } catch (safeErr) {
                const safeErrMsg = safeErr && safeErr.message ? safeErr.message : String(safeErr);
                log.error("Error en reintento seguro de Gemini: " + safeErrMsg);
                text = BLOQUEADA;
            }
        } else {
            log.error(`Error al generar la respuesta del Duende: ${errMsg}`);
            if (!text || text === "No estoy disponible.") {
                text = SIN_RESPUESTA;
            }
        }
    }
    return text;
}

module.exports = {
    esFallo,
    devolverCupo,
    topeDeUsuario,
    checkAndIncrementDailyLimit,
    truncateText,
    limitToSentences,
    pedirRespuestaGemini,
};
