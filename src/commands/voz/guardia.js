// 🛡️ /guardia (#933): pone y quita la Guardia del Duende desde un comando, con las mismas reglas que el botón de
// /duende (systems/guardia.js). Poner sin canal usa el canal de voz de quien lo pide; si no está en ninguno, lo avisa.
const { SlashCommandBuilder, ChannelType, MessageFlags } = require("discord.js");
const guardia = require("../../systems/guardia");
const { esAdmin } = require("../../core/permisos");

const aviso = (interaction, texto) => interaction.reply({ content: texto, flags: MessageFlags.Ephemeral });

async function poner(interaction) {
    const admin = esAdmin(interaction);
    const impedimento = guardia.avisoParaPoner(interaction.guildId, interaction.user.id, admin);
    if (impedimento) return aviso(interaction, impedimento);
    const canal = interaction.options.getChannel("canal") ?? interaction.member?.voice?.channel;
    if (!canal) return aviso(interaction, "🛡️ Entra en un canal de voz o elige uno con la opción *canal* para ponerme de guardia.");
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const r = await guardia.ponerSiPuede(canal, { porUserId: interaction.user.id, esAdmin: admin });
    if (r.aviso) return interaction.editReply(r.aviso);
    if (!r.ok) return interaction.editReply(`❌ ${r.motivo}`);
    if (r.ya) return interaction.editReply(`🛡️ Ya estoy de guardia en **${r.canal}**.`);
    return interaction.editReply(`🛡️ De guardia en **${r.canal}**. Me quedo hasta que la quites con /guardia quitar.`);
}

async function quitar(interaction) {
    const r = guardia.quitarSiPuede(interaction.guildId, {
        porUserId: interaction.user.id,
        esAdmin: esAdmin(interaction),
    });
    if (r.sinGuardia) return aviso(interaction, "Ahora mismo no estoy de guardia.");
    if (!r.ok) return aviso(interaction, r.aviso);
    return aviso(interaction, "🚪 He dejado la guardia y me he salido del canal.");
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName("guardia")
        .setDescription("🛡️ Deja al bot de guardia en un canal de voz sin límite de tiempo (ventaja de nivel 20)")
        .addSubcommand((s) =>
            s
                .setName("poner")
                .setDescription("🛡️ Me quedo de guardia en tu canal de voz o en el que elijas")
                .addChannelOption((o) =>
                    o
                        .setName("canal")
                        .setDescription("El canal de voz (por defecto, en el que estás)")
                        .addChannelTypes(ChannelType.GuildVoice)
                        .setRequired(false),
                ),
        )
        .addSubcommand((s) => s.setName("quitar").setDescription("🚪 Dejo la guardia y me salgo del canal de voz")),

    async run(client, interaction) {
        if (interaction.options.getSubcommand() === "poner") return poner(interaction);
        return quitar(interaction);
    },
};
