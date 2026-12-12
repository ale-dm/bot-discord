// Cliente de OpenCode (API OpenAI-compatible): texto de fondo (OPENCODE_FONDO=1), el chat del Duende con herramientas
// (OPENCODE_CHAT=1) y embeddings (OPENCODE_EMBEDDINGS=1). Con Go hay que mandar x-opencode-session y un User-Agent
// propio (Cloudflare corta el de por defecto con un 403); con Console la sesión es opcional.
const { createLogger } = require("../../core/logger");

const log = createLogger("OpenCode");

const BASE_POR_DEFECTO = "https://opencode.ai/inference/go";
const MODELO_POR_DEFECTO = "hy4-flash";
const TIMEOUT_POR_DEFECTO = 15000;
const MODELO_EMBEDDINGS_POR_DEFECTO = "text-embedding-3-small";
// Para frases cortas y elegir herramientas no hace falta que el modelo razone: hy4-flash con "none" gasta ~6 veces
// menos tokens de salida y llama igual de bien a las herramientas. Vacío = no se manda (lo que decida el modelo).
const RAZONAMIENTO_POR_DEFECTO = "none";
// Vueltas con herramientas antes de obligar a contestar: 2 dan para buscar y luego pedir (Seerr).
const MAX_RONDAS_POR_DEFECTO = 2;

function config() {
    return {
        clave: process.env.OPENCODE_API_KEY || "",
        base: (process.env.OPENCODE_BASE_URL || BASE_POR_DEFECTO).replace(/\/+$/, ""),
        modelo: process.env.OPENCODE_MODEL || MODELO_POR_DEFECTO,
        sesion: process.env.OPENCODE_SESSION || "el-duende-fondo",
        timeoutMs: Number(process.env.OPENCODE_TIMEOUT_MS) || TIMEOUT_POR_DEFECTO,
        modeloChat: process.env.OPENCODE_CHAT_MODEL || process.env.OPENCODE_MODEL || MODELO_POR_DEFECTO,
        modeloEmbeddings: process.env.OPENCODE_EMBEDDING_MODEL || MODELO_EMBEDDINGS_POR_DEFECTO,
        razonamiento: (process.env.OPENCODE_REASONING ?? RAZONAMIENTO_POR_DEFECTO).trim(),
        maxRondas: Number.isFinite(Number.parseInt(process.env.OPENCODE_MAX_RONDAS, 10))
            ? Math.max(0, Number.parseInt(process.env.OPENCODE_MAX_RONDAS, 10))
            : MAX_RONDAS_POR_DEFECTO,
    };
}

const conClave = () => Boolean(process.env.OPENCODE_API_KEY);
/** ¿El chat del Duende (y lo que pasa por generarConGemini) va primero por OpenCode? */
const chatActivo = () => String(process.env.OPENCODE_CHAT || "0") === "1" && conClave();
/** ¿Los embeddings de las notas van por OpenCode? */
const embeddingsActivos = () => String(process.env.OPENCODE_EMBEDDINGS || "0") === "1" && conClave();

/** POST a la API de OpenCode; devuelve el JSON o lanza con el código y el principio del cuerpo. */
async function llamar(ruta, cuerpo, timeoutMs) {
    const { clave, base, sesion, timeoutMs: timeoutPorDefecto } = config();
    if (!clave) throw new Error("Falta OPENCODE_API_KEY");
    const res = await fetch(`${base}/openai/v1${ruta}`, {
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
    try {
        return JSON.parse(textoRespuesta);
    } catch {
        throw new Error("OpenCode devolvió una respuesta que no es JSON");
    }
}

function razonamiento() {
    const { razonamiento: esfuerzo } = config();
    return esfuerzo ? { reasoning_effort: esfuerzo } : {};
}

function textoDeMensaje(mensaje) {
    const contenido = mensaje?.content;
    return Array.isArray(contenido) ? contenido.map((p) => (typeof p === "string" ? p : p?.text || "")).join("") : String(contenido || "");
}

function resumenUso(datos) {
    const u = datos?.usage || {};
    return `tokens ${u.prompt_tokens ?? "?"}/${u.completion_tokens ?? "?"}` + (u.cost != null ? ` · coste ${u.cost}` : "");
}

const ESCRITURA_ASIATICA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu;

// Los modelos chinos sin razonamiento (hy4-flash) a veces cuelan palabras en chino en mitad de una frase en español.
function sinEscrituraAsiatica(texto, prompt) {
    if (new RegExp(ESCRITURA_ASIATICA.source, "u").test(prompt)) return texto;
    return texto.replace(ESCRITURA_ASIATICA, "").replace(/ {2,}/g, " ");
}

/** Texto de un mensaje de OpenCode. `json` pide response_format json_object. */
async function generarTexto({ prompt, system, maxTokens = 1024, temperature = 0.7, json = false, timeoutMs, model } = {}) {
    if (!prompt) throw new Error("Prompt vacío para OpenCode");
    const messages = [];
    if (system) messages.push({ role: "system", content: system });
    messages.push({ role: "user", content: prompt });

    const cuerpo = { model: model || config().modelo, messages, max_tokens: maxTokens, temperature, ...razonamiento() };
    if (json) cuerpo.response_format = { type: "json_object" };

    const t0 = Date.now();
    const datos = await llamar("/chat/completions", cuerpo, timeoutMs);
    const texto = textoDeMensaje(datos?.choices?.[0]?.message);
    if (!texto.trim()) throw new Error("OpenCode no devolvió texto");
    log.debug(`Fondo con ${cuerpo.model} ok en ${Date.now() - t0} ms · ${resumenUso(datos)}`);
    return sinEscrituraAsiatica(texto, prompt);
}

/** Esquema de herramienta de Gemini (type: "OBJECT", "STRING"...) a JSON Schema (type: "object", "string"...). */
function esquemaJson(esquema) {
    if (Array.isArray(esquema)) return esquema.map(esquemaJson);
    if (!esquema || typeof esquema !== "object") return esquema;
    const salida = {};
    for (const [clave, valor] of Object.entries(esquema)) {
        if (clave === "type" && typeof valor === "string") salida.type = valor.toLowerCase();
        else if (clave === "properties" && valor && typeof valor === "object")
            salida.properties = Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, esquemaJson(v)]));
        else salida[clave] = typeof valor === "object" ? esquemaJson(valor) : valor;
    }
    return salida;
}

/** Declaraciones de herramientas de Gemini al formato `tools` de OpenAI. */
function herramientasOpenAI(declaraciones) {
    return (declaraciones || []).map((d) => ({
        type: "function",
        function: {
            name: d.name,
            description: d.description || "",
            parameters: d.parameters ? esquemaJson(d.parameters) : { type: "object", properties: {} },
        },
    }));
}

function argumentos(llamada) {
    try {
        return JSON.parse(llamada?.function?.arguments || "{}") || {};
    } catch {
        return {};
    }
}

/**
 * Conversación con herramientas al estilo del Duende. `ejecutar(llamadas)` recibe [{ id, name, args }] y devuelve los
 * resultados en el mismo orden. Tras `maxRondas` vueltas con herramientas (OPENCODE_MAX_RONDAS) se fuerza tool_choice "none" para que acabe en texto.
 * @returns {Promise<string>}
 */
async function conversar({
    system,
    prompt,
    images,
    declaraciones,
    ejecutar,
    maxTokens = 1024,
    temperature = 0.7,
    maxRondas = config().maxRondas,
    timeoutMs,
    model,
}) {
    if (!prompt) throw new Error("Prompt vacío para OpenCode");
    const modelo = model || config().modeloChat;
    const contenido = [{ type: "text", text: prompt }];
    for (const img of images || []) {
        if (!img?.buffer) continue;
        contenido.push({
            type: "image_url",
            image_url: { url: `data:${img.mime || "image/png"};base64,${img.buffer.toString("base64")}` },
        });
    }
    const messages = [];
    if (system) messages.push({ role: "system", content: system });
    messages.push({ role: "user", content: contenido.length === 1 ? prompt : contenido });
    const tools = herramientasOpenAI(declaraciones);

    const t0 = Date.now();
    for (let ronda = 0; ronda <= maxRondas; ronda++) {
        const ultima = ronda === maxRondas;
        const cuerpo = { model: modelo, messages, max_tokens: maxTokens, temperature, ...razonamiento() };
        if (tools.length) {
            cuerpo.tools = tools;
            cuerpo.tool_choice = ultima ? "none" : "auto";
        }
        const datos = await llamar("/chat/completions", cuerpo, timeoutMs);
        const mensaje = datos?.choices?.[0]?.message;
        const llamadas = Array.isArray(mensaje?.tool_calls) ? mensaje.tool_calls.filter((c) => c?.function?.name) : [];
        if (llamadas.length && ejecutar && !ultima) {
            messages.push({ role: "assistant", content: mensaje.content || null, tool_calls: llamadas });
            const resultados = await ejecutar(llamadas.map((c) => ({ id: c.id, name: c.function.name, args: argumentos(c) })));
            llamadas.forEach((c, i) => messages.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(resultados[i] ?? null) }));
            continue;
        }
        const texto = textoDeMensaje(mensaje);
        if (!texto.trim()) throw new Error("OpenCode no devolvió texto");
        if (datos?.choices?.[0]?.finish_reason === "length") log.warn(`Respuesta de OpenCode cortada por max_tokens (${maxTokens})`);
        log.info(`Chat con ${modelo} ok en ${Date.now() - t0} ms (${ronda + 1} vuelta(s)) · ${resumenUso(datos)}`);
        return sinEscrituraAsiatica(texto, prompt);
    }
    throw new Error("OpenCode no devolvió respuesta tras usar herramientas");
}

/** Un vector por texto con el modelo de embeddings de OpenCode. */
async function embeddings(textos, { dimensiones } = {}) {
    const cuerpo = { model: config().modeloEmbeddings, input: textos };
    if (dimensiones) cuerpo.dimensions = dimensiones;
    const datos = await llamar("/embeddings", cuerpo);
    const filas = Array.isArray(datos?.data) ? [...datos.data].sort((a, b) => (a.index ?? 0) - (b.index ?? 0)) : [];
    if (filas.length !== textos.length || filas.some((f) => !Array.isArray(f?.embedding)))
        throw new Error("OpenCode devolvió embeddings incompletos");
    return filas.map((f) => f.embedding);
}

module.exports = { generarTexto, conversar, embeddings, herramientasOpenAI, config, chatActivo, embeddingsActivos };
