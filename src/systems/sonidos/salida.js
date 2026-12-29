// 🚪 Sonido de salida (#854): cada persona elige uno y suena cuando sale (o se cambia de canal) desde el canal de voz
// en el que está el bot. El bot nunca entra por esto. Discord no distingue una salida voluntaria de una expulsión o una
// caída de red en el evento de voz: suena en cualquier salida de ese canal, pero no al silenciarse ni ensordecerse.
const sonidos = require("../sonidos");
const ajustes = require("./ajustes");
const { createLogger } = require("../../core/logger");
const { COOLDOWN_MS, crear } = require("./sonidoPersona");

const log = createLogger("Sonidos");

const { actual, elegir, quitar, presenciaEn, pasarCooldown, reiniciar } = crear("sonido_salida");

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

    if (!pasarCooldown(guildId, miembro.id, deps)) return false;

    // No cuenta para «Más usados»: no lo ha pulsado nadie.
    const r = await (deps.reproducir || sonidos.reproducir)(guildId, antes.channel, sonido, { presencia: presente, sinContar: true });
    if (!r.ok) log.debug(`Sonido de salida de ${miembro.id} en ${guildId}: ${r.motivo}`);
    return r.ok;
}

const _reiniciar = reiniciar;

module.exports = { COOLDOWN_MS, actual, elegir, quitar, alSalir, _reiniciar };
