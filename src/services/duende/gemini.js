// Generación de respuestas del Duende con Gemini, incluido el bucle de herramientas, y la comprobación de que el modelo
// configurado existe y usa herramientas.
const { FunctionCallingConfigMode, Type: SchemaType } = require("@google/genai");
const { generateContentWithTimeout } = require("../geminiClient");
const opencode = require("../llm/opencode");
const { avisarRespaldoGemini } = require("../llm/fondo");
const { createLogger } = require("../../core/logger");
const { INSTRUCCION_BREVE, SAFETY_SETTINGS, configPensamiento, buildPromptFromParts } = require("./geminiAjustes");
const tautulliClient = require("../tautulliClient");
const seerrClient = require("../seerrClient");
const guildSettings = require("../../systems/guildSettings");
const { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TIMEOUT_MS, DUENDE_MAX_TOKENS } = require("../../systems/duende/config");
const {
    DUENDE_CORE_TOOL_DECLARATIONS,
    DUENDE_PLEX_TOOL_DECLARATIONS,
    DUENDE_SEERR_TOOL_DECLARATIONS,
    DUENDE_ECONOMIA_TOOL_DECLARATIONS,
    DUENDE_IMAGEN_TOOL_DECLARATIONS,
    DUENDE_SONIDOS_TOOL_DECLARATIONS,
    DUENDE_VOZ_TOOL_DECLARATIONS,
    DUENDE_TOOL_EXECUTORS,
} = require("./herramientas");

const log = createLogger("Duende");

function isGeminiProhibitedContentError(errorText) {
    const text = String(errorText || "").toLowerCase();
    return text.includes("prohibited_content") || text.includes("response was blocked");
}

const DUENDE_MAX_TOOL_ROUNDS = 4;

// Motivos por los que Gemini corta la respuesta por filtros. El SDK viejo lanzaba un error
// "Response was blocked..." en estos casos; el nuevo devuelve text vacío, así que se lanza a
// mano para que el reintento con prompt seguro (isGeminiProhibitedContentError) siga funcionando.
const GEMINI_BLOCK_FINISH_REASONS = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION", "IMAGE_SAFETY"]);

/**
 * Configuración de la llamada: el systemInstruction, los ajustes de generación y, si hay contexto de herramientas,
 * las declaraciones que de verdad se pueden usar en este canal (Plex y Seerr solo donde están permitidos).
 */
function configuracionBase(options, modelo = options.model || GEMINI_MODEL) {
    // La parte de "usa las herramientas siempre" vive aquí, en el systemInstruction real
    // de Gemini, no mezclada dentro del texto de personalidad (ver duende.js): así una
    // personalidad nueva que no la mencione no puede hacer que el modelo se la salte.
    const toolReminder = options.toolContext
        ? " Si tienes herramientas disponibles que te den datos reales para responder (nivel, saldo, Plex...), úsalas siempre antes de contestar, sea cual sea tu personalidad — puedes insultar, bromear o quejarte igualmente con el resultado, pero no te niegues a mirar ni digas que no puedes saberlo si hay una herramienta que sí puede."
        : "";
    const baseConfig = {
        systemInstruction: `${INSTRUCCION_BREVE}${toolReminder}`,
        maxOutputTokens: Number(options.maxTokens || DUENDE_MAX_TOKENS),
        temperature: Number(options.temperature ?? process.env.DUENDE_TEMPERATURE ?? 0.7),
        // Por defecto Gemini 2.5 "piensa" antes de responder, y eso cuenta dentro de
        // maxOutputTokens: con un maxTokens bajo (frases sueltas, no el chat principal) el
        // pensamiento invisible puede comerse casi todo el presupuesto y cortar la respuesta
        // de verdad a dos palabras (visto en producción con /trabajar). Quien no necesite
        // razonar para una frase corta puede pasar thinkingBudget: 0 para desactivarlo.
        ...configPensamiento(modelo, options.thinkingBudget),
        safetySettings: SAFETY_SETTINGS,
    };
    if (options.toolContext) {
        const hasChannelCtx = options.toolContext.guildId && options.toolContext.channelId;
        const plexAllowed = hasChannelCtx && tautulliClient.isChannelAllowed(options.toolContext.guildId, options.toolContext.channelId);
        const seerrAllowed = hasChannelCtx && seerrClient.isChannelAllowed(options.toolContext.guildId, options.toolContext.channelId);
        // Las de 🧙 economía, solo donde la propuesta puede salir con botones (el chat de texto, no la voz).
        const conBotones = hasChannelCtx && Array.isArray(options.toolContext.propuestas);
        const declarations = [
            ...DUENDE_CORE_TOOL_DECLARATIONS,
            ...(plexAllowed ? DUENDE_PLEX_TOOL_DECLARATIONS : []),
            ...(seerrAllowed ? DUENDE_SEERR_TOOL_DECLARATIONS : []),
            ...(conBotones ? DUENDE_ECONOMIA_TOOL_DECLARATIONS : []),
            // Generar una imagen (#367): solo donde el chat puede adjuntarla (no por voz).
            ...(Array.isArray(options.toolContext.imagenes) ? DUENDE_IMAGEN_TOOL_DECLARATIONS : []),
            // Poner un sonido del panel (#673): en el chat y en la voz que habla con el Duende.
            ...(DUENDE_SONIDOS_TOOL_DECLARATIONS || []),
            // Entrar y salir del canal de voz (#674): en el chat y en la voz que habla con el Duende.
            ...(DUENDE_VOZ_TOOL_DECLARATIONS || []),
        ];
        baseConfig.tools = [{ functionDeclarations: declarations }];
    }
    return baseConfig;
}

/** El primer turno del usuario: el texto del prompt y, si las hay, las imágenes adjuntas. */
function turnoInicial(prompt, images) {
    const contentParts = [{ text: prompt }];
    for (const img of images || []) {
        if (!img || !img.buffer) continue;
        contentParts.push({ inlineData: { mimeType: img.mime || "image/png", data: img.buffer.toString("base64") } });
    }
    return [{ role: "user", parts: contentParts }];
}

/** Ejecuta en paralelo las herramientas que pidió Gemini en esta vuelta y devuelve sus respuestas. */
function ejecutarHerramientas(functionCalls, toolContext, toolsCalledThisTurn) {
    return Promise.all(
        functionCalls.map(async (fc) => {
            let result;
            try {
                // Solo los nombres propios del mapa: si no, "constructor" o "__proto__" devolverían algo del prototipo.
                const executor = Object.hasOwn(DUENDE_TOOL_EXECUTORS, fc.name) ? DUENDE_TOOL_EXECUTORS[fc.name] : null;
                result = executor ? await executor(fc.args, toolContext) : { error: "Herramienta desconocida." };
            } catch (toolErr) {
                log.warn(`Error ejecutando herramienta ${fc.name}: ` + (toolErr && toolErr.message));
                result = { error: "No se pudo obtener el dato." };
            }
            log.info(`Herramienta usada: ${fc.name}(${JSON.stringify(fc.args || {})}) -> ${JSON.stringify(result)}`);
            toolsCalledThisTurn.add(fc.name);
            return { functionResponse: { id: fc.id, name: fc.name, response: result } };
        }),
    );
}

/** Detector de alucinación de acción: si el texto suena a "ya lo he pedido/hecho" pero la herramienta de escritura nunca se llamó de verdad en este turno, queda registrado. */
function avisarSiAlucina(text, toolsCalledThisTurn) {
    if (
        text &&
        /\bya\s+(te\s+|se\s+|le\s+)?(lo\s+|la\s+)?he\s+pedido\b|\bya\s+est[aá]\s+pedid[oa]\b|\bpedido\s+ya\b/i.test(text) &&
        !toolsCalledThisTurn.has("solicitar_contenido_seerr")
    ) {
        log.warn(
            `Posible alucinación: el texto afirma haber pedido algo en Seerr pero 'solicitar_contenido_seerr' no se llamó en este turno. Texto: "${text}"`,
        );
    }
}

/** Lanza error si Gemini cortó la respuesta por filtros (bloqueo del prompt o motivo de fin en GEMINI_BLOCK_FINISH_REASONS). */
function comprobarBloqueo(response, finishReason) {
    const blockReason = response?.promptFeedback?.blockReason;
    if (blockReason || GEMINI_BLOCK_FINISH_REASONS.has(finishReason)) {
        throw new Error(`Response was blocked (${blockReason || finishReason})`);
    }
}

/** El texto de la última vuelta: avisa si se cortó por MAX_TOKENS o si alucinó una acción, y lanza si viene vacío. */
function textoFinal(response, finishReason, baseConfig, toolsCalledThisTurn) {
    const text = response?.text || "";

    if (finishReason === "MAX_TOKENS") {
        // No se puede recuperar la parte que faltó, pero al menos queda registrado
        // el porqué en vez de tener que adivinarlo por una frase cortada a medias.
        log.warn(`Respuesta cortada por MAX_TOKENS (maxOutputTokens=${baseConfig.maxOutputTokens}). Texto entregado: "${text}"`);
    }

    // No se puede arreglar el texto ya generado, pero el posible invento queda registrado para poder pillarlo.
    avisarSiAlucina(text, toolsCalledThisTurn);

    if (!text || typeof text !== "string") throw new Error("Respuesta vacía de Gemini");
    return text;
}

// Los modelos de OpenCode que razonan gastan tokens antes de escribir: con el tope de una frase corta saldría vacío.
const MIN_TOKENS_OPENCODE = 1024;

/** La misma petición por OpenCode (OPENCODE_CHAT=1), con las mismas herramientas; null si falla y toca Gemini. */
async function probarOpencode(prompt, options, baseConfig) {
    if (options.sinOpencode || !opencode.chatActivo()) return null;
    const toolsCalledThisTurn = new Set();
    try {
        const texto = await opencode.conversar({
            system: baseConfig.systemInstruction,
            prompt,
            images: options.images,
            declaraciones: options.toolContext ? baseConfig.tools?.[0]?.functionDeclarations : [],
            ejecutar: async (llamadas) =>
                (await ejecutarHerramientas(llamadas, options.toolContext, toolsCalledThisTurn)).map((r) => r.functionResponse.response),
            maxTokens: Math.max(baseConfig.maxOutputTokens, MIN_TOKENS_OPENCODE),
            temperature: baseConfig.temperature,
        });
        avisarSiAlucina(texto, toolsCalledThisTurn);
        return texto;
    } catch (e) {
        // Si alguna herramienta ya se ejecutó (p. ej. una petición a Seerr), repetir con Gemini la haría dos veces.
        if (toolsCalledThisTurn.size) throw e;
        log.warn(`OpenCode no pudo responder; uso Gemini: ${e.message}`);
        if (process.env.GOOGLE_API_KEY) avisarRespaldoGemini("El chat del Duende", e.message);
        return null;
    }
}

async function generarConGemini(parts, options = {}) {
    const prompt = buildPromptFromParts(parts);
    if (!prompt) throw new Error("Prompt vacío para Gemini");

    const baseConfig = configuracionBase(options);
    const deOpencode = await probarOpencode(prompt, options, baseConfig);
    if (deOpencode) return deOpencode;
    if (!GEMINI_API_KEY) throw new Error("Falta GOOGLE_API_KEY en variables de entorno");

    const contents = turnoInicial(prompt, options.images);
    const toolsCalledThisTurn = new Set();

    for (let round = 0; round <= DUENDE_MAX_TOOL_ROUNDS; round++) {
        const isLastRound = round === DUENDE_MAX_TOOL_ROUNDS;
        const config = { ...baseConfig };
        // En la última vuelta se corta la posibilidad de pedir más herramientas: si no,
        // Gemini puede devolver un turno solo con functionCall y sin texto, y como ya no
        // quedan rondas para atenderlo, la respuesta sale vacía y explota.
        // Forzar modo NONE obliga a responder en texto con lo que ya se le ha dado.
        if (isLastRound && options.toolContext) {
            config.toolConfig = { functionCallingConfig: { mode: FunctionCallingConfigMode.NONE } };
        }
        const response = await generateContentWithTimeout(
            { model: options.model || GEMINI_MODEL, contents, config },
            GEMINI_TIMEOUT_MS,
            "Gemini",
        );

        const finishReason = response?.candidates?.[0]?.finishReason;
        comprobarBloqueo(response, finishReason);

        const functionCalls = response?.functionCalls;

        if (functionCalls && functionCalls.length && options.toolContext && !isLastRound) {
            const modelContent = response.candidates?.[0]?.content || {
                role: "model",
                parts: functionCalls.map((fc) => ({ functionCall: fc })),
            };
            contents.push(modelContent);

            const functionResponseParts = await ejecutarHerramientas(functionCalls, options.toolContext, toolsCalledThisTurn);
            // En @google/genai las respuestas de herramientas van con rol "user" (el SDK viejo usaba "function").
            contents.push({ role: "user", parts: functionResponseParts });
            continue;
        }

        return textoFinal(response, finishReason, baseConfig, toolsCalledThisTurn);
    }

    throw new Error("Gemini no devolvió respuesta tras usar herramientas");
}

/** El modelo que usa el Duende en un servidor: el del panel (Config Global → Duende) o, si está vacío, GEMINI_MODEL. */
function modeloDe(guildId) {
    return (guildId && guildSettings.getSettings(guildId).duende.model) || GEMINI_MODEL;
}

const HERRAMIENTA_PRUEBA = {
    name: "comprobar_conexion",
    description: "Comprueba la conexión del bot. Llámala siempre que te lo pidan, con el número que te digan.",
    parameters: {
        type: SchemaType.OBJECT,
        properties: { numero: { type: SchemaType.NUMBER, description: "El número que te han dicho" } },
        required: ["numero"],
    },
};

/**
 * Prueba un modelo como lo usa el Duende (herramientas en modo automático): pasó que un modelo retirado daba 404 y que
 * otro (flash-lite) no llamaba a las herramientas y el Duende se inventaba los datos.
 * @returns {Promise<{ ok: boolean, modelo: string, existe: boolean, usaHerramientas: boolean, ms: number, motivo?: string, error?: boolean }>}
 */
async function comprobarModelo(modelo = GEMINI_MODEL) {
    const t0 = Date.now();
    if (!GEMINI_API_KEY)
        return { ok: false, modelo, existe: false, usaHerramientas: false, ms: 0, motivo: "Falta GOOGLE_API_KEY en .env." };
    const numero = 1 + Math.floor(Math.random() * 999);
    try {
        const response = await generateContentWithTimeout(
            {
                model: modelo,
                contents: [{ role: "user", parts: [{ text: `Prueba de conexión: llama a comprobar_conexion con el número ${numero}.` }] }],
                config: { maxOutputTokens: 1024, temperature: 0, tools: [{ functionDeclarations: [HERRAMIENTA_PRUEBA] }] },
            },
            GEMINI_TIMEOUT_MS,
            "Comprobación",
        );
        const ms = Date.now() - t0;
        if (!response?.functionCalls?.some((fc) => fc.name === HERRAMIENTA_PRUEBA.name)) {
            return {
                ok: false,
                modelo,
                existe: true,
                usaHerramientas: false,
                ms,
                motivo:
                    `${modelo} responde, pero no ha usado la herramienta de prueba: con él, el Duende contestaría ` +
                    "inventándose los datos en vez de consultar los reales.",
            };
        }
        return { ok: true, modelo, existe: true, usaHerramientas: true, ms };
    } catch (e) {
        const mensaje = String(e?.message || "").split("\n")[0];
        const noExiste = e?.status === 404 || /not found|no longer available|is not supported/i.test(mensaje);
        return {
            ok: false,
            modelo,
            existe: !noExiste,
            usaHerramientas: false,
            // Un error que no dice nada del modelo (cuota, timeout, red): no es motivo para cambiarlo (F-AD-03).
            error: !noExiste,
            ms: Date.now() - t0,
            motivo: noExiste
                ? `El modelo ${modelo} no existe o ya no está disponible.`
                : `Gemini respondió con un error: ${mensaje.slice(0, 300)}`,
        };
    }
}

/** Una línea con el resultado de comprobarModelo, para el panel. */
function textoComprobacion(r) {
    if (r.ok) return `✅ **${r.modelo}** funciona y usa las herramientas (${r.ms} ms).`;
    return `${r.existe ? "⚠️" : "❌"} ${r.motivo}`;
}

module.exports = {
    generarConGemini,
    configPensamiento,
    INSTRUCCION_BREVE,
    SAFETY_SETTINGS,
    buildPromptFromParts,
    isGeminiProhibitedContentError,
    modeloDe,
    comprobarModelo,
    textoComprobacion,
};
