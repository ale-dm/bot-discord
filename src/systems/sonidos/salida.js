// 🚪 Sonido de salida (#854): cada persona elige uno y suena cuando sale (o se cambia de canal) desde el canal de voz
// en el que está el bot. El bot nunca entra por esto. Discord no distingue una salida voluntaria de una expulsión o una
// caída de red en el evento de voz: suena en cualquier salida de ese canal, pero no al silenciarse ni ensordecerse.
const db = require("../../core/db");
const sonidos = require("../sonidos");
const presencia = require("../presencia");
const ajustes = require("./ajustes");
const { createLogger } = require("../../core/logger");

const log = createLogger("Sonidos");

// Entre dos salidas de la misma persona, para que moverse de un canal a otro no lo repita sin parar.
const COOLDOWN_MS = 5 * 60 * 1000;

const ultimas = new Map(); // `${guildId}:${userId}` -> ms de la última salida que sonó

/** El sonido de salida de esa persona, o null. */
function actual(guildId, userId) {
    const fila = db.prepare("SELECT sonidoId FROM sonido_salida WHERE guildId = ? AND userId = ?").get(String(guildId), String(userId));
    return fila ? sonidos.obtener(guildId, fila.sonidoId) : null;
}

function elegir(guildId, userId, sonidoId) {
    db.prepare(
        "INSERT INTO sonido_salida (guildId, userId, sonidoId) VALUES (?, ?, ?) ON CONFLICT (guildId, userId) DO UPDATE SET sonidoId = excluded.sonidoId",
    ).run(String(guildId), String(userId), Number(sonidoId));
}

function quitar(guildId, userId) {
    db.prepare("DELETE FROM sonido_salida WHERE guildId = ? AND userId = ?").run(String(guildId), String(userId));
}

/** La presencia del bot si está justo en ese canal, o null. */
const presenciaEn = (guildId, canalId, deps) => {
    const p = (deps.presencia || presencia.actual)(guildId);
    return p && p.canalId === canalId ? p : null;
};

/**
 * Al cambiar el estado de voz de alguien: si deja el canal en el que estaba el bot (saliendo o cambiándose a otro),
 * suena su sonido de salida en ese canal.
 * @returns {Promise<boolean>} si ha sonado
 */
async function alSalir(antes, despues, deps = {}) {
    const canalDejado = antes?.channelId;
    const miembro = despues?.member || antes?.member;
    // Silenciarse o ensordecerse también cambia el estado, pero no de canal.
    if (!canalDejado || canalDejado === despues?.channelId || !miembro || miembro.user?.bot) return false;
    const guildId = String((despues?.guild || antes?.guild)?.id);
    const presente = presenciaEn(guildId, canalDejado, deps);
    if (!presente) return false;
    const sonido = actual(guildId, miembro.id);
    if (!sonido || !ajustes.puedeUsar(sonido.id, miembro).ok) return false;

    const clave = `${guildId}:${miembro.id}`;
    const ahora = deps.ahora ?? Date.now();
    if (ahora - (ultimas.get(clave) ?? -COOLDOWN_MS) < COOLDOWN_MS) return false;
    ultimas.set(clave, ahora);

    // No cuenta para «Más usados»: no lo ha pulsado nadie.
    const r = await (deps.reproducir || sonidos.reproducir)(guildId, antes.channel, sonido, { presencia: presente, sinContar: true });
    if (!r.ok) log.debug(`Sonido de salida de ${miembro.id} en ${guildId}: ${r.motivo}`);
    return r.ok;
}

const _reiniciar = () => ultimas.clear();

module.exports = { COOLDOWN_MS, actual, elegir, quitar, alSalir, _reiniciar };
