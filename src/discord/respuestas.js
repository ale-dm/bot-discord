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

/** Un aviso rápido en privado y sin menciones. */
const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

/**
 * Pinta `payload` editando el mensaje de la interacción si viene de uno, o contesta en privado (`privado`, o el mismo
 * payload). Los dos pueden ser funciones para construirlos solo cuando toca. Con `estricto`, un `isFromMessage()`
 * que devuelve `false` contesta en privado (y sin la función edita); sin él, solo edita si es verdadero.
 */
async function responderAlOrigen(interaction, payload, { privado = payload, estricto = false } = {}) {
    const viene = estricto ? interaction.isFromMessage?.() !== false : Boolean(interaction.isFromMessage?.());
    const construir = async (valor) => (typeof valor === "function" ? await valor() : valor);
    if (viene) return interaction.update(await construir(payload));
    const respuesta = await construir(privado);
    const datos = typeof respuesta === "string" ? { content: respuesta } : respuesta || {};
    return interaction.reply({ ...datos, flags: MessageFlags.Ephemeral });
}

function numeroFlags(flags) {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    if (typeof flags?.has === "function") return flags.has(MessageFlags.Ephemeral) ? MessageFlags.Ephemeral : 0;
    return Number(flags?.bitfield) || 0;
}

/** Si el mensaje desde el que se pulsa solo lo ve quien lo pidió (efímero o abierto desde /perfil privado:sí). */
function esMensajePrivado(interaction) {
    const flags = interaction?.message?.flags;
    if (flags !== undefined && flags !== null && (numeroFlags(flags) & MessageFlags.Ephemeral) === MessageFlags.Ephemeral) return true;
    return perfilPrivado.esDePerfilPrivado(interaction?.message?.id);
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

/** El id de quien abrió el mensaje desde el que se pulsa (la metadata de la interacción), o null si no consta. */
function duenoDelMensaje(interaction) {
    return interaction?.message?.interaction?.user?.id || interaction?.message?.interactionMetadata?.user?.id || null;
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

/** Quita el flag de efímero de un payload (para editReply tras un deferReply efímero). */
function sinEfimero(payload) {
    if (!payload || typeof payload !== "object" || payload.flags === undefined) return payload;
    const flags = typeof payload.flags === "number" ? payload.flags : Number(payload.flags?.bitfield) || 0;
    if (!(flags & MessageFlags.Ephemeral)) return payload;
    const nuevos = flags & ~MessageFlags.Ephemeral;
    if (!nuevos) {
        const { flags: _flags, ...resto } = payload;
        return resto;
    }
    return { ...payload, flags: nuevos };
}

/** Difiere la respuesta inicial si la interacción tiene los métodos necesarios. Devuelve si se difirió. */
async function diferir(interaction, metodo, opciones, { log: logger, etiqueta = "la respuesta" } = {}) {
    if (!interaction || typeof interaction[metodo] !== "function") return false;
    if (metodo === "deferReply" && typeof interaction.editReply !== "function") return false;
    try {
        if (opciones === undefined) await interaction[metodo]();
        else await interaction[metodo](opciones);
        return true;
    } catch (e) {
        logger?.warn?.(`No se pudo diferir ${etiqueta}: ${e.message}`);
        return false;
    }
}

// Marca una interacción cuyo diferido es una edición del panel (deferUpdate o la interacción falsa del panel): borrarlo
// eliminaría el mensaje del jugador.
const DIFERIDO_UPDATE = Symbol.for("elduende.diferidoUpdate");

/** Marca una interacción cuyo defer es en realidad un deferUpdate para que nunca se borre su mensaje. */
function marcarDiferidoUpdate(interaction) {
    if (!interaction || typeof interaction !== "object") return interaction;
    try {
        Object.defineProperty(interaction, DIFERIDO_UPDATE, { value: true, configurable: true });
    } catch {
        // Interacción no extensible: se queda sin la marca.
    }
    return interaction;
}

function esDiferidoUpdate(interaction, metodo) {
    return metodo === "deferUpdate" || Boolean(interaction && interaction[DIFERIDO_UPDATE]);
}

/**
 * Responde en privado aunque la interacción ya se haya diferido: con deferUpdate va como followUp efímero; con
 * deferReply se borra la respuesta diferida y se manda el aviso efímero. Sin diferir, es un reply privado normal.
 * Si Discord tampoco responde al borrar o al avisar, lo registra y no rompe (#1059).
 */
async function avisoPrivado(interaction, payload, { diferido = false, metodo = "deferReply", log: logger } = {}) {
    const privado = conEfimero(payload);
    if (!diferido) {
        try {
            return await interaction.reply(privado);
        } catch (e) {
            logger?.debug?.(`No se pudo avisar en privado: ${e.message}`);
            return null;
        }
    }
    if (!esDiferidoUpdate(interaction, metodo) && typeof interaction.deleteReply === "function") {
        try {
            await interaction.deleteReply();
        } catch (e) {
            logger?.warn?.(`No se pudo borrar la respuesta diferida: ${e.message}`);
        }
    }
    if (typeof interaction.followUp === "function") {
        try {
            return await interaction.followUp(privado);
        } catch (e) {
            logger?.warn?.(`No se pudo avisar en privado: ${e.message}`);
            return null;
        }
    }
    try {
        return await interaction.editReply(privado);
    } catch (e) {
        logger?.warn?.(`No se pudo editar la respuesta diferida: ${e.message}`);
        return null;
    }
}

module.exports = {
    efimero,
    duenoDelMensaje,
    avisoRapido,
    responderAlOrigen,
    esMensajePrivado,
    publico,
    conEfimero,
    sinEfimero,
    diferir,
    avisoPrivado,
    marcarDiferidoUpdate,
    protegerPerfilPrivado,
    replySafe,
};
