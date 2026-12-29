// Piezas comunes de las herramientas del Duende: qué declaraciones se ofrecen según el canal y el bucle de ejecución.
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
const tautulliClient = require("../tautulliClient");
const seerrClient = require("../seerrClient");
const { createLogger } = require("../../core/logger");

const log = createLogger("Duende");

/** Declaraciones disponibles en este contexto: Plex y Seerr solo si el canal de texto los permite. */
function declaracionesHerramientas(toolContext, { trasCore = [], economia = false, imagenes = false } = {}) {
    const hasChannelCtx = toolContext?.guildId && toolContext?.channelId;
    const plexAllowed = hasChannelCtx && tautulliClient.isChannelAllowed(toolContext.guildId, toolContext.channelId);
    const seerrAllowed = hasChannelCtx && seerrClient.isChannelAllowed(toolContext.guildId, toolContext.channelId);
    return [
        ...DUENDE_CORE_TOOL_DECLARATIONS,
        ...trasCore,
        ...(plexAllowed ? DUENDE_PLEX_TOOL_DECLARATIONS : []),
        ...(seerrAllowed ? DUENDE_SEERR_TOOL_DECLARATIONS : []),
        ...(economia ? DUENDE_ECONOMIA_TOOL_DECLARATIONS : []),
        ...(imagenes ? DUENDE_IMAGEN_TOOL_DECLARATIONS : []),
        ...(DUENDE_SONIDOS_TOOL_DECLARATIONS || []),
        ...(DUENDE_VOZ_TOOL_DECLARATIONS || []),
    ];
}

/** Ejecuta en paralelo las herramientas pedidas y devuelve [{ id, name, response }] en el mismo orden. */
async function ejecutarLlamadasHerramientas(functionCalls, toolContext, { toolsCalledThisTurn = null, etiqueta = "", logger = log } = {}) {
    return Promise.all(
        (functionCalls || []).map(async (fc) => {
            let result;
            try {
                // Solo los nombres propios del mapa: si no, "constructor" o "__proto__" devolverían algo del prototipo.
                const executor = Object.hasOwn(DUENDE_TOOL_EXECUTORS, fc.name) ? DUENDE_TOOL_EXECUTORS[fc.name] : null;
                result = executor ? await executor(fc.args, toolContext) : { error: "Herramienta desconocida." };
            } catch (toolErr) {
                logger.warn(`Error ejecutando herramienta ${fc.name}: ` + (toolErr && toolErr.message));
                result = { error: "No se pudo obtener el dato." };
            }
            logger.info(`Herramienta usada${etiqueta}: ${fc.name}(${JSON.stringify(fc.args || {})}) -> ${JSON.stringify(result)}`);
            toolsCalledThisTurn?.add(fc.name);
            return { id: fc.id, name: fc.name, response: result };
        }),
    );
}

module.exports = { declaracionesHerramientas, ejecutarLlamadasHerramientas };
