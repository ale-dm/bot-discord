// 🔊 /sonidos2: panel de sonidos nuevo en Components V2, en pruebas y solo para admins (#858).
const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { esAdmin } = require("../../core/permisos");
const { efimero } = require("../../discord/respuestas");
const { pantallaPanel } = require("../../panelSonidos/panel");
const { VISTA_POR_DEFECTO } = require("../../panelSonidos/constantes");
const repintado = require("../../panelSonidos/repintado");
const enrutador = require("../../panelSonidos/enrutador");

module.exports = {
    componentHandlers: [
        { types: ["button", "stringSelect"], prefixes: ["snd_"], method: "handleComponent", acl: "sonidos" },
        { types: ["modal"], prefixes: ["snd_modal_"], method: "handleComponent", acl: "sonidos" },
    ],
    data: new SlashCommandBuilder()
        .setName("sonidos2")
        .setDescription("🔊 (en pruebas) Panel de sonidos nuevo, solo admins")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async run(client, interaction) {
        if (!esAdmin(interaction)) return interaction.reply(efimero("🔒 Solo los administradores pueden usar /sonidos2."));
        await interaction.reply(pantallaPanel(interaction.guildId, VISTA_POR_DEFECTO));
        await repintado.publicado(interaction);
    },

    async handleComponent(client, interaction) {
        return enrutador.manejar(client, interaction);
    },
};
