// Hablar con el Duende: del mensaje al prompt, a Gemini y a la respuesta (texto, GIF o voz).

const guildSettings = require("../../../systems/guildSettings");
const { publico } = require("../../../discord/respuestas");
const { GEMINI_MODEL, DUENDE_DAILY_LIMIT, DUENDE_LOG_FULL_PROMPT } = require("../../../systems/duende/config");
const { conversationHistory, guardarDiferido } = require("../../../systems/duende/memoria");
const { registrarRespuesta } = require("../../../systems/duende/respuestas");
const { mentionizeKnownNames } = require("../../../systems/duende/personas");
const { buildPromptFromParts } = require("../gemini");
const {
    safeEditReply,
    buscarGifParaRespuesta,
    recortarParaDiscord,
    enviarRespuestaTexto,
    responderPorVoz,
    enviarAlCanal,
} = require("./enviar");
const { checkAndIncrementDailyLimit, devolverCupo, esFallo, topeDeUsuario, limitToSentences, pedirRespuestaGemini } = require("./generar");
const {
    leerConfiguracion,
    construirInstrucciones,
    lineaDePerfiles,
    lineasDeUsuarios,
    historialParaPrompt,
    instruccionesDelTurno,
    construirPartes,
} = require("./contexto");
const { createLogger } = require("../../../core/logger");

const log = createLogger("Duende");

/** Añade el mensaje del usuario al historial del canal (con timestamp), recortado al límite configurado. */
function registrarMensajeUsuario(channelId, userName, userInput, historyLimit) {
    // Inicializa historial si no existe
    if (!conversationHistory[channelId]) conversationHistory[channelId] = [];

    // Añade el mensaje del usuario al historial (con timestamp)
    conversationHistory[channelId].push({ role: "user", name: userName, text: userInput, timestamp: Date.now() });
    if (conversationHistory[channelId].length > historyLimit) {
        conversationHistory[channelId] = conversationHistory[channelId].slice(-historyLimit);
    }
}

/** Las partes del prompt de Gemini para este turno: personalidad, instrucciones, perfiles, equivalencias e historial. */
async function montarPartes(interaction, { channelId, userName, userInput, historyLimit, instrucciones, personaObj, imageAttachments }) {
    const lineaPerfiles = await lineaDePerfiles(interaction, userInput);
    const { nombrePorUsername, lineaEquivalencias, lineaUsuarioActual } = lineasDeUsuarios(interaction, userName);
    const lineaPersonalidadActiva = personaObj
        ? `Personalidad activa: ${personaObj.id} (${personaObj.title || "sin título"})`
        : "Personalidad activa: default";
    const contextParts = historialParaPrompt(channelId, historyLimit, nombrePorUsername);
    const instruccionesFinal = instruccionesDelTurno(instrucciones, channelId, userInput);
    const cita = interaction.cita || null;

    return construirPartes({
        lineaPersonalidadActiva,
        instruccionesFinal,
        lineaPerfiles,
        lineaEquivalencias,
        lineaUsuarioActual,
        cita,
        contextParts,
        imageAttachments,
    });
}

/** Registra en el log el prompt que va a Gemini (el completo solo si DUENDE_LOG_FULL_PROMPT). */
function registrarPrompt(parts, activeModel) {
    log.debug(`Prompt enviado a Gemini (${activeModel}): [personalidad, instrucciones, equivalencias, historial reciente]`);
    if (DUENDE_LOG_FULL_PROMPT) {
        try {
            log.info(`Prompt completo Gemini:\n${buildPromptFromParts(parts)}`);
        } catch (promptLogErr) {
            log.warn("No se pudo registrar el prompt completo: " + (promptLogErr && promptLogErr.message));
        }
    }
}

/** Contexto que reciben las herramientas del Duende; las propuestas solo existen donde hay botones (no en la voz). */
function contextoDeHerramientas(interaction, channelId) {
    return {
        guildId: interaction.guildId || interaction.guild?.id || null,
        userId: interaction.user.id,
        member: interaction.member || null,
        guild: interaction.guild || null,
        channel: interaction.channel || null,
        channelId,
        // 🧙 Lo que el Duende proponga (un reto, una apuesta, un préstamo: F-DU-03) sale después con botones.
        // Por voz (/escuchar) no hay dónde pulsarlos: ahí no se ofrecen esas herramientas.
        ...(interaction?.silentTextReply ? {} : { propuestas: [], imagenes: [] }),
        // La conversación gratis por turnos puede salir/entrar del canal o poner sonidos sin chocar con su propia ocupación.
        ...(interaction?.conversacionGratis ? { conversacionGratis: true } : {}),
    };
}

// Por voz (/escuchar) «vete» deja la voz desconectada: la respuesta no intenta volver a entrar y sale por texto.
async function avisarTrasDesconexion(interaction, sendText, recolector = null) {
    if (!interaction?.silentTextReply) return;
    if (!interaction.channel?.send && typeof interaction.responderEnCanal !== "function") return;
    try {
        await enviarAlCanal(interaction, { content: `🗣️ ${sendText}`, allowedMentions: { parse: ["users"] } }, recolector);
    } catch (e) {
        log.warn(`No pude avisar de la respuesta tras salir de voz: ${e.message}`);
    }
}

/** Ya con la respuesta de Gemini: la deja en dos frases, la guarda en el historial y la manda por texto, GIF, propuestas y voz. */
async function entregarRespuesta(client, interaction, { text, userInput, channelId, toolContext }) {
    const respuesta = limitToSentences(text, 2);
    // Para la voz, sin las menciones de Discord de debajo (si no, el TTS leería "<@370221…>").
    const textoVoz = respuesta;
    const textoChat = interaction.guild ? mentionizeKnownNames(respuesta, interaction.guild) : respuesta;

    const gifUrl = await buscarGifParaRespuesta(textoChat, userInput);

    const entradaHistorial = { role: "duende", name: "Duende", text: textoChat, timestamp: Date.now() };
    conversationHistory[channelId].push(entradaHistorial);
    guardarDiferido();

    // #669: los ids de todos los mensajes de esta respuesta (texto, trozos, GIF, imágenes, respaldo) van al mismo grupo.
    const recolector = [];
    const sendText = recortarParaDiscord(textoChat);
    await enviarRespuestaTexto(interaction, {
        sendText,
        gifUrl,
        propuestas: toolContext.propuestas,
        imagenes: toolContext.imagenes,
        recolector,
    });
    if (toolContext.vozDesconectada) {
        interaction.vozDesconectada = true;
        await avisarTrasDesconexion(interaction, sendText, recolector);
        registrarRespuestaEnviada(interaction, { recolector, channelId, entradaHistorial });
        return;
    }
    await responderPorVoz(client, interaction, textoVoz, sendText, recolector);
    registrarRespuestaEnviada(interaction, { recolector, channelId, entradaHistorial });
}

function registrarRespuestaEnviada(interaction, { recolector, channelId, entradaHistorial }) {
    registrarRespuesta({
        mensajes: recolector,
        canalId: interaction.channelId || interaction.channel?.id || channelId,
        guildId: interaction.guildId || interaction.guild?.id || null,
        duenoId: interaction.user?.id || null,
        historial: { channelId, entrada: entradaHistorial },
    });
}

/**
 * Comprueba que el Duende puede responder aquí: canal permitido y límite diario. Si no puede, avisa y devuelve false.
 * Si la respuesta no era pedida (`cuentaPersonal` false), solo comprueba y gasta el cupo global (#661).
 */
async function puedeResponder(interaction, { channelId, userName, userInput, allowedChannel, cuentaPersonal = true }) {
    if (interaction.guildId && allowedChannel && channelId !== allowedChannel) {
        await safeEditReply(interaction, `⛔ Duende está restringido a <#${allowedChannel}>.`);
        return false;
    }

    log.debug(
        `Mensaje recibido de ${userName} (${channelId})${interaction.id ? ` [msg ${interaction.id}]` : ""}: ${userInput ? userInput.length : 0} chars`,
    );

    // Límites diarios: el de cada persona (#371) y el global. Al llegar al suyo, solo esa persona se queda sin respuesta.
    // Una respuesta que nadie pidió (#661) no gasta ni depende del cupo personal de quien escribió.
    const tope = topeDeUsuario(interaction.guildId, interaction.user.id);
    const limite = checkAndIncrementDailyLimit(interaction.user.id, tope, { personal: cuentaPersonal });
    if (!limite.ok) {
        const personal = limite.motivo === "usuario";
        log.warn(`Límite diario alcanzado (${personal ? `de ${userName}: ${tope}` : `global: ${DUENDE_DAILY_LIMIT}`}). Mensaje ignorado.`);
        // A quien no le hablaba no se le cuenta que no hay cupo (#659).
        if (interaction.dirigido === false) {
            interaction.callar?.();
            return false;
        }
        await safeEditReply(
            interaction,
            personal
                ? `Ya has gastado tus ${tope} respuestas de hoy conmigo. ¡Mañana más!`
                : `He alcanzado mi límite de respuestas por hoy (${DUENDE_DAILY_LIMIT}). ¡Hasta mañana!`,
        );
        return false;
    }
    return true;
}

// Responder en el chat: lo usan el chat de texto, la voz (/escuchar) y el formulario 💬 Hablar del panel.
async function hablar(client, interaction) {
    let cupoGastado = false;
    // Solo las respuestas pedidas (mención, nombre o comando) gastan el cupo personal (#661).
    const cuentaPersonal = interaction.dirigido !== false;
    try {
        await interaction.deferReply(publico({}));
        const guildCfg = interaction.guildId ? guildSettings.getSettings(interaction.guildId).duende : null;
        const { configuredModel, historyLimit, temperature, allowedChannel } = leerConfiguracion(guildCfg);
        // TALK
        const userInput = interaction.options.getString("texto");
        const imageAttachments = Array.isArray(interaction.imageAttachments) ? interaction.imageAttachments : [];
        const userName = interaction.user.username;
        const channelId = interaction.channel.id;

        if (!(await puedeResponder(interaction, { channelId, userName, userInput, allowedChannel, cuentaPersonal }))) return;
        cupoGastado = true;
        const { instrucciones, personaObj } = construirInstrucciones(interaction, channelId, userName);
        registrarMensajeUsuario(channelId, userName, userInput, historyLimit);
        const parts = await montarPartes(interaction, {
            channelId,
            userName,
            userInput,
            historyLimit,
            instrucciones,
            personaObj,
            imageAttachments,
        });
        const activeModel = configuredModel || GEMINI_MODEL;
        registrarPrompt(parts, activeModel);
        const toolContext = contextoDeHerramientas(interaction, channelId);
        const text = await pedirRespuestaGemini({
            parts,
            activeModel,
            temperature,
            imageAttachments,
            toolContext,
            userName,
            userInput,
        });
        if (esFallo(text)) {
            devolverCupo(interaction.user.id, { personal: cuentaPersonal });
            cupoGastado = false;
            // Nadie le había preguntado: mejor callarse que soltar un error (#659).
            if (interaction.dirigido === false) return interaction.callar?.();
        }
        await entregarRespuesta(client, interaction, { text, userInput, channelId, toolContext });
        cupoGastado = false;
    } catch (err) {
        log.error("Error general en el comando:", err);
        if (cupoGastado) devolverCupo(interaction.user.id, { personal: cuentaPersonal });
        if (interaction.dirigido === false) return interaction.callar?.();
        try {
            await interaction.editReply({ content: "Ha ocurrido un error inesperado. Intenta de nuevo más tarde." });
        } catch (e) {
            log.debug(`Tampoco se pudo avisar del error: ${e.message}`);
        }
    }
}

module.exports = { hablar };
