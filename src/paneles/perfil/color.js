// 🎨 El color de nombre propio (#800), desde el botón de tu /perfil.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const { COLORES, ponerColor, quitarColor } = require("../../discord/envios/colores");
const ventajas = require("../../systems/ventajas");
const { efimero } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("Colores");
const SIN_COLOR = "quitar";

/** La fila con el botón, para el perfil propio. */
const filaColor = (ownerId, targetId) =>
    new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_color_${ownerId}_${targetId}`)
            .setLabel("🎨 Color de nombre")
            .setStyle(ButtonStyle.Secondary),
    );

const nivelNecesario = (guildId) => ventajas.nivelMinimo(guildId, "color");

/** El botón: un menú privado con los colores. Sin el nivel, solo deja quitar el que se tuviera. */
function abrir(interaction, ownerId, targetId) {
    const tiene = ventajas.tiene(interaction.guildId, interaction.user.id, "color");
    const colores = tiene ? Object.keys(COLORES).map((c) => ({ label: c, value: c })) : [];
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_colorsel_${ownerId}_${targetId}`)
        .setPlaceholder("Tu color")
        .addOptions([...colores, { label: "Quitar mi color", value: SIN_COLOR }]);
    const content = tiene
        ? "🎨 Elige el color de tu nombre."
        : `🔒 El color propio se desbloquea en el nivel ${nivelNecesario(interaction.guildId)}.`;
    return interaction.reply({ content, components: [new ActionRowBuilder().addComponents(menu)], flags: MessageFlags.Ephemeral });
}

/** Lo elegido en el menú. */
async function elegir(interaction) {
    const { guildId, user, member } = interaction;
    const elegido = interaction.values[0];
    // Quitarse el color siempre se puede; ponérselo, con el nivel.
    if (elegido !== SIN_COLOR && !ventajas.tiene(guildId, user.id, "color")) {
        return interaction.reply(efimero(`🔒 El color propio se desbloquea en el nivel ${nivelNecesario(guildId)}.`));
    }
    await interaction.deferUpdate();
    try {
        let content;
        if (elegido === SIN_COLOR) content = (await quitarColor(member)) ? "🎨 Color quitado." : "No tenías ningún color.";
        else {
            await ponerColor(member, elegido);
            content = `🎨 Tu nombre ahora es **${elegido}**.`;
        }
        return interaction.editReply({ content, components: [] });
    } catch (e) {
        log.warn(`No pude poner el color a ${user.id} en ${guildId}: ${e.message}`);
        return interaction.editReply({ content: "❌ No pude cambiar el color: me falta permiso para gestionar ese rol.", components: [] });
    }
}

module.exports = { filaColor, abrir, elegir };
