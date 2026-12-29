// 🎯 Recomendaciones personales (#22): la lista para quien la pide, con un 📥 por título para pedirlo en Seerr.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { lineasSugerencias, filaPedir } = require("./sugerenciasComun");

function pantallaRecomendaciones(resultado) {
    if (!resultado.ok) {
        return {
            content: "",
            embeds: [new EmbedBuilder().setTitle("🎯 Para ti").setDescription(resultado.motivo).setColor(0x95a5a6)],
            components: [],
        };
    }
    if (!resultado.sugerencias.length) {
        const embed = new EmbedBuilder()
            .setTitle("🎯 Para ti")
            .setDescription("Con lo que has visto no hay nada nuevo que recomendarte ahora mismo. 🤷")
            .setColor(0x95a5a6);
        return { content: "", embeds: [embed], components: [] };
    }
    const lineas = lineasSugerencias(resultado.sugerencias, { porque: "viste" });
    const embed = new EmbedBuilder().setTitle("🎯 Para ti").setDescription(lineas.join("\n")).setColor(0x9b59b6).setFooter({
        text: "Lo que ya has visto o ya está en Plex no sale. 📥 lo pide en Seerr; ➕ lo apunta en tu lista de «quiero ver».",
    });
    const fila = filaPedir(resultado.sugerencias, (s) => `📥 ${s.titulo}`.slice(0, 80));
    const quiero = new ActionRowBuilder().addComponents(
        resultado.sugerencias.map((s) =>
            new ButtonBuilder()
                .setCustomId(`recomendar_quiero_${s.mediaType}_${s.tmdbId}`)
                .setLabel(`➕ ${s.titulo}`.slice(0, 80))
                .setStyle(ButtonStyle.Secondary),
        ),
    );
    return { content: "", embeds: [embed], components: [fila, quiero] };
}

module.exports = { pantallaRecomendaciones };
