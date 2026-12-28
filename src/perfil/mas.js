// Desplegable Más (solo en tu perfil): lo que abre se ve solo quien pulsa.
const { MessageFlags } = require("discord.js");
const guildSettings = require("../systems/guildSettings");
const { buildAjustes } = require("../paneles/perfil/ajustes");
const { buildPendiente } = require("../paneles/perfil/pendiente");
const { pantallaPase } = require("../paneles/pase");
const { responderPrivado } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

/** Atiende el desplegable Más de /perfil. true si el id es suyo (incluidos sus avisos). */
async function atenderMas(interaction, parts, userId) {
    const id = interaction.customId;
    if (typeof id !== "string" || !id.startsWith("perfil_mas_")) return false;
    if (parts[3] !== userId) {
        await interaction.reply(avisoRapido("⛔ Esto solo está en tu propio perfil."));
        return true;
    }
    const opcion = interaction.values?.[0];
    if (opcion === "ajustes") {
        await responderPrivado(interaction, () => buildAjustes(interaction.guildId, userId));
        return true;
    }
    if (opcion === "pase") {
        const acl = guildSettings.isCommandAllowed(interaction, "pase");
        if (!acl.ok) {
            await interaction.reply(avisoRapido(acl.message || "⛔ Acción no permitida aquí."));
            return true;
        }
        await responderPrivado(interaction, () => pantallaPase(interaction.guildId, userId, "resumen", { guild: interaction.guild }));
        return true;
    }
    if (opcion === "pendiente") {
        await responderPrivado(interaction, () => buildPendiente(interaction.guildId, userId, { interaccion: interaction }));
        return true;
    }
    await interaction.reply(avisoRapido("❌ Esa opción ya no existe."));
    return true;
}

module.exports = { atenderMas };
