// 🎙️ Selector de canal de voz para los formularios de /voz, la guardia y /duende.
const { ChannelSelectMenuBuilder, ChannelType } = require("discord.js");

const CAMPO_CANAL = "canal";

/** El desplegable de un solo canal de voz, con el campo `canal` de siempre. */
function selectorCanalVoz() {
    return new ChannelSelectMenuBuilder()
        .setCustomId(CAMPO_CANAL)
        .setChannelTypes(ChannelType.GuildVoice)
        .setMinValues(1)
        .setMaxValues(1)
        .setRequired(true)
        .setPlaceholder("Elige un canal de voz");
}

module.exports = { CAMPO_CANAL, selectorCanalVoz };
