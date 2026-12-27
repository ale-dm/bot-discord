// Embeds de perfil: la ficha de nivel de la pestaña 👤, la lista del top y el de recompensas de nivel.

const { EmbedBuilder } = require("discord.js");
const xp = require("../../systems/xpSystem");
const achievements = require("../../systems/achievementsSystem");
const vitrina = require("../../systems/logros/vitrina");
const eventos = require("../../systems/eventos");
const ventajas = require("../../systems/ventajas");
const { fmtNumero } = require("../../core/formato");
const { colorByLevel, progressBar } = require("./basicos");
const { asegurar } = require("../../systems/miembrosPresentes");

/** ⏳ A tu ritmo: días que faltan para el siguiente nivel según la XP de los últimos 7 días (#687). */
function campoRitmo(guildId, userId) {
    const e = xp.estimacionNivel(guildId, userId);
    if (!e) return { name: "⏳ A tu ritmo", value: "Sin actividad reciente de XP", inline: true };
    const dias = e.dias === 1 ? "1 día" : `${e.dias} días`;
    return { name: "⏳ A tu ritmo", value: `≈ ${dias} (${fmtNumero(Math.round(e.ritmo))} XP/día)`, inline: true };
}

/** ⭐ La vitrina de logros que cada persona eligió para enseñar; a los demás solo lo que dejan ver (#690). */
function campoVitrina(guildId, userId, propio) {
    const lista = vitrina.visibles(guildId, userId, propio);
    if (!lista.length) return null;
    return {
        name: "⭐ Vitrina",
        value: lista
            .map((a) => `🏅 **${a.name}**`)
            .join("\n")
            .slice(0, 1024),
        inline: false,
    };
}

/** 📈 La XP de los últimos 30 días en barras, con el aviso de desde cuándo hay datos si son pocos (#685). */
function campoEvolucionXp(guildId, userId) {
    const e = xp.evolucionXp(guildId, userId);
    if (e.sinDatos) return { name: "📈 XP · últimos 30 días", value: "Todavía sin historial de XP diaria.", inline: false };
    const lineas = [`\`${e.barras}\``];
    lineas.push(e.total > 0 ? `Total **${fmtNumero(e.total)}** XP · media **${fmtNumero(e.media)}** XP/día` : "Sin XP en estos 30 días.");
    if (e.parcial) {
        lineas.push(
            `⚠️ Pocos días de datos: desde el ${e.desde.slice(8, 10)}/${e.desde.slice(5, 7)} (${e.diasConDatos} de ${e.totalDias} días).`,
        );
    }
    return { name: "📈 XP · últimos 30 días", value: lineas.join("\n"), inline: false };
}

/** 🎁 Las ventajas del bot que da el nivel (#789). */
function campoVentajas(guildId, userId) {
    const { activas, siguiente } = ventajas.resumen(guildId, userId);
    const lineas = activas.length ? activas.map((a) => `• ${a}`) : ["Todavía ninguna."];
    if (siguiente.length) lineas.push(`**En el nivel ${siguiente[0].nivel}:** ${siguiente.map((s) => s.texto).join(" · ")}`);
    return { name: "🎁 Ventajas en el bot", value: lineas.join("\n"), inline: false };
}

/** 🎙️ Voz: total histórico y del mes; si el mes empezó a contarse a mitad, dice desde qué día (#686). */
function textoVoz(guildId, userId, profile) {
    const horas = (segundos) => (segundos / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const mes = xp.getVozMes(guildId, userId);
    const desde = mes.desde || mes.dia;
    const parcial = desde.startsWith(mes.dia.slice(0, 7)) && !desde.endsWith("-01");
    const aviso = parcial ? ` (desde el ${desde.slice(8, 10)}/${desde.slice(5, 7)})` : "";
    return `${horas(profile.voz_segundos || 0)} h · ${horas(mes.segundosDelMes)} h este mes${aviso}`;
}

async function buildProfileEmbed(guild, userId, opcionesLogros = {}, propio = false) {
    const presentes = await asegurar(guild);
    const profile = xp.getProfile(guild.id, userId, presentes);
    const member = guild.members.cache.get(userId) || (await guild.members.fetch(userId).catch(() => null));
    const username = member?.user?.username || member?.user?.tag || `<@${userId}>`;
    const avatarUrl = member?.user?.displayAvatarURL({ size: 256, extension: "png" }) || null;
    const bannerColor = member?.user?.accentColor || null;

    const rewards = xp.getRewards(guild.id);
    const nextReward = rewards.find((r) => r.nivel > profile.nivel);
    const summary = achievements.getSummary(guild.id, userId, opcionesLogros);
    const currentTitle = profile.title || { title: "SIN RANGO", emoji: "▫️" };
    const xpPct = profile.xp_need > 0 ? Math.floor((profile.xp / profile.xp_need) * 100) : 0;
    const history = xp.getLevelHistory(guild.id, userId, 4);
    const historyText = history.length
        ? history.map((h) => `LVL ${h.nivel} · <t:${Math.floor(Number(h.createdAt) / 1000)}:R>`).join("\n")
        : "Sin subidas registradas aún";
    const streakText = profile.streak >= 2 ? `🔥 ${profile.streak} días (+${profile.streakBonusPct.toFixed(0)}% XP)` : "Sin racha activa";

    const campos = [
        { name: "🏆 Ranking", value: profile.rank ? `#${profile.rank}` : "Sin puesto", inline: true },
        { name: "✨ XP total", value: `${profile.xp_total}`, inline: true },
        { name: "🎙️ Voz", value: textoVoz(guild.id, userId, profile), inline: true },
        { name: "🏅 Logros", value: `${summary.completed}/${summary.total} (${summary.completionPct}%)`, inline: true },
        { name: "🔥 Racha", value: streakText, inline: true },
        {
            name: "🎯 Próxima recompensa",
            value: nextReward
                ? `LVL ${nextReward.nivel} · <@&${nextReward.roleId}>${nextReward.descripcion ? ` — ${nextReward.descripcion}` : ""}`
                : "Sin recompensa siguiente",
            inline: false,
        },
        { name: "🕒 Últimos hitos", value: historyText, inline: false },
    ];
    if (propio) campos.push(campoRitmo(guild.id, userId));

    const embed = new EmbedBuilder()
        .setAuthor({ name: username, iconURL: avatarUrl || undefined })
        .setTitle(`${currentTitle.emoji || "▫️"} ${currentTitle.title || "SIN RANGO"} · Nivel ${profile.nivel}`)
        .setDescription(
            `\`${progressBar(profile.xp, profile.xp_need)}\` **${profile.xp} / ${profile.xp_need} XP** (${xpPct}%)` +
                // ⚡ Happy hour de XP en marcha (F-EC-02)
                (eventos.lineaXp(guild.id) ? `\n${eventos.lineaXp(guild.id)}` : ""),
        )
        .addFields(...campos)
        .setColor(bannerColor || colorByLevel(profile.nivel))
        .setTimestamp();

    const vitrinaVisible = campoVitrina(guild.id, userId, propio);
    if (vitrinaVisible) embed.addFields(vitrinaVisible);
    embed.addFields(campoEvolucionXp(guild.id, userId));
    embed.addFields(campoVentajas(guild.id, userId));
    if (avatarUrl) embed.setThumbnail(avatarUrl);

    return embed;
}

async function buildTopEmbed(guild, page = 0, viewerId = null, presentes = null) {
    const pageSize = 10;
    const rows = xp.getTop(guild.id, pageSize, page * pageSize, presentes);
    const MEDALS = ["🥇", "🥈", "🥉"];

    const lines = [];
    for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const pos = page * pageSize + i + 1;
        const medal = pos <= 3 ? MEDALS[pos - 1] : `\`${pos}.\``;
        const member = guild.members?.cache?.get?.(r.userId);
        const name = member?.user?.username || r.userId;
        const title = xp.titleForLevel(guild.id, r.nivel);
        const rankStr = title?.title ? ` ${title.emoji || ""} ${title.title}` : "";
        lines.push(`${medal} **${name}** · LVL ${r.nivel}${rankStr} — ${r.xp_total.toLocaleString()} XP`);
    }
    if (viewerId && !rows.some((r) => String(r.userId) === String(viewerId))) {
        const mio = xp.puestoNivel(guild.id, viewerId, presentes);
        if (mio) lines.push("", `👤 Tu puesto: **#${mio.puesto}** · LVL ${mio.nivel} — ${mio.xp_total.toLocaleString()} XP`);
    }

    const embed = new EmbedBuilder()
        .setTitle("🏆 Clasificación · " + guild.name)
        .setDescription(lines.length ? lines.join("\n") : "Aún no hay datos de nivel.")
        .setColor(0xf1c40f)
        .setFooter({ text: `Página ${page + 1}` })
        .setTimestamp();

    const iconUrl = guild.iconURL({ size: 128, extension: "png" });
    if (iconUrl) embed.setThumbnail(iconUrl);

    return embed;
}

function buildRewardsEmbed(guild) {
    const guildId = guild.id;
    const rewards = xp.getRewards(guildId);

    const rankLines = [];
    const permLines = [];

    for (const r of rewards) {
        // Los roles con descripción son permisos que se desbloquean; el resto, rangos.
        if (r.descripcion) {
            permLines.push(`${r.emoji || "🔓"} **LVL ${r.nivel}** · <@&${r.roleId}> — ${r.descripcion}`);
        } else {
            rankLines.push(`🎖️ **LVL ${r.nivel}** · <@&${r.roleId}>`);
        }
    }

    const embed = new EmbedBuilder()
        .setTitle("🎭 Recompensas de niveles")
        .setDescription("Al alcanzar cada nivel el bot te otorga los roles automáticamente.")
        .setColor(0x9b59b6)
        .setTimestamp();

    if (rankLines.length) embed.addFields({ name: "🏅 Roles de rango", value: rankLines.join("\n"), inline: false });
    if (permLines.length) embed.addFields({ name: "🔑 Permisos desbloqueables", value: permLines.join("\n"), inline: false });
    if (!rankLines.length && !permLines.length)
        embed.addFields({ name: "Sin recompensas", value: "No hay roles configurados aún.", inline: false });

    return embed;
}

module.exports = { buildProfileEmbed, buildTopEmbed, buildRewardsEmbed };
