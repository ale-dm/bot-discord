// 💬 Estado de la conversación de voz por servidor (#713): la misma información para la conversación gratis por
// turnos y la conversación en directo (modo, quién la abrió, canal y cuándo empezó). Es el ocupante «conversacion»
// del audio, así que ambos modos bloquean /voz, sonidos y lecturas mientras duran.
const ocupacion = require("./ocupacion");
const { createLogger } = require("../core/logger");

const log = createLogger("ConversaciónVoz");

const conversaciones = new Map(); // guildId -> { guildId, modo, canalId, abiertaPor, ... }

const AVISO_SOLO_OPENER = "⛔ Solo quien abrió la conversación o un admin puede colgarla.";
const SIN_MENCIONES = { parse: [] };
// Antelación del aviso público de que queda poco para el tope de duración (#717).
const AVISO_TOPE_MS = 2 * 60 * 1000;

const clave = (guildId) => String(guildId);

/** Nombre de una persona listo para un aviso: sin menciones ni markdown, y nunca vacío. */
function nombreSeguro(valor) {
    return (
        String(valor ?? "")
            .replace(/<@!?\d+>|<@&\d+>|<#\d+>/g, "")
            .replace(/(^|[^\w])@(everyone|here)\b/gi, "$1")
            .replace(/[*_~`|>]/g, "")
            .trim() || "alguien"
    );
}

/** Envía un aviso al canal de texto sin notificar a nadie; si no se puede, lo registra y no rompe nada. */
function avisarEnCanal(canal, contenido) {
    if (!canal || typeof canal.send !== "function") return Promise.resolve(false);
    if (typeof canal.isTextBased === "function" && !canal.isTextBased()) return Promise.resolve(false);
    try {
        return Promise.resolve(canal.send({ content: contenido, allowedMentions: SIN_MENCIONES }))
            .then(() => true)
            .catch((e) => {
                log.debug(`No se pudo avisar en el canal de texto: ${e.message}`);
                return false;
            });
    } catch (e) {
        log.debug(`No se pudo avisar en el canal de texto: ${e.message}`);
        return Promise.resolve(false);
    }
}

/** Texto público del inicio de la conversación gratis por turnos, con la persona a la que escucha y la personalidad si se eligió. */
function textoInicioGratis(usuarioNombre, personalidad = null) {
    const deQuien = personalidad ? ` 🎭 Personalidad: **${nombreSeguro(personalidad.title || personalidad.id)}**.` : "";
    return `💬 Conversación por turnos empezada: escucho a **${nombreSeguro(usuarioNombre)}** en su próxima intervención de voz.${deQuien} Púlsame 📞 Colgar en /voz para terminarla (corta tras 5 min sin hablar y a los 30 min como máximo).`;
}

/** Texto público del fin de la conversación, con el motivo si lo hay. */
function textoFin(modo, motivo) {
    const clase = modo === "directo" ? "en directo" : "por turnos";
    return `🔴 Conversación ${clase} terminada${motivo ? ` (${motivo})` : ""}.`;
}

/** Texto público del aviso de que queda poco para el tope de duración (#717). */
function textoAvisoPocoTiempo(modo) {
    const clase = modo === "directo" ? "en directo" : "por turnos";
    const minutos = Math.round(AVISO_TOPE_MS / 60000);
    return `⏳ A la conversación ${clase} le quedan ${minutos} minutos antes de cortarse por el tope de duración.`;
}

function registrar(guildId, datos = {}) {
    if (guildId === undefined || guildId === null) return null;
    const info = {
        ...datos,
        guildId: clave(guildId),
        modo: datos.modo || "gratis",
        canalId: datos.canalId ?? null,
        abiertaPor: datos.abiertaPor ?? null,
        abiertaPorNombre: datos.abiertaPorNombre ?? null,
        iniciadaEn: datos.iniciadaEn ?? Date.now(),
        ultimaActividad: datos.ultimaActividad ?? Date.now(),
    };
    conversaciones.set(info.guildId, info);
    return info;
}

function obtener(guildId) {
    return conversaciones.get(clave(guildId)) || null;
}

function hayConversacionActiva(guildId) {
    return conversaciones.has(clave(guildId));
}

function marcarActividad(guildId, cuando = Date.now()) {
    const info = obtener(guildId);
    if (info) info.ultimaActividad = cuando;
    return info;
}

/** ¿La conversación activa (si la hay) es la gratis por turnos? Sin estado conocido, se deja pasar al llamador que lo comprueba. */
function esGratis(guildId) {
    const info = obtener(guildId);
    return !info || info.modo === "gratis";
}

function cerrar(guildId) {
    return conversaciones.delete(clave(guildId));
}

/**
 * ¿Puede `userId` colgar la conversación activa? Quien la abrió o un admin. Sin `abiertaPor` conocido, solo un admin.
 * `porVozGratis`: en la conversación gratis, la persona a la que escucha puede pedir por voz que la cuelgue como hasta ahora.
 */
function puedeColgar(guildId, userId, { esAdmin = false, porVozGratis = false } = {}) {
    if (esAdmin) return true;
    const info = obtener(guildId);
    if (!info || userId === null || userId === undefined) return false;
    if (info.abiertaPor !== null && info.abiertaPor !== undefined && String(info.abiertaPor) === String(userId)) return true;
    if (porVozGratis && info.modo === "gratis" && info.escuchaA != null && String(info.escuchaA) === String(userId)) return true;
    return false;
}

ocupacion.registrar("conversacion", hayConversacionActiva, ocupacion.REINTENTO_LARGO_MS);

/** Solo para tests. */
function _reiniciar() {
    conversaciones.clear();
}

module.exports = {
    AVISO_SOLO_OPENER,
    AVISO_TOPE_MS,
    nombreSeguro,
    avisarEnCanal,
    textoInicioGratis,
    textoFin,
    textoAvisoPocoTiempo,
    registrar,
    obtener,
    hayConversacionActiva,
    marcarActividad,
    esGratis,
    cerrar,
    puedeColgar,
    _reiniciar,
};
