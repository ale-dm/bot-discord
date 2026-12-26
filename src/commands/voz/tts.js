// 🗣️ /tts: solo reparte. La cola, la conexión compartida con los sonidos y la mezcla viven en systems/tts.js y
// systems/sonidos/reproduccion.js (#963).
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { VOCES_EDGE } = require("../../services/edgeTts");
const vozAjustes = require("../../systems/duende/vozAjustes");
const tts = require("../../systems/tts");
const { logError } = require("../../core/logger");

module.exports = {
    estaHablando: tts.estaHablando,

    data: new SlashCommandBuilder()
        .setName("tts")
        .setDescription("El bot lee en voz alta el texto en tu canal de voz.")
        .addStringOption((option) =>
            option.setName("texto").setDescription("Texto que quieres que lea el bot").setMaxLength(tts.MAX_TEXTO).setRequired(true),
        )
        .addStringOption((option) =>
            option
                .setName("voz")
                .setDescription("Voz a utilizar (por defecto, la del servidor en /paneladmin → 🤖 Duende).")
                .setRequired(false)
                .addChoices(...VOCES_EDGE.map((v) => ({ name: `${v.nombre} — ${v.detalle}`, value: v.id }))),
        ),

    async run(client, interaction) {
        const texto = interaction.options.getString("texto");
        const global = vozAjustes.vozGlobal(interaction.guild?.id);
        const elegida = interaction.options.getString("voz");
        const voz = elegida ? { ...global, voz: elegida } : global;
        const guildId = interaction.guild?.id ?? interaction.guildId;
        const canal = interaction.member?.voice?.channel ?? null;
        let respondida = null;
        const avisar = (content) =>
            Promise.resolve(respondida)
                .then(() => interaction.followUp({ content, flags: MessageFlags.Ephemeral }))
                .catch((e) => logError("[TTS] No se pudo avisar del fallo:", e));

        const r = tts.encolar(guildId, {
            texto,
            voz,
            usuarioId: interaction.user?.id,
            autor: interaction.user?.username,
            canal,
            origen: "tts",
            avisar,
        });
        if (!r.ok) {
            await interaction.reply({ content: r.motivo, flags: MessageFlags.Ephemeral });
            return;
        }

        const etiqueta = vozAjustes.describir(voz);
        const content = r.arranca
            ? `🔊 Reproduciendo con voz **${etiqueta}**...`
            : `🔁 Añadido a la cola (posición ${r.posicion}) — voz: **${etiqueta}**`;
        respondida = interaction.reply({ content, flags: MessageFlags.Ephemeral });
        await respondida;
    },
};
