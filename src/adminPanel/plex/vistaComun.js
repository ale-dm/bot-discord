// 🎬 Piezas comunes de las vistas V2 de Plex: resultados con vuelta a su pantalla, prompts en V2 y el nombre del servidor.
const { ActionRowBuilder, ButtonStyle, ChannelSelectMenuBuilder, ChannelType, UserSelectMenuBuilder } = require("discord.js");
const {
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    pantallaAdmin,
    pantallaResultadoAdmin,
    boton,
    filaBotones,
} = require("../pantallaAdmin");

const gremioDe = (interaction) => interaction.guild?.name || "";

/** Prompt V2 efímero con un selector y vuelta a la pantalla indicada. */
function promptPlex({ texto, control, volverId = "paneladmin_plex_home", volverEtiqueta = "◀ Plex", gremio = "" }) {
    return pantallaAdmin({
        seccion: "comunidad",
        gremio,
        sinDibujo: true,
        efimero: true,
        bloques: [texto],
        filas: [control, filaBotones(boton(volverId, volverEtiqueta, ButtonStyle.Secondary))],
    });
}

async function pedirUsuario(interaction, customId, placeholder, texto, volver = {}) {
    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder(placeholder).setMinValues(1).setMaxValues(1),
    );
    await interaction.reply(promptPlex({ texto, control: row, gremio: gremioDe(interaction), ...volver }));
    return true;
}

async function pedirCanal(interaction, customId, placeholder, texto, volver = {}) {
    const row = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId(customId)
            .setPlaceholder(placeholder)
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );
    await interaction.reply(promptPlex({ texto, control: row, gremio: gremioDe(interaction), ...volver }));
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
    promptPlex,
    pedirUsuario,
    pedirCanal,
    buildResultadoPlex,
};
