// ⚖️ Comparar dos perfiles lado a lado: nivel, XP, voz, logros, economía y Plex. Cada columna respeta lo que esa
// persona haya ocultado a quien mira (economía y logros de Plex), sea quien sea quien compara.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, UserSelectMenuBuilder } = require("discord.js");
const xp = require("../../systems/xpSystem");
const dinero = require("../../systems/dinero");
const privacidad = require("../../systems/privacidadEconomia");
const achievements = require("../../systems/achievementsSystem");
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexResumen = require("../../systems/plexResumen");
const { fmtNumero } = require("../../core/formato");

const horas = (segundos) => (Number(segundos || 0) / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Lo que el perfil de `targetId` puede enseñar a `viewerId` (#683). */
function resumenVisible(guildId, viewerId, targetId) {
    const propio = String(viewerId) === String(targetId);
    const perfil = xp.getProfile(guildId, targetId);
    const opciones = plexTrofeos.opcionesPerfil(guildId, targetId, propio);
    const logros = achievements.getSummary(guildId, targetId, opciones);
    const vozMes = xp.getVozMes(guildId, targetId);
    const economia = privacidad.puedeVer(viewerId, targetId) ? dinero.cuenta(targetId) : null;

    let plex = null;
    if (!plexLinks.getLinkByDiscordId(guildId, targetId)) plex = { sinCuenta: true };
    else if (!propio && plexTrofeos.oculto(guildId, targetId)) plex = { oculto: true };
    else {
        const resumen = plexResumen.resumen(guildId, targetId);
        const lista = achievements.listUserAchievements(guildId, targetId, opciones).filter((a) => a.category === "plex");
        plex = {
            horas: resumen?.stats?.horas || 0,
            completados: lista.filter((a) => a.completed).length,
            total: lista.length,
        };
    }
    return { perfil, logros, vozMes, economia, plex };
}

function textoEconomia(economia) {
    if (!economia) return "🙈 Oculto";
    return `💵 ${fmtNumero(economia.efectivo)} · 🏦 ${fmtNumero(economia.banco)}`;
}

function textoPlex(plex) {
    if (!plex) return "—";
    if (plex.sinCuenta) return "Sin cuenta vinculada";
    if (plex.oculto) return "🙈 Oculto";
    return `${horas(plex.horas)} h · ${plex.completados}/${plex.total} logros`;
}

function lineasPersona(r) {
    const p = r.perfil;
    const titulo = p.title?.title ? ` · ${p.title.emoji || ""} ${p.title.title}` : "";
    const racha = p.streak >= 2 ? `🔥 ${p.streak} días` : "sin racha";
    return [
        `**Nivel ${p.nivel}**${titulo} · 🏆 #${p.rank}`,
        `✨ **${fmtNumero(p.xp_total)} XP** · ${fmtNumero(p.xp)}/${fmtNumero(p.xp_need)} para el siguiente`,
        `🎙️ **${horas(p.voz_segundos)} h** en voz · ${horas(r.vozMes.segundosDelMes)} h este mes`,
        `🏅 **${r.logros.completed}/${r.logros.total}** logros (${r.logros.completionPct} %)`,
        `💰 Economía: ${textoEconomia(r.economia)}`,
        `🍿 Plex: ${textoPlex(r.plex)}`,
        `🔥 Racha: ${racha}`,
    ].join("\n");
}

function botonComparar(ownerId, targetId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_comparar_${ownerId}_${targetId}`)
            .setLabel("⚖️ Comparar con otra persona")
            .setStyle(ButtonStyle.Secondary),
    );
}

/** El menú de usuario para elegir con quién comparar a `targetId` (solo lo usa quien abrió el panel). */
function menuElegir(ownerId, targetId) {
    return new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId(`perfil_compararsel_${ownerId}_${targetId}`)
            .setPlaceholder("Elige a la otra persona")
            .setMinValues(1)
            .setMaxValues(1),
    );
}

/** ⚖️ Perfil de `aId` frente a `bId`, con lo que cada uno deja ver a `viewerId` (#683). */
async function buildComparar(guild, viewerId, aId, bId) {
    const a = resumenVisible(guild.id, viewerId, aId);
    const b = resumenVisible(guild.id, viewerId, bId);
    const embed = new EmbedBuilder()
        .setTitle("⚖️ Perfiles lado a lado")
        .setColor(0x1abc9c)
        .setFooter({ text: "Cada columna respeta lo que esa persona haya ocultado." })
        .addFields(
            { name: `👤 <@${aId}>`, value: lineasPersona(a), inline: true },
            { name: `👤 <@${bId}>`, value: lineasPersona(b), inline: true },
        )
        .setTimestamp();
    return { content: "", embeds: [embed], components: [botonComparar(viewerId, aId)] };
}

module.exports = { buildComparar, menuElegir, resumenVisible, textoEconomia, textoPlex };
