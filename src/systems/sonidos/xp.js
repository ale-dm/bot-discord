// ✨ XP por usar sonidos: a quien lo pide (si hay alguien más en el canal que lo oiga) y algo para quien subió el sonido.
const guildSettings = require("../guildSettings");
const xpSystem = require("../xpSystem");
const pase = require("../pase/pase");
const { tieneRolIgnorado } = require("../xp/config");

const ultimos = new Map(); // `${guildId}:${userId}` -> ms del último sonido que le dio XP

/** ¿Está en el canal de voz donde suena, con al menos otra persona? */
function acompanado(guild, member) {
    const canal = member?.voice?.channel;
    if (!canal) return false;
    const delBot = guild.members.me?.voice?.channelId;
    if (delBot && delBot !== canal.id) return false;
    return canal.members.filter((m) => !m.user?.bot).size >= 2;
}

/**
 * Da la XP de un sonido que ha empezado a sonar. `autorId` es quien subió el sonido (si es del panel).
 * @returns {Promise<Array<{ member: object, resultado: object }>>} para anunciar las subidas de nivel
 */
async function premiar(guild, member, { autorId = null } = {}, { ahora = Date.now() } = {}) {
    if (!guild || !acompanado(guild, member) || tieneRolIgnorado(guild.id, member)) return [];
    const cfg = guildSettings.getSettings(guild.id).sonidos;
    const clave = `${guild.id}:${member.id}`;
    if (ahora - (ultimos.get(clave) ?? -Infinity) < cfg.xp_espera_seg * 1000) return [];
    ultimos.set(clave, ahora);

    const premios = [];
    if (cfg.xp > 0) premios.push({ member, resultado: await xpSystem.addXp(guild, member, cfg.xp) });
    pase.registrarSeguro(guild.id, member.id, "sonido");
    if (autorId && autorId !== member.id && cfg.xp_autor > 0) {
        const autor = await guild.members.fetch(autorId).catch(() => null);
        if (autor && !autor.user?.bot && !tieneRolIgnorado(guild.id, autor)) {
            premios.push({ member: autor, resultado: await xpSystem.addXp(guild, autor, cfg.xp_autor) });
        }
    }
    return premios;
}

/** Solo para tests. */
const _reiniciar = () => ultimos.clear();

module.exports = { premiar, acompanado, _reiniciar };
