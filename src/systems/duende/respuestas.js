// 👎 Reacción a una respuesta del Duende (#669): pulsar 👎 en un mensaje de respuesta de chat lo borra (a quien la
// provocó o a un admin/moderador que gestione mensajes) y lo quita del historial. El registro de qué mensaje provocó
// quién vive en memoria, acotado y con caducidad: tras un reinicio las respuestas antiguas ya no se borran así.
const { createLogger } = require("../../core/logger");
const { tienePermiso } = require("../../core/permisos");
const memoria = require("./memoria");

const log = createLogger("Duende").child("Respuestas");

const EMOJI_BORRAR = "👎";
const CADUCIDAD_MS = 24 * 60 * 60 * 1000;
const MAX_GRUPOS = 1000;

let siguienteId = 0;
const grupos = new Map(); // id interno -> grupo de mensajes de una misma respuesta
const porMensaje = new Map(); // messageId -> grupo

function quitarGrupo(grupo) {
    for (const id of grupo.mensajes) {
        if (porMensaje.get(id) === grupo) porMensaje.delete(id);
    }
    grupos.delete(grupo.id);
}

/** Borra los grupos caducados y, si hiciera falta, los más viejos hasta el tope. */
function limpiar(ahora = Date.now()) {
    for (const grupo of [...grupos.values()]) {
        if (ahora - grupo.creado >= CADUCIDAD_MS) quitarGrupo(grupo);
    }
    while (grupos.size > MAX_GRUPOS) quitarGrupo(grupos.values().next().value);
}

const temporizador = setInterval(() => limpiar(), 60 * 1000);
temporizador.unref?.();

function idsDeMensajes(mensajes) {
    const ids = [];
    for (const m of mensajes || []) {
        const id = typeof m === "string" ? m : m?.id;
        if (typeof id === "string" && id && !ids.includes(id)) ids.push(id);
    }
    return ids;
}

/**
 * Apunta los mensajes de una respuesta del Duende como un grupo que se borra entero con 👎.
 * `duenoId` es quien la provocó (null en un mensaje espontáneo: ahí solo puede borrar un admin).
 * `historial` enlaza la entrada del historial de contexto para quitarla al borrar.
 */
function registrarRespuesta({ mensajes, canalId = null, guildId = null, duenoId = null, historial = null }, ahora = Date.now()) {
    limpiar(ahora);
    const ids = idsDeMensajes(mensajes);
    if (!ids.length) return null;
    const grupo = {
        id: ++siguienteId,
        mensajes: ids,
        canalId: canalId == null ? null : String(canalId),
        guildId: guildId == null ? null : String(guildId),
        duenoId: duenoId == null ? null : String(duenoId),
        creado: ahora,
        historial,
    };
    grupos.set(grupo.id, grupo);
    for (const id of ids) porMensaje.set(id, grupo);
    while (grupos.size > MAX_GRUPOS) quitarGrupo(grupos.values().next().value);
    return grupo;
}

/** ¿Puede esta persona borrar la respuesta? Quien la provocó, o un admin/moderador con Gestionar mensajes. */
async function autorizado(grupo, user, reaccion, client) {
    if (grupo.duenoId && grupo.duenoId === String(user.id)) return true;
    const guild = reaccion?.message?.guild || (grupo.guildId && client?.guilds?.cache?.get?.(grupo.guildId)) || null;
    if (!guild?.members) return false;
    const member = guild.members.cache?.get?.(user.id) || (await guild.members.fetch?.(user.id).catch(() => null));
    if (!member) return false;
    return tienePermiso({ member }, "Administrator") || tienePermiso({ member }, "ManageMessages");
}

function reclamar(grupo) {
    if (grupos.get(grupo.id) !== grupo) return false;
    quitarGrupo(grupo);
    return true;
}

async function mensajeObjetivo(reaction) {
    const m = reaction?.message;
    if (!m) return null;
    if (!m.partial) return m;
    try {
        return (await m.fetch?.()) || m;
    } catch (e) {
        log.debug(`No se pudo leer el mensaje reaccionado ${m.id}: ${e.message}`);
        return m;
    }
}

const esMensajeYaBorrado = (e) => e?.code === 10008 || /unknown message/i.test(String(e?.message || ""));

async function borrarMensaje(msg, botId) {
    if (!msg || typeof msg.delete !== "function") return "omitido";
    if (botId && msg.author && msg.author.id !== botId) return "omitido";
    try {
        await msg.delete();
        return "borrado";
    } catch (e) {
        if (esMensajeYaBorrado(e)) return "yaNoExiste";
        log.warn(`No se pudo borrar un mensaje de respuesta del Duende (${msg.id}): ${e.message}`);
        return "error";
    }
}

async function buscarMensaje(canal, id) {
    if (!canal?.messages?.fetch) return null;
    try {
        return await canal.messages.fetch(id);
    } catch (e) {
        if (!esMensajeYaBorrado(e)) log.debug(`No se pudo recuperar el mensaje ${id} para borrarlo: ${e.message}`);
        return null;
    }
}

async function borrarGrupo(grupo, objetivo, reaction, botId) {
    const canal = objetivo?.channel || reaction?.message?.channel;
    const resultado = { borrados: 0, yaNoExiste: 0, errores: 0 };
    for (const id of grupo.mensajes) {
        const msg = id === objetivo?.id ? objetivo : await buscarMensaje(canal, id);
        if (!msg) {
            resultado.yaNoExiste++; // ya no estaba: no es un fallo de borrado
            continue;
        }
        const estado = await borrarMensaje(msg, botId);
        if (estado === "borrado") resultado.borrados++;
        else if (estado === "yaNoExiste") resultado.yaNoExiste++;
        else if (estado === "error") resultado.errores++;
    }
    return resultado;
}

function quitarHistorial(grupo) {
    if (!grupo.historial) return;
    try {
        memoria.quitarEntrada(grupo.historial.channelId, grupo.historial.entrada);
    } catch (e) {
        log.warn(`No se pudo quitar la respuesta borrada del historial: ${e.message}`);
    }
}

async function atenderReaccion(reaction, user, client, ahora = Date.now()) {
    if (!reaction || !user || user.bot) return false;
    let reaccion = reaction;
    if (reaccion.partial && !reaccion.emoji && typeof reaccion.fetch === "function") {
        reaccion = (await reaccion.fetch().catch(() => reaccion)) || reaccion;
    }
    if (reaccion.emoji?.name !== EMOJI_BORRAR) return false;
    limpiar(ahora);
    const grupo = porMensaje.get(reaccion.message?.id);
    if (!grupo) return false;
    if (!(await autorizado(grupo, user, reaccion, client))) return false;

    const objetivo = await mensajeObjetivo(reaccion);
    const botId = client?.user?.id || null;
    if (botId && objetivo?.author && objetivo.author.id !== botId) return false;
    if (grupo.canalId && reaccion.message?.channelId && grupo.canalId !== String(reaccion.message.channelId)) return false;
    if (!reclamar(grupo)) return false;

    const resultado = await borrarGrupo(grupo, objetivo, reaccion, botId);
    if (resultado.borrados > 0 || resultado.yaNoExiste > 0) quitarHistorial(grupo);
    log.info(`Respuesta del Duende borrada con ${EMOJI_BORRAR} por ${user.id} (${resultado.borrados} mensajes)`);
    return true;
}

/** Registra el evento de reacciones: solo altas de 👎 (quitarla no hace nada). */
function registrarReacciones(client) {
    if (!client?.on) return;
    client.on("messageReactionAdd", (reaction, user) => {
        atenderReaccion(reaction, user, client).catch((e) => log.error(`Error gestionando una reacción de respuesta: ${e.message}`));
    });
}

const tamano = () => grupos.size;

module.exports = {
    registrarRespuesta,
    atenderReaccion,
    registrarReacciones,
    limpiar,
    tamano,
    EMOJI_BORRAR,
    CADUCIDAD_MS,
    MAX_GRUPOS,
};
