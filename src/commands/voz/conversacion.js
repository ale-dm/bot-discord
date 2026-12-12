// Conversación de voz en directo con el Duende (Gemini Live API): audio bidireccional real,
// no por turnos. Funcionalidad nueva y aparte de /escuchar (que sigue igual, sin tocar).
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { createLogger } = require("../../core/logger");
const liveVoz = require("../../services/duende/liveVoz");
const { liveDesactivado } = require("../../services/duende/liveVoz/constantes");

const log = createLogger("VozEnVivo");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("conversación")
        .setDescription("Empieza (o termina) una conversación de voz en directo con el Duende.")
        .addStringOption((option) =>
            option
                .setName("modo")
                .setDescription("Por defecto solo contesta si dices 'Duende' al hablar. Solo se usa al empezar la llamada.")
                .setRequired(false)
                .addChoices(
                    { name: "Solo si le llamas por su nombre (por defecto)", value: "mencion" },
                    { name: "Siempre responde", value: "siempre" },
                ),
        )
        .addUserOption((option) =>
            option
                .setName("con")
                .setDescription("Solo escuchará a esta persona (por defecto, a cualquiera del canal, por turnos).")
                .setRequired(false),
        )
        .addBooleanOption((option) =>
            option
                .setName("tertulia")
                .setDescription("Escucha a todo el canal a la vez, sin turnos (no se combina con «con»). Solo al empezar.")
                .setRequired(false),
        ),
    async run(client, interaction) {
        if (!interaction.guildId) {
            await interaction.reply({ content: "Esto solo funciona en un servidor.", flags: MessageFlags.Ephemeral });
            return;
        }

        if (liveDesactivado()) {
            await interaction.reply({
                content:
                    "🔇 La conversación en directo está desactivada (gasta mucho saldo de Gemini). Puedes hablar con el Duende por escrito, o con `/escuchar` y `/tts`.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        if (liveVoz.hayConversacionActiva(interaction.guildId)) {
            liveVoz.pararConversacion(interaction.guildId, "pedido con /conversación");
            await interaction.reply("🔴 Conversación en directo terminada.");
            return;
        }

        await interaction.deferReply();
        const soloSiLeLlaman = interaction.options.getString("modo") !== "siempre";
        const soloEscuchaA = interaction.options.getUser("con");
        const tertulia = interaction.options.getBoolean("tertulia") === true;
        const r = await liveVoz.empezarConversacion(interaction, {
            soloSiLeLlaman,
            soloEscuchaA: soloEscuchaA?.id || null,
            tertulia,
            onTerminada: (motivo) => {
                interaction.channel
                    ?.send(`🔴 Conversación en directo terminada${motivo ? ` (${motivo})` : ""}.`)
                    .catch((e) => log.debug(`No se pudo avisar de que terminó la conversación: ${e.message}`));
            },
        });
        if (!r.ok) {
            await interaction.editReply(r.error);
            return;
        }
        log.info(`Conversación en directo empezada en ${r.voiceChannel.name} (pedida por ${interaction.user.tag})`);
        const comoContesta = soloSiLeLlaman ? "Solo te contestará si dices «Duende» al hablar." : "Te contestará a todo lo que digas.";
        const aQuien = soloEscuchaA ? ` Solo escuchará a **${soloEscuchaA.username}**.` : "";
        const comoEscucha = tertulia ? " Escucho a todo el canal a la vez (tertulia)." : "";
        await interaction.editReply(
            `🟢 Conversación en directo empezada en **${r.voiceChannel.name}**. ${comoContesta}${aQuien}${comoEscucha} Dile que cuelgue o usa \`/conversación\` otra vez para terminarla.`,
        );
    },
};
