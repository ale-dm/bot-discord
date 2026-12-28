// 🎨 El color de nombre propio (#800), desde el botón de tu /perfil.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const { COLORES, ponerColor, quitarColor } = require("../../discord/envios/colores");
const ventajas = require("../../systems/ventajas");
const { conEfimero } = require("../../discord/respuestas");
const { edicionV2 } = require("../v2Comun");
const { pantalla } = require("./pantallaV2");
const { createLogger } = require("../../core/logger");

const log = createLogger("Colores");
const SIN_COLOR = "quitar";
const COLOR = 0x9b59b6;
const COLOR_ERROR = 0xe74c3c;

/** La fila con el botón, para el perfil propio. */
const filaColor = (ownerId, targetId) =>
    new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_color_${ownerId}_${targetId}`)
            .setLabel("🎨 Color de nombre")
            .setStyle(ButtonStyle.Secondary),
    );

const nivelNecesario = (guildId) => ventajas.nivelMinimo(guildId, "color");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

/** El botón: un menú privado con los colores. Sin el nivel, solo deja quitar el que se tuviera. */
function abrir(interaction, ownerId, targetId) {
    const tiene = ventajas.tiene(interaction.guildId, interaction.user.id, "color");
    const colores = tiene ? Object.keys(COLORES).map((c) => ({ label: c, value: c })) : [];
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_colorsel_${ownerId}_${targetId}`)
        .setPlaceholder("Tu color")
        .addOptions([...colores, { label: "Quitar mi color", value: SIN_COLOR }]);
    const texto = tiene
        ? "🎨 Elige el color de tu nombre."
        : `🔒 El color propio se desbloquea en el nivel ${nivelNecesario(interaction.guildId)}.`;
    const payload = pantalla({
        color: tiene ? COLOR : COLOR_ERROR,
        titulo: "## 🎨 Color de nombre",
        bloques: [texto],
        filas: [new ActionRowBuilder().addComponents(menu)],
    });
    return interaction.reply(conEfimero(payload));
}

/** Lo elegido en el menú. */
async function elegir(interaction) {
    const { guildId, user, member } = interaction;
    const elegido = interaction.values[0];
    // Quitarse el color siempre se puede; ponérselo, con el nivel.
    if (elegido !== SIN_COLOR && !ventajas.tiene(guildId, user.id, "color")) {
        return interaction.reply(avisoRapido(`🔒 El color propio se desbloquea en el nivel ${nivelNecesario(guildId)}.`));
    }
    await interaction.deferUpdate();
    try {
        let aviso;
        if (elegido === SIN_COLOR) aviso = (await quitarColor(member)) ? "🎨 Color quitado." : "No tenías ningún color.";
        else {
            await ponerColor(member, elegido);
            aviso = `🎨 Tu nombre ahora es **${elegido}**.`;
        }
        return interaction.editReply(edicionV2(pantalla({ color: COLOR, titulo: "## 🎨 Color de nombre", bloques: [aviso] })));
    } catch (e) {
        log.warn(`No pude poner el color a ${user.id} en ${guildId}: ${e.message}`);
        return interaction.editReply(
            edicionV2(
                pantalla({
                    color: COLOR_ERROR,
                    titulo: "## 🎨 Color de nombre",
                    bloques: ["❌ No pude cambiar el color: me falta permiso para gestionar ese rol."],
                }),
            ),
        );
    }
}

module.exports = { filaColor, abrir, elegir };
