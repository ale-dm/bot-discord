// 💬 Estado de la conversación de voz por servidor (#713): la misma información para la conversación gratis por
// turnos y la conversación en directo (modo, quién la abrió, canal y cuándo empezó). Es el ocupante «conversacion»
// del audio, así que ambos modos bloquean /voz, sonidos y lecturas mientras duran.
const ocupacion = require("./ocupacion");

const conversaciones = new Map(); // guildId -> { guildId, modo, canalId, abiertaPor, ... }

const AVISO_SOLO_OPENER = "⛔ Solo quien abrió la conversación o un admin puede colgarla.";

const clave = (guildId) => String(guildId);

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
    registrar,
    obtener,
    hayConversacionActiva,
    marcarActividad,
    esGratis,
    cerrar,
    puedeColgar,
    _reiniciar,
};
