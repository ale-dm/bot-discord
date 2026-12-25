// Ajustes del Duende que vienen de .env (los de cada servidor están en guildSettings: duende.*).
const GEMINI_API_KEY = process.env.GOOGLE_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 20000);
const DUENDE_MAX_TOKENS = Number(process.env.DUENDE_MAX_TOKENS || 1024);
const DUENDE_MAX_TOKENS_FALLBACK = Number(process.env.DUENDE_MAX_TOKENS_FALLBACK || 512);
const DUENDE_HISTORY_LIMIT = Number(process.env.DUENDE_HISTORY_LIMIT || 20);
const DUENDE_DAILY_LIMIT = Number(process.env.DUENDE_DAILY_LIMIT || 50);
// El tope de respuestas por persona y día (#371); 0 lo desactiva.
const DUENDE_DAILY_LIMIT_USER = Number(process.env.DUENDE_DAILY_LIMIT_USER ?? 15);
const DUENDE_PROMPT_MSG_MAX_CHARS = Number(process.env.DUENDE_PROMPT_MSG_MAX_CHARS || 280);
const DUENDE_LOG_FULL_PROMPT = String(process.env.DUENDE_LOG_FULL_PROMPT || "0") === "1";
// Probabilidad de contestar en texto sin que le hablen (#670): global y la de conversación activa por persona.
const DUENDE_TEXT_REPLY_PROB = Math.max(0, Math.min(1, Number(process.env.DUENDE_TEXT_REPLY_PROB || 0.1)));
const DUENDE_ACTIVE_TEXT_REPLY_PROB = Math.max(0, Math.min(1, Number(process.env.DUENDE_ACTIVE_TEXT_REPLY_PROB ?? 0.3)));
const DUENDE_ACTIVE_WINDOW_MS = Number(process.env.DUENDE_ACTIVE_WINDOW_MS || 3 * 60 * 1000);

module.exports = {
    GEMINI_API_KEY,
    GEMINI_MODEL,
    GEMINI_TIMEOUT_MS,
    DUENDE_MAX_TOKENS,
    DUENDE_MAX_TOKENS_FALLBACK,
    DUENDE_HISTORY_LIMIT,
    DUENDE_DAILY_LIMIT,
    DUENDE_DAILY_LIMIT_USER,
    DUENDE_PROMPT_MSG_MAX_CHARS,
    DUENDE_LOG_FULL_PROMPT,
    DUENDE_TEXT_REPLY_PROB,
    DUENDE_ACTIVE_TEXT_REPLY_PROB,
    DUENDE_ACTIVE_WINDOW_MS,
};
