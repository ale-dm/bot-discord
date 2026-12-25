// 💬 Mensajes de texto: XP por escribir, cuándo responde el Duende (si le hablan o por probabilidad) y los filtros
// (duplicados, mensajes de bajo esfuerzo que solo reciben una reacción).
const { createLogger } = require("./logger");
const { performance } = require("node:perf_hooks");
const { whoWhere, cut } = require("./interactionLog");
const latencias = require("./latencias");
const guildSettings = require("../systems/guildSettings");
const xpSystem = require("../systems/xpSystem");
const duendeCommand = require("../commands/duende/duende");
const silencio = require("../systems/duende/silencio");
const probabilidadCanal = require("../systems/duende/probabilidadCanal");
const { registrarReacciones: registrarReaccionesDuende } = require("../systems/duende/respuestas");
const { DUENDE_TEXT_REPLY_PROB, DUENDE_ACTIVE_TEXT_REPLY_PROB, DUENDE_ACTIVE_WINDOW_MS } = require("../systems/duende/config");
const notaDeVoz = require("../services/notaDeVoz");
const { MAX_IMAGENES, descargarImagenes, leerCita } = require("./mensajeCitado");

const msgLog = createLogger("Mensajes");

// Ventana de conversación activa: tras hablarle (o que él hable), sube la probabilidad
// de respuesta para quien conversa, para que un intercambio no se corte solo por mala suerte del dado.
// La ventana es por persona dentro del canal: lo que dice otra persona en el mismo canal no la abre ni la refresca.
const duendeActiveChannels = new Map(); // `${channelId}:${userId}` -> timestamp del último "enganche"

/** Borra las ventanas caducadas. Al refrescar una clave se reinserta, así que el Map va en orden de tiempo. */
function limpiarVentanasActivas(now) {
    for (const [clave, ts] of duendeActiveChannels) {
        if (now - ts < DUENDE_ACTIVE_WINDOW_MS) break;
        duendeActiveChannels.delete(clave);
    }
}

// Guardarraíl: si Discord (gateway resume, reconexión...) entrega el mismo mensaje dos veces,
// procesarlo dos veces podría disparar dos veces una acción real (ej. dos peticiones de Seerr
// para el mismo mensaje). El id de mensaje de Discord es único e inmutable, así que basta con
// no volver a procesar uno ya visto recientemente.
const recentlyProcessedMessageIds = new Map(); // messageId -> timestamp
const MESSAGE_DEDUPE_WINDOW_MS = 5 * 60 * 1000;
function isDuplicateMessage(messageId, now = Date.now()) {
    // Un Map conserva el orden de inserción y los ids llegan en orden de tiempo (nunca se reinserta uno ya visto), así
    // que lo caducado está siempre al principio: se borra desde ahí hasta el primero vigente, sin recorrer el resto.
    const cutoff = now - MESSAGE_DEDUPE_WINDOW_MS;
    for (const [id, ts] of recentlyProcessedMessageIds) {
        if (ts >= cutoff) break;
        recentlyProcessedMessageIds.delete(id);
    }
    if (recentlyProcessedMessageIds.has(messageId)) return true;
    recentlyProcessedMessageIds.set(messageId, now);
    return false;
}

// Mensajes de bajo esfuerzo (risas, "xd", un emoji suelto): en vez de gastar una llamada
// a la IA para generar una respuesta completa, el Duende solo reacciona — más barato y
// más parecido a cómo reacciona alguien real a ese tipo de mensajes.
const LOW_EFFORT_REACTIONS = ["😂", "🤣", "👀", "💀", "😏", "🔥"];
function isLowEffortMessage(text) {
    const t = text.trim();
    if (!t) return false;
    if (/^(ja|je|ji|jo|ju|aj|js){2,}!*$/i.test(t)) return true; // jajaja, jeje, jsjsjs, ajaj...
    if (/^(lo+l+|lmao+|xd+)!*$/i.test(t)) return true;
    // Muy corto y sin ninguna letra (solo emoji/puntuación/signos)
    if (t.length <= 6 && !/[a-zA-Z0-9ñÑáéíóúÁÉÍÓÚ]/.test(t)) return true;
    return false;
}

/**
 * ¿Contesta el Duende a este mensaje? Si el canal tiene uno asignado, solo ahí. Si no le hablan a él, con probabilidad
 * (más alta mientras la charla del canal está activa). Refresca la ventana de charla activa al contestar.
 */
function leHablan(client, message, userText) {
    const mencionado = !!client.user && !!message.mentions?.has?.(client.user.id);
    return mencionado || /\bduende\b/i.test(userText);
}

function debeContestar(client, message, userText) {
    let duendeCfg = null;
    if (message.guildId) {
        duendeCfg = guildSettings.getSettings(message.guildId).duende;
        // El canal permitido manda por delante de cualquier ajuste por canal (#670).
        if (duendeCfg.allowed_channel_id && message.channelId !== duendeCfg.allowed_channel_id) return false;
    }
    // Cuenta como "le hablan directamente" tanto la mención real de Discord como
    // decir su nombre en texto plano ("duende, ¿qué opinas?"), sin necesidad del @.
    const isAddressed = leHablan(client, message, userText);
    // 🎯 Ajuste por canal (#670): N % sustituye a la probabilidad global; 0 % solo permite contestar si le hablan.
    const porcentaje = duendeCfg ? probabilidadCanal.porcentajeEnCsv(duendeCfg.canales_probabilidad, message.channelId) : null;
    const override = porcentaje === null ? null : porcentaje / 100;
    if (override === 0 && !isAddressed) {
        msgLog.debug(`Duende no responde: ajuste del 0 % en el canal, solo contesta si le hablan · ${message.author.tag}`);
        return false;
    }

    const now = Date.now();
    limpiarVentanasActivas(now);
    const claveVentana = `${message.channelId}:${message.author.id}`;
    const lastActiveAt = duendeActiveChannels.get(claveVentana) || 0;
    const withinActiveWindow = now - lastActiveAt < DUENDE_ACTIVE_WINDOW_MS;
    const effectiveProb =
        override === null
            ? withinActiveWindow
                ? DUENDE_ACTIVE_TEXT_REPLY_PROB
                : DUENDE_TEXT_REPLY_PROB
            : withinActiveWindow
              ? Math.max(override, DUENDE_ACTIVE_TEXT_REPLY_PROB)
              : override;

    if (!isAddressed && Math.random() > effectiveProb) {
        msgLog.debug(
            `Duende no responde por probabilidad (${Math.round(effectiveProb * 100)}%${withinActiveWindow ? ", ventana activa" : ""}) · ${message.author.tag}`,
        );
        return false;
    }
    // Seguimos "enganchados" a esta charla: refresca la ventana de conversación activa de esta persona.
    duendeActiveChannels.delete(claveVentana);
    duendeActiveChannels.set(claveVentana, now);
    return true;
}

// Mensajes de bajo esfuerzo ("jajaja", un emoji...) solo reciben una reacción, sin respuesta.
async function reaccionarBajoEsfuerzo(message) {
    try {
        const emoji = LOW_EFFORT_REACTIONS[Math.floor(Math.random() * LOW_EFFORT_REACTIONS.length)];
        await message.react(emoji);
        msgLog.debug(`Mensaje de bajo esfuerzo: solo reacción ${emoji} · ${message.author.tag}`);
    } catch (e) {
        msgLog.warn(`No se pudo reaccionar al mensaje de bajo esfuerzo · ${whoWhere(message)}: ${e.message}`);
    }
}

// Las salidas del Duende solo pueden mencionar a personas: nunca roles, @everyone ni @here.
const TIPOS_MENCION = ["users"];

/** Si el payload no trae ya un allowedMentions más estricto, le pone el del Duende (solo personas). */
function conMencionesSeguras(payload) {
    if (typeof payload === "string") return { content: payload, allowedMentions: { parse: TIPOS_MENCION } };
    if (!payload || typeof payload !== "object" || payload.allowedMentions) return payload;
    return { ...payload, allowedMentions: { parse: TIPOS_MENCION } };
}

/**
 * Envía al canal del mensaje. Con `citar`, sale como respuesta a ese mensaje sin volver a notificar a su autor
 * (`repliedUser: false`) y conservando las menciones a personas del texto (nunca roles ni everyone). Si la cita
 * falla (mensaje borrado), reenvía suelto con el mismo límite de menciones.
 */
async function enviarAlMensaje(message, payload, { citar = false } = {}) {
    const datos = typeof payload === "string" ? { content: payload } : { ...payload };
    if (!citar) return message.channel.send(conMencionesSeguras(datos));
    const conCita = {
        ...datos,
        allowedMentions: { parse: TIPOS_MENCION, ...(datos.allowedMentions || {}), repliedUser: false },
        reply: { messageReference: message.id, failIfNotExists: false },
    };
    try {
        return await message.channel.send(conCita);
    } catch (e) {
        msgLog.warn(`No se pudo responder citando el mensaje ${message.id}; se envía suelto: ${e.message}`);
    }
    return message.channel.send(conMencionesSeguras(datos));
}

/** El payload de un texto para `enviarAlMensaje`, conservando un allowedMentions más estricto si lo trae. */
function payloadDeTexto(payload, content) {
    if (payload && typeof payload === "object" && payload.allowedMentions) {
        return { content: String(content), allowedMentions: payload.allowedMentions };
    }
    return String(content);
}

/**
 * La interacción que espera duendeCommand.hablar, armada desde un mensaje de texto. `estado.respondido` se pone a
 * true en cuanto sale algo por el canal, para saber si hay que mandar el aviso de respaldo.
 */
function interaccionDeMensaje(message, { effectiveText, imageAttachments, cita, estado }) {
    // Detectar si el mensaje es en un canal de texto de servidor
    const isGuild = !!message.guild && !!message.member && !!message.guild.id;
    const enviar = async (payload, citar) => {
        const enviado = await enviarAlMensaje(message, payload, { citar });
        estado.respondido = true;
        return enviado;
    };
    return {
        id: message.id,
        responderEnCanal: (payload) => enviar(payload, true),
        deferReply: async () => {},
        editReply: async (payload) => {
            const content = typeof payload === "string" ? payload : payload?.content;
            if (content === undefined || content === null) {
                throw new Error("Contenido vacío en editReply");
            }
            return enviar(payloadDeTexto(payload, content), true);
        },
        followUp: async (payload) => {
            // Las propuestas del Duende (F-DU-03) llevan embed y botones; lo demás es solo texto.
            if (payload?.embeds || payload?.components) {
                const { content, embeds, components, allowedMentions } = payload;
                return enviar({ ...(content ? { content } : {}), embeds, components, allowedMentions }, false);
            }
            const content = typeof payload === "string" ? payload : payload?.content;
            if (content === undefined || content === null) {
                throw new Error("Contenido vacío en followUp");
            }
            return enviar(payloadDeTexto(payload, content), false);
        },
        options: {
            getSubcommand: () => "talk",
            getString: (name) => {
                if (!name) return null;
                if (name === "texto") return effectiveText;
                if (name === "personality") return null;
                return null;
            },
        },
        imageAttachments,
        cita: cita || null,
        user: message.author,
        member: message.member,
        channel: message.channel,
        guild: isGuild ? message.guild : undefined,
        guildId: isGuild ? message.guild.id : undefined,
    };
}

/** ¿Es un canal donde el Duende puede responder? (si el servidor le ha asignado uno, solo ese). */
function canalDelDuende(message) {
    if (!message.guildId) return true;
    const asignado = guildSettings.getSettings(message.guildId).duende.allowed_channel_id;
    return !asignado || message.channelId === asignado;
}

/**
 * Las notas de voz del mensaje pasadas a texto (#376), unidas al texto que traiga. Solo en canales donde el Duende responde. Si no
 * se puede transcribir, devuelve null y no se responde (el error ya queda en el log).
 */
async function textoConNotasDeVoz(message, userText, notasDeVoz, transcribir = notaDeVoz.transcribirNota) {
    if (!notasDeVoz.length) return userText;
    if (!canalDelDuende(message)) return null;
    const transcripcion = await transcribir(notasDeVoz[0]);
    if (!transcripcion) {
        msgLog.warn(`Nota de voz sin transcripción: el Duende no responde · ${whoWhere(message)}`);
        return null;
    }
    return [userText, transcripcion].filter(Boolean).join(" ");
}

/** Aplica una orden de callar o despertar en el texto, si va dirigida al Duende en un canal suyo. */
async function atenderOrdenDeSilencio(client, message, textoEscrito) {
    if (!canalDelDuende(message)) return false;
    const mencionado = !!client?.user && !!message.mentions?.has?.(client.user.id);
    const orden = silencio.interpretarOrden(textoEscrito || "", { mencionado });
    if (!orden) return false;
    if (orden.accion === "callar") {
        const r = silencio.silenciar(message.channelId, orden.minutos);
        await enviarAlMensaje(message, silencio.textoCallado(r.hasta), { citar: true });
        msgLog.info(`Duende callado en ${message.channelId} hasta ${new Date(r.hasta).toISOString()} · ${whoWhere(message)}`);
        return true;
    }
    if (!silencio.estaSilenciado(message.channelId)) return false;
    silencio.levantar(message.channelId);
    await enviarAlMensaje(message, silencio.TEXTO_HABLAR, { citar: true });
    msgLog.info(`Duende despierta en ${message.channelId} · ${whoWhere(message)}`);
    return true;
}

/** Un mensaje de texto que puede ser para el Duende: decide si responde, y cómo. */
async function atenderComoDuende(client, message, textoEscrito, imageAttachmentsRaw, notasDeVoz = []) {
    try {
        if (await atenderOrdenDeSilencio(client, message, textoEscrito)) return;
        if (silencio.estaSilenciado(message.channelId)) return;
        const userText = await textoConNotasDeVoz(message, textoEscrito, notasDeVoz);
        if (userText === null) return;
        if (!debeContestar(client, message, userText)) return;
        if (isLowEffortMessage(userText)) return reaccionarBajoEsfuerzo(message);

        const imageAttachments = await descargarImagenes(imageAttachmentsRaw, MAX_IMAGENES);
        const cita = await leerCita(message, {
            botId: client.user?.id,
            imagenesMax: MAX_IMAGENES - imageAttachments.length,
        });
        const imagenesIA = [...imageAttachments, ...(cita?.imagenes || []).map((img) => ({ ...img, deCita: true }))];
        const effectiveText = userText || (imagenesIA.length ? "(el usuario ha compartido una imagen sin texto)" : "");

        // Sin await a propósito (no hace falta esperar al "escribiendo..."), pero con catch:
        // si falta el permiso, antes acababa como unhandledRejection.
        message.channel.sendTyping().catch((e) => msgLog.warn(`sendTyping falló en ${message.channelId}: ${e.message}`));
        const estado = { respondido: false };
        const fakeInteraction = interaccionDeMensaje(message, {
            effectiveText,
            imageAttachments: imagenesIA,
            cita,
            estado,
        });
        fakeInteraction.dirigido = leHablan(client, message, userText);
        fakeInteraction.callar = () => {
            estado.callado = true;
        };
        const t0 = Date.now();
        await duendeCommand.hablar(client, fakeInteraction);
        if (estado.callado) return msgLog.info(`Duende se calla (nadie le hablaba y no pudo responder) · ${whoWhere(message)}`);
        if (!estado.respondido) {
            await enviarAlMensaje(message, "⚠️ No he podido responder ahora mismo. Prueba otra vez en unos segundos.", {
                citar: true,
            });
            msgLog.warn(`Duende no envió respuesta visible; fallback aplicado · ${whoWhere(message)}`);
        }
        msgLog.info(
            `Duende respondió a "${cut(userText, 120)}"${imageAttachments.length ? ` (+${imageAttachments.length} imagen)` : ""} · ${whoWhere(message)} · ${Date.now() - t0} ms`,
        );
    } catch (error) {
        msgLog.error(`Error respondiendo como Duende · ${whoWhere(message)}`, error);
        if (!leHablan(client, message, textoEscrito || "")) return;
        try {
            await enviarAlMensaje(message, "Hubo un error al procesar tu solicitud. Intenta de nuevo más tarde.", {
                citar: true,
            });
        } catch (e) {
            msgLog.debug(`Tampoco se pudo enviar el mensaje de error: ${e.message}`);
        }
    }
}

function registrarMensajes(client) {
    // 👎 Reaccionar a una respuesta del Duende la borra (#669); va aparte del mensajeCreate.
    registrarReaccionesDuende(client);
    // Manejo de mensajes de texto
    client.on("messageCreate", async (message) => {
        if (message.author.bot) return;
        if (isDuplicateMessage(message.id)) {
            msgLog.info(`Mensaje duplicado ignorado (id ${message.id}) de ${message.author.tag}`);
            return;
        }

        // 📊 Mensajes del servidor por día, para las estadísticas del panel admin (#538).
        try {
            if (message.guildId) require("../systems/estadisticas").contar(message.guildId, "mensajes");
        } catch (e) {
            msgLog.warn(`No se pudo contar el mensaje para las estadísticas: ${e.message}`);
        }

        const tXp = performance.now();
        try {
            const xp = await xpSystem.handleMessageXp(message);
            if (xp) await require("../discord/envios/xp").procesarResultadoXp(xp.guild, xp.member, xp.resultado);
        } catch (e) {
            msgLog.error(`Error dando XP por mensaje · ${whoWhere(message)}`, e);
        }
        latencias.registrar("mensaje", "xp", performance.now() - tXp);

        // 🧠 Recuerdos automáticos del Duende (#15): mira la conversación en segundo plano; no bloquea nada.
        const tRecuerdos = performance.now();
        try {
            require("../discord/envios/recuerdos").observar(message);
        } catch (e) {
            msgLog.error(`Error mirando la conversación para los recuerdos del Duende · ${whoWhere(message)}`, e);
        }
        latencias.registrar("mensaje", "recuerdos", performance.now() - tRecuerdos);

        const userText = message.content.trim();
        const imageAttachmentsRaw = message.attachments
            ? [...message.attachments.values()].filter((a) => (a.contentType || "").startsWith("image/"))
            : [];

        // Las notas de voz y los audios cortos (#376): se transcriben y el Duende contesta al texto.
        const notasDeVoz = message.attachments
            ? [...message.attachments.values()].filter((a) => notaDeVoz.esAudio(a) && notaDeVoz.cabe(a))
            : [];

        // Evitar procesar mensajes que sean comandos (slash o que empiecen por /).
        // Un mensaje vacío solo se descarta si tampoco trae una imagen adjunta ni una nota de voz.
        if (userText.startsWith("/")) return;
        if (!userText && imageAttachmentsRaw.length === 0 && notasDeVoz.length === 0) return;

        await latencias.medir("mensaje", "duende", () => atenderComoDuende(client, message, userText, imageAttachmentsRaw, notasDeVoz));
    });
}

/** Cuántos ids de mensaje se recuerdan ahora (los de la ventana de 5 minutos). */
const tamanoDedupe = () => recentlyProcessedMessageIds.size;
/** Cuántas ventanas de conversación activa hay en memoria ahora (las caducadas se limpian al consultar). */
const tamanoVentanasActivas = () => duendeActiveChannels.size;

module.exports = {
    isDuplicateMessage,
    isLowEffortMessage,
    registrarMensajes,
    textoConNotasDeVoz,
    tamanoDedupe,
    tamanoVentanasActivas,
    MESSAGE_DEDUPE_WINDOW_MS,
    DUENDE_ACTIVE_WINDOW_MS,
};
