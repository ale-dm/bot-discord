// 🚪 Sonido de entrada (#636): cada persona elige uno y suena cuando entra al canal en el que ya está el bot (/voz o
// guardia). El bot nunca entra por esto. El silencio, los roles del sonido y la cola son los de siempre.
const sonidos = require("../sonidos");
const ajustes = require("./ajustes");
const { createLogger } = require("../../core/logger");
const { COOLDOWN_MS, crear } = require("./sonidoPersona");

const log = createLogger("Sonidos");

// Quien entra tarda un momento en oír el canal.
const ESPERA_MS = 1000;

const { actual, elegir, quitar, presenciaEn, pasarCooldown, reiniciar } = crear("sonido_entrada");

/**
 * Al cambiar el estado de voz de alguien: si acaba de entrar (o de moverse) al canal del bot, suena su sonido.
 * @returns {Promise<boolean>} si ha sonado
 */
async function alEntrar(antes, despues, deps = {}) {
    const { channelId: canalId, member: miembro } = despues;
    // Silenciarse o compartir pantalla también cambia el estado, pero no de canal.
    if (!canalId || canalId === antes.channelId || !miembro || miembro.user.bot) return false;
    const guildId = String(despues.guild.id);
    if (!presenciaEn(guildId, canalId, deps)) return false;
    const sonido = actual(guildId, miembro.id);
    if (!sonido || !ajustes.puedeUsar(sonido.id, miembro).ok) return false;

    if (!pasarCooldown(guildId, miembro.id, deps)) return false;

    await (deps.esperar || ((ms) => new Promise((r) => setTimeout(r, ms))))(ESPERA_MS);
    const presente = presenciaEn(guildId, canalId, deps);
    if (!presente) return false;
    // No cuenta para «Más usados»: no lo ha pulsado nadie.
    const r = await (deps.reproducir || sonidos.reproducir)(guildId, despues.channel, sonido, { presencia: presente, sinContar: true });
    if (!r.ok) log.debug(`Sonido de entrada de ${miembro.id} en ${guildId}: ${r.motivo}`);
    return r.ok;
}

const _reiniciar = reiniciar;

module.exports = { COOLDOWN_MS, actual, elegir, quitar, alEntrar, _reiniciar };
