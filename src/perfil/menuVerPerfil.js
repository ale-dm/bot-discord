// Menú contextual «Ver perfil» (#990): clic derecho (o mantener pulsado en el móvil) en una persona → Apps → Ver perfil.
// Abre su perfil en privado con las mismas pestañas que /perfil y comparte sus permisos (`command: "perfil"`).
// Recibe `abrirPerfil` del comando para no importarlo (el comando importa este fichero y sería un ciclo).
const { ContextMenuCommandBuilder, ApplicationCommandType, MessageFlags } = require("discord.js");

/** El menú contextual «Ver perfil», ya listo para registrar y atender. */
function crearMenuVerPerfil(abrirPerfil) {
    return {
        data: new ContextMenuCommandBuilder().setName("Ver perfil").setType(ApplicationCommandType.User),
        command: "perfil",

        async run(client, interaction) {
            const target = interaction.targetUser || (interaction.targetId ? { id: interaction.targetId } : null);
            if (!target) {
                await interaction.reply({
                    content: "🤖 No encuentro a esa persona.",
                    flags: MessageFlags.Ephemeral,
                    allowedMentions: { parse: [] },
                });
                return;
            }
            if (target.bot) {
                await interaction.reply({
                    content: "🤖 Los bots no tienen perfil.",
                    flags: MessageFlags.Ephemeral,
                    allowedMentions: { parse: [] },
                });
                return;
            }
            await abrirPerfil(interaction, { targetId: target.id, seccion: "perfil", privado: true });
        },
    };
}

module.exports = { crearMenuVerPerfil };
