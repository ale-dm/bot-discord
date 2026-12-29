// 📋 Botones de los encargos semanales (#523) en /perfil → 💰 Economía: abrir la pantalla y atender los botones
// antiguos de cobrar (que ya no pagan: el encargo se cobra solo al completarse, #961).
// Solo los usa quien abrió el panel. Reglas en systems/encargos.js, pantalla en paneles/encargos.js.
const { MessageFlags } = require("discord.js");
const { pantallaEncargos } = require("../paneles/encargos");
const { origenDeId } = require("../paneles/perfil/secciones");
const { ABIERTAS } = require("../paneles/economiaSecciones");
const { actualizar } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["encargos_"], method: "handleButton", acl: "perfil" }],

    async handleButton(client, interaction) {
        const ownerId = interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id;
        if (ownerId && ownerId !== interaction.user.id)
            return interaction.reply(avisoRapido("Este panel no es tuyo: abre el tuyo con /perfil."));
        if (!interaction.guildId) return interaction.reply(avisoRapido("Esto solo funciona en un servidor."));
        const { guildId, user } = interaction;
        const cobrar = /^encargos_cobrar_(\d)(?:_sec_[a-z]+)?$/.exec(interaction.customId);
        const aviso = cobrar ? "✅ Los encargos se cobran solos al completarse." : "";
        const origen = origenDeId(interaction.customId, ABIERTAS);
        return actualizar(interaction, () => pantallaEncargos(guildId, user.id, aviso, { origen }));
    },
};
