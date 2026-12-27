// Respuestas efímeras (solo las ve quien las pidió). Acepta un texto o un payload (content, embeds, components...).
const { MessageFlags } = require("discord.js");
const perfilPrivado = require("../systems/perfilPrivado");
const { createLogger } = require("../core/logger");

const log = createLogger("Respuestas");

/** Responde sin romper si la interacción ya caducó o ya se respondió; lo registra en debug. */
async function replySafe(interaction, payload) {
    try {
        if (typeof interaction.isRepliable === "function" && !interaction.isRepliable()) return;
        if (interaction.deferred || interaction.replied) await interaction.followUp(payload);
        else await interaction.reply(payload);
    } catch (e) {
        log.debug(`No se pudo responder a la interacción ${interaction.id}: ${e.message}`);
    }
}

function efimero(payload) {
    const datos = typeof payload === "string" ? { content: payload } : payload || {};
    const flags = typeof datos.flags === "number" ? datos.flags : Number(datos.flags?.bitfield) || 0;
    return { ...datos, flags: flags | MessageFlags.Ephemeral };
}

// Marca de una respuesta que tiene que ser pública a propósito aunque salga de un perfil privado (charla del Duende,
// sesión de cine, reto, mesa de juego, panel compartido...). Va como símbolo no enumerable: Discord no lo ve.
const RESPUESTA_PUBLICA = Symbol.for("elduende.respuestaPublica");

/** Devuelve el payload marcado como público a propósito. */
function publico(payload) {
    const datos = typeof payload === "string" ? { content: payload } : { ...(payload || {}) };
    Object.defineProperty(datos, RESPUESTA_PUBLICA, { value: true });
    return datos;
}

function esPublico(payload) {
    return Boolean(payload && typeof payload === "object" && payload[RESPUESTA_PUBLICA]);
}

/** `payload` (texto u opciones) con el flag de efímero, conservando los flags que ya tuviera. */
function conEfimero(payload) {
    if (typeof payload === "string") return { content: payload, flags: MessageFlags.Ephemeral };
    const datos = { ...(payload || {}) };
    const flags = typeof datos.flags === "number" ? datos.flags : Number(datos.flags?.bitfield) || 0;
    datos.flags = flags | MessageFlags.Ephemeral;
    return datos;
}

/** El id del mensaje que acaba de crear la interacción, si se puede obtener. */
async function idDeRespuesta(resultado, interaction) {
    const directo = resultado?.resource?.message?.id || resultado?.interaction?.responseMessageId;
    if (directo) return directo;
    if (resultado?.channelId && typeof resultado.id === "string") return resultado.id;
    if (typeof interaction.fetchReply === "function") {
        try {
            return (await interaction.fetchReply())?.id || null;
        } catch {
            return null;
        }
    }
    return null;
}

function recordarRespuestaPublica(interaction) {
    Object.defineProperty(interaction, "__respuestaPublica", { value: true, writable: true, configurable: true });
}

/**
 * Solo para componentes de mensajes abiertos con /perfil privado:sí: sus respuestas nuevas (reply, deferReply,
 * followUp) heredan el privado y el mensaje nuevo queda marcado para lo que se abra desde él. `publico(...)` se salta
 * la herencia para lo que es público por naturaleza. El resto de mensajes no se toca.
 */
function protegerPerfilPrivado(interaction) {
    if (!interaction || interaction.__perfilPrivado) return interaction;
    if (!perfilPrivado.esDePerfilPrivado(interaction.message?.id)) return interaction;

    const reply = typeof interaction.reply === "function" ? interaction.reply : null;
    const deferReply = typeof interaction.deferReply === "function" ? interaction.deferReply : null;
    const followUp = typeof interaction.followUp === "function" ? interaction.followUp : null;
    if (reply) {
        interaction.reply = async function (payload) {
            if (esPublico(payload)) {
                recordarRespuestaPublica(this);
                return reply.call(this, { ...payload });
            }
            const resultado = await reply.call(this, { ...conEfimero(payload), withResponse: true });
            const id = await idDeRespuesta(resultado, this);
            if (id) perfilPrivado.marcar(id);
            return resultado;
        };
    }
    if (deferReply) {
        interaction.deferReply = async function (opciones) {
            if (esPublico(opciones)) {
                recordarRespuestaPublica(this);
                return deferReply.call(this, { ...opciones });
            }
            const resultado = await deferReply.call(this, { ...conEfimero(opciones), withResponse: true });
            const id = await idDeRespuesta(resultado, this);
            if (id) perfilPrivado.marcar(id);
            return resultado;
        };
    }
    if (followUp) {
        interaction.followUp = async function (payload) {
            if (esPublico(payload) || this.__respuestaPublica) {
                if (esPublico(payload)) recordarRespuestaPublica(this);
                return followUp.call(this, esPublico(payload) ? { ...payload } : payload);
            }
            const resultado = await followUp.call(this, conEfimero(payload));
            if (resultado?.id) perfilPrivado.marcar(resultado.id);
            return resultado;
        };
    }
    Object.defineProperty(interaction, "__perfilPrivado", { value: true });
    return interaction;
}

module.exports = { efimero, publico, conEfimero, protegerPerfilPrivado, replySafe };
