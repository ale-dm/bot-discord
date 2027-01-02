// 🎬 Piezas comunes de las vistas V2 de Plex: resultados con vuelta a su pantalla, prompts y el nombre del servidor.
const { ActionRowBuilder, ChannelSelectMenuBuilder, ChannelType, UserSelectMenuBuilder, MessageFlags } = require("discord.js");
const { COLOR_EXITO, COLOR_ERROR, COLOR_AVISO, COLOR_NEUTRO, pantallaResultadoAdmin } = require("../pantallaAdmin");

const gremioDe = (interaction) => interaction.guild?.name || "";

async function pedirUsuario(interaction, customId, placeholder, texto) {
    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder(placeholder).setMinValues(1).setMaxValues(1),
    );
    await interaction.reply({ content: texto, components: [row], flags: MessageFlags.Ephemeral });
    return true;
}

async function pedirCanal(interaction, customId, placeholder, texto) {
    const row = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId(customId)
            .setPlaceholder(placeholder)
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );
    await interaction.reply({ content: texto, components: [row], flags: MessageFlags.Ephemeral });
    return true;
}

/** Resultado (o error) de una acción de Plex, en V2 y con vuelta a la pantalla que se indique. */
function buildResultadoPlex({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    volverId = "paneladmin_plex_home",
    volverEtiqueta = "◀ Plex",
    gremio = "",
} = {}) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId, volverEtiqueta, gremio });
}

module.exports = {
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    gremioDe,
    pedirUsuario,
    pedirCanal,
    buildResultadoPlex,
};
