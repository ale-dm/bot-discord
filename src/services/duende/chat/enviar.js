// Enviar la respuesta del Duende: edición segura de la respuesta, GIF, texto para Discord y respuesta por voz.

const { MessageFlags, AttachmentBuilder } = require("discord.js");
const { tryVoiceReply } = require("../voz");
const { getGifForText } = require("../../giphy");
const { createLogger } = require("../../../core/logger");

const log = createLogger("Duende");

// Los textos que escribe la IA solo pueden mencionar a personas: nunca roles, @everyone ni @here.
const MENCIONES_DUENDE = { parse: ["users"] };

/** Pone el límite de menciones del Duende si el payload no trae uno más estricto (p. ej. las propuestas). */
function conMencionesSeguras(payload) {
    if (typeof payload === "string") return { content: payload, allowedMentions: MENCIONES_DUENDE };
    if (!payload || typeof payload !== "object" || payload.allowedMentions) return payload;
    return { ...payload, allowedMentions: MENCIONES_DUENDE };
}

/** Apunta el id del mensaje enviado para poder borrar juntos todos los trozos de una respuesta (#669). */
function anotarEnvio(recolector, mensaje) {
    if (Array.isArray(recolector) && mensaje && typeof mensaje.id === "string" && mensaje.id) recolector.push(mensaje.id);
    return mensaje;
}

// Helper to safely send text responses without exceeding Discord's 2000-char limit.
async function safeEditReply(interaction, content, recolector = null) {
    try {
        const MAX = 2000;
        const text = typeof content === "string" ? content : String(content || "");
        if (text.length <= MAX) {
            anotarEnvio(recolector, await interaction.editReply({ content: text, allowedMentions: MENCIONES_DUENDE }));
            return true;
        }
        // Truncate and attempt to send; leave room for truncation notice
        const truncated = text.slice(0, MAX - 50) + "\n\n(Respuesta truncada por longitud)";
        // Los followUp no heredan lo privado de la respuesta: si esta era privada, los trozos también.
        const flags = interaction.ephemeral ? MessageFlags.Ephemeral : undefined;
        try {
            anotarEnvio(recolector, await interaction.editReply({ content: truncated, allowedMentions: MENCIONES_DUENDE }));
            // If possible, follow up with remaining content in chunks (best-effort)
            if (interaction.followUp && typeof interaction.followUp === "function") {
                let rest = text.slice(MAX - 50);
                while (rest.length > 0) {
                    const chunk = rest.slice(0, MAX - 20);
                    rest = rest.slice(MAX - 20);
                    try {
                        anotarEnvio(recolector, await interaction.followUp({ content: chunk, flags, allowedMentions: MENCIONES_DUENDE }));
                    } catch (e) {
                        break;
                    }
                }
            }
            return true;
        } catch (e) {
            // If editReply fails, try simple followUp
            if (interaction.followUp && typeof interaction.followUp === "function") {
                try {
                    anotarEnvio(recolector, await interaction.followUp({ content: truncated, flags, allowedMentions: MENCIONES_DUENDE }));
                    return true;
                } catch (e2) {
                    log.debug(`followUp de respaldo también falló: ${e2.message}`);
                }
            }
            throw e;
        }
    } catch (err) {
        log.warn("No se pudo enviar la respuesta (safeEditReply):", err);
        return false;
    }
}

// Un GIF de vez en cuando (DUENDE_GIF_PROB); si falla, la respuesta sale igual sin él.
async function buscarGifParaRespuesta(text, userInput) {
    try {
        // 0 es un valor válido (apaga los GIF); solo cuando no es un número se usa el 8 %.
        const probGif = parseFloat(process.env.DUENDE_GIF_PROB);
        if (Math.random() < (Number.isNaN(probGif) ? 0.08 : probGif)) {
            const gifUrl = await getGifForText(text, userInput);
            if (gifUrl) log.debug("GIF encontrado: " + gifUrl);
            else log.debug("No se encontró GIF relevante.");
            return gifUrl;
        }
        log.debug("No se busca GIF esta vez.");
    } catch (err) {
        log.error("Error buscando GIF: " + err.message);
    }
    return null;
}

// Ensure message content fits Discord limits (2000 chars). Truncate if needed.
function recortarParaDiscord(text) {
    const MAX_DISCORD_CONTENT = 2000;
    const SAFETY_MARGIN = 20; // leave room for extra text like truncation notice and gif url
    const AVISO = "\n\n(Respuesta truncada por longitud)";
    // El aviso cuenta dentro del límite: el texto cortado más el aviso no pasa de MAX_DISCORD_CONTENT - SAFETY_MARGIN.
    const effectiveMax = MAX_DISCORD_CONTENT - SAFETY_MARGIN - AVISO.length;
    const sendText = typeof text === "string" ? text : String(text || "");
    if (sendText.length > effectiveMax) {
        return sendText.slice(0, effectiveMax) + AVISO;
    }
    return sendText;
}

// El GIF va en un mensaje aparte: primero como followUp y, si no se puede, directamente al canal.
async function enviarGif(interaction, gifUrl, recolector = null) {
    let gifSent = false;
    if (interaction.followUp && typeof interaction.followUp === "function") {
        try {
            anotarEnvio(recolector, await interaction.followUp({ content: gifUrl, allowedMentions: MENCIONES_DUENDE }));
            gifSent = true;
        } catch (gifErr) {
            log.warn("No se pudo enviar GIF por followUp: " + (gifErr && gifErr.message ? gifErr.message : gifErr));
        }
    }
    if (!gifSent && interaction.channel && typeof interaction.channel.send === "function") {
        try {
            anotarEnvio(recolector, await interaction.channel.send({ content: gifUrl, allowedMentions: MENCIONES_DUENDE }));
        } catch (gifErr2) {
            log.warn("No se pudo enviar GIF por channel.send: " + (gifErr2 && gifErr2.message ? gifErr2.message : gifErr2));
        }
    }
}

// Las propuestas del Duende, cada una en su mensaje con ✅ Acepto / ❌ No (paneles/duendeEconomia).
async function enviarPropuestas(interaction, propuestas) {
    const { mensajePropuesta } = require("../../../paneles/duendeEconomia");
    const flags = interaction.ephemeral ? MessageFlags.Ephemeral : undefined;
    for (const propuesta of propuestas) {
        try {
            await interaction.followUp({ ...mensajePropuesta(propuesta), flags });
        } catch (e) {
            log.warn(`No se pudo enviar la propuesta del Duende (${propuesta.tipo}): ${e.message}`);
        }
    }
}

// Las imágenes que ha generado el Duende en este turno (#367), cada una en su mensaje con la misma privacidad que la respuesta.
async function enviarImagenes(interaction, imagenes, recolector = null) {
    const flags = interaction.ephemeral ? MessageFlags.Ephemeral : undefined;
    for (const [i, img] of imagenes.entries()) {
        const ext = (img.mimeType || "image/png").split("/")[1]?.replace("jpeg", "jpg") || "png";
        try {
            anotarEnvio(
                recolector,
                await interaction.followUp({
                    files: [new AttachmentBuilder(img.buffer, { name: `imagen_duende_${i + 1}.${ext}` })],
                    flags,
                }),
            );
        } catch (e) {
            log.warn(`No se pudo enviar la imagen del Duende: ${e.message}`);
        }
    }
}

// La respuesta principal no salió: se avisa citando el mensaje de origen (si lo hay), con un followUp o en el canal.
async function avisarFalloEnvio(interaction, recolector = null) {
    const fallbackMsg = "⚠️ No he podido enviar la respuesta principal. Inténtalo de nuevo en unos segundos.";
    const payload = { content: fallbackMsg, allowedMentions: MENCIONES_DUENDE };
    let avisado = false;
    if (typeof interaction.responderEnCanal === "function") {
        try {
            anotarEnvio(recolector, await interaction.responderEnCanal(payload));
            avisado = true;
        } catch (e) {
            log.debug(`aviso citando el mensaje falló: ${e.message}`);
        }
    }
    if (!avisado && interaction.followUp && typeof interaction.followUp === "function") {
        try {
            anotarEnvio(recolector, await interaction.followUp(payload));
            avisado = true;
        } catch (e) {
            log.debug(`followUp de aviso falló: ${e.message}`);
        }
    }
    if (!avisado && interaction.channel && typeof interaction.channel.send === "function") {
        try {
            anotarEnvio(recolector, await interaction.channel.send(payload));
        } catch (e) {
            log.warn(`No se pudo enviar ni la respuesta ni el aviso de error en ${interaction.channel?.id}: ${e.message}`);
        }
    }
}

// Manda el texto (y el GIF y las propuestas). Por voz (/escuchar) no sale nada por aquí.
// Las propuestas son paneles con botones y no se apuntan en `recolector`: nunca se borran con 👎.
async function enviarRespuestaTexto(interaction, { sendText, gifUrl, propuestas, imagenes, recolector = null }) {
    try {
        let sentOk = false;
        if (!interaction?.silentTextReply) {
            sentOk = await safeEditReply(interaction, sendText, recolector);
        } else {
            sentOk = true;
        }

        if (!interaction?.silentTextReply && sentOk && gifUrl) await enviarGif(interaction, gifUrl, recolector);

        if (sentOk && propuestas?.length) await enviarPropuestas(interaction, propuestas);
        if (sentOk && imagenes?.length) await enviarImagenes(interaction, imagenes, recolector);

        if (!interaction?.silentTextReply && !sentOk) await avisarFalloEnvio(interaction, recolector);
    } catch (sendErr) {
        log.error("Error enviando respuesta por texto:", sendErr);
    }
}

// Responde citando el mensaje de origen si la interacción viene de un mensaje del chat; en un slash, al canal.
async function enviarAlCanal(interaction, payload, recolector = null) {
    const seguro = conMencionesSeguras(payload);
    if (typeof interaction?.responderEnCanal === "function") return anotarEnvio(recolector, await interaction.responderEnCanal(seguro));
    return anotarEnvio(recolector, await interaction.channel.send(seguro));
}

// Conversación por voz (/escuchar): no hay respuesta por texto, así que si la voz falla (TTS sin audio, sin
// conexión al canal...) se manda por texto para que el Duende no se quede mudo.
async function responderPorVoz(client, interaction, textoVoz, sendText, recolector = null) {
    try {
        const cancelado = () => Boolean(interaction?.cancelado?.());
        const hablado = cancelado() ? false : tryVoiceReply(client, interaction, textoVoz);
        if (interaction?.silentTextReply) {
            const puedeEnviar = interaction.channel?.send || typeof interaction?.responderEnCanal === "function";
            if (!(await hablado) && !cancelado() && puedeEnviar) {
                log.warn("No se pudo responder por voz: la respuesta va por texto");
                await enviarAlCanal(interaction, { content: `🗣️ ${sendText}`, allowedMentions: { parse: ["users"] } }, recolector);
            }
        } else void hablado;
    } catch (voiceErr) {
        log.error("Error lanzando respuesta por voz:", voiceErr);
    }
}

module.exports = { safeEditReply, buscarGifParaRespuesta, recortarParaDiscord, enviarRespuestaTexto, responderPorVoz, enviarAlCanal };
