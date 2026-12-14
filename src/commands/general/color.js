// 🎨 /color (#800): el color de tu nombre, desde el último nivel de la escalera.
const { SlashCommandBuilder } = require("discord.js");
const { COLORES, ponerColor, quitarColor } = require("../../discord/envios/colores");
const ventajas = require("../../systems/ventajas");
const { efimero } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("Colores");
const SIN_COLOR = "quitar";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("color")
        .setDescription("🎨 Elige el color de tu nombre (ventaja del último nivel)")
        .addStringOption((o) =>
            o
                .setName("color")
                .setDescription("Cuál quieres, o quitar el que tengas")
                .setRequired(true)
                .addChoices(...Object.keys(COLORES).map((c) => ({ name: c, value: c })), { name: "Quitar mi color", value: SIN_COLOR }),
        ),

    async run(client, interaction) {
        const { guild, member } = interaction;
        if (!guild) return interaction.reply(efimero("Esto solo funciona en un servidor."));
        const elegido = interaction.options.getString("color");
        // Quitarse el color siempre se puede; ponérselo, con el nivel.
        if (elegido !== SIN_COLOR && !ventajas.tiene(guild.id, member.id, "color")) {
            const [[nivel]] = ventajas.VENTAJAS.color.escalones;
            return interaction.reply(efimero(`🔒 El color propio se desbloquea en el nivel ${nivel}.`));
        }
        await interaction.deferReply(efimero({}));
        try {
            if (elegido === SIN_COLOR) {
                const tenia = await quitarColor(member);
                return interaction.editReply(tenia ? "🎨 Color quitado." : "No tenías ningún color.");
            }
            const rol = await ponerColor(member, elegido);
            return interaction.editReply(`🎨 Tu nombre ahora es **${rol.name.slice(3)}**.`);
        } catch (e) {
            log.warn(`No pude poner el color a ${member.id} en ${guild.id}: ${e.message}`);
            return interaction.editReply("❌ No pude cambiar el color: me falta permiso para gestionar ese rol.");
        }
    },
};
