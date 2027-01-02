const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const xp = require("../systems/xpSystem");

function buildXpHome(guildId) {
    const cfg = xp.getAllConfig(guildId);
    const rewards = xp.getRewards(guildId);
    const ignored = xp.getIgnoredChannels(guildId);

    return new EmbedBuilder()
        .setTitle("📈 Panel Niveles / XP")
        .setDescription("Configura aquí todo lo de niveles.")
        .addFields(
            { name: "📝 XP mensaje", value: `${cfg.xp_message_base} (+max ${cfg.xp_message_len_bonus_max})`, inline: true },
            { name: "🎙️ XP voz/min", value: `${cfg.xp_voice_per_min}`, inline: true },
            { name: "⚡ Multiplicador", value: `x${cfg.xp_multiplier}`, inline: true },
            { name: "⏱️ Cooldown", value: `${cfg.xp_message_cooldown_sec}s`, inline: true },
            { name: "🎭 Recompensas", value: `${rewards.length}`, inline: true },
            { name: "🚫 Ignorados", value: `${ignored.length}`, inline: true },
            {
                name: "📢 Anuncios",
                value: cfg.xp_announce_channel_id ? `<#${cfg.xp_announce_channel_id}>` : "No configurado",
                inline: true,
            },
            {
                name: "🧮 Fórmula",
                value: `${cfg.xp_formula_base} × (N+1)^${cfg.xp_formula_exp} × ${cfg.xp_level_cost_multiplier} × ${cfg.xp_level_requirement_multiplier}`,
                inline: true,
            },
            {
                name: "🔥 Racha",
                value:
                    cfg.streak_enabled === "0"
                        ? "Desactivada"
                        : `+${cfg.streak_bonus_pct_per_day}%/día (máx +${cfg.streak_bonus_cap_pct}%)`,
                inline: true,
            },
        )
        .setColor(0x6c5ce7)
        .setTimestamp();
}

function levelsHomeRows() {
    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_levels_config").setLabel("⚙️ Config").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("paneladmin_levels_rewards").setLabel("🎭 Recompensas").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_levels_users").setLabel("👤 Usuarios").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_levels_ignored").setLabel("🚫 Ignorados").setStyle(ButtonStyle.Secondary),
    );
    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_levels_ventajas").setLabel("🎁 Ventajas").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("paneladmin_levels_home").setLabel("🔄 Refrescar").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("paneladmin_home").setLabel("◀ Panel principal").setStyle(ButtonStyle.Secondary),
    );
    return [row1, row2];
}

module.exports = { buildXpHome, levelsHomeRows };
