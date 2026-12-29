// 📨 Invitaciones dentro de 💰 Economía de /perfil (#522/#1073): el botón de tu economía abre la pantalla en privado.
// Conserva la clave ACL `invitaciones` y solo deja ver lo propio.
const { MessageFlags } = require("discord.js");
const { pantallaInvitaciones } = require("../paneles/invitaciones");
const { origenDeId } = require("../paneles/perfil/secciones");
const { ABIERTAS } = require("../paneles/economiaSecciones");
const { asegurar } = require("../systems/miembrosPresentes");
const { enPrivado } = require("./ajustesComun");

const PREFIJO = "perfil_eco_invitaciones_";
const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: [PREFIJO], method: "handleButton", acl: "invitaciones" }],

    async handleButton(client, interaction) {
        const parts = interaction.customId.split("_");
        const [ownerId, targetId] = [parts[3], parts[4]];
        const userId = interaction.user.id;
        if (ownerId !== userId || targetId !== userId) {
            return interaction.reply(avisoRapido("⛔ Solo puedes ver tus propias invitaciones."));
        }
        if (!interaction.guildId || !interaction.guild) return interaction.reply(avisoRapido("Esto solo funciona en un servidor."));
        const origen = origenDeId(interaction.customId, ABIERTAS);
        return enPrivado(interaction, async () => {
            const presentes = await asegurar(interaction.guild);
            return pantallaInvitaciones(interaction.guildId, userId, presentes, { origen });
        });
    },
};
