// Cliente mínimo de OpenCode para tareas de fondo (texto sin herramientas). No sustituye a
// Gemini: solo se usa cuando OPENCODE_FONDO=1. La API es OpenAI-compatible; con Go hay que
// mandar x-opencode-session, con Console es opcional.
const { createLogger } = require("../../core/logger");

const log = createLogger("OpenCode");

const BASE_POR_DEFECTO = "https://opencode.ai/inference/go";
const MODELO_POR_DEFECTO = "hy4-flash";
const TIMEOUT_POR_DEFECTO = 15000;

function config() {
    return {
        clave: process.env.OPENCODE_API_KEY || "",
        base: (process.env.OPENCODE_BASE_URL || BASE_POR_DEFECTO).replace(/\/+$/, ""),
        modelo: process.env.OPENCODE_MODEL || MODELO_POR_DEFECTO,
        sesion: process.env.OPENCODE_SESSION || "el-duende-fondo",
        timeoutMs: Number(process.env.OPENCODE_TIMEOUT_MS) || TIMEOUT_POR_DEFECTO,
    };
}

/** Texto de un mensaje de OpenCode. `json` pide response_format json_object. */
async function generarTexto({ prompt, system, maxTokens = 1024, temperature = 0.7, json = false, timeoutMs, model } = {}) {
    const { clave, base, modelo, sesion, timeoutMs: timeoutPorDefecto } = config();
    if (!clave) throw new Error("Falta OPENCODE_API_KEY");
    if (!prompt) throw new Error("Prompt vacío para OpenCode");

    const messages = [];
    if (system) messages.push({ role: "system", content: system });
    messages.push({ role: "user", content: prompt });

    const cuerpo = {
        model: model || modelo,
        messages,
        max_tokens: maxTokens,
        temperature,
    };
    if (json) cuerpo.response_format = { type: "json_object" };

    const t0 = Date.now();
    const res = await fetch(`${base}/openai/v1/chat/completions`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${clave}`,
            "Content-Type": "application/json",
            "User-Agent": "el-duende/1.0",
            "x-opencode-session": sesion,
        },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(timeoutMs || timeoutPorDefecto),
    });
    const textoRespuesta = await res.text();
    if (!res.ok) throw new Error(`OpenCode HTTP ${res.status}: ${textoRespuesta.slice(0, 300)}`);

    let datos;
    try {
        datos = JSON.parse(textoRespuesta);
    } catch {
        throw new Error("OpenCode devolvió una respuesta que no es JSON");
    }
    const contenido = datos?.choices?.[0]?.message?.content;
    const texto = Array.isArray(contenido)
        ? contenido.map((p) => (typeof p === "string" ? p : p?.text || "")).join("")
        : String(contenido || "");
    if (!texto.trim()) throw new Error("OpenCode no devolvió texto");

    const u = datos?.usage || {};
    log.debug(
        `Fondo con ${cuerpo.model} ok en ${Date.now() - t0} ms · tokens ${u.prompt_tokens ?? "?"}/${u.completion_tokens ?? "?"}` +
            (u.cost != null ? ` · coste ${u.cost}` : ""),
    );
    return texto;
}

module.exports = { generarTexto, config };
