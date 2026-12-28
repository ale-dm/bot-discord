// Botones de ⭐ Vitrina dentro de /perfil, sacados del comando para no recortar comentarios ni pasar de 400 líneas.
const { MessageFlags } = require("discord.js");
const vitrinaPanel = require("../paneles/perfil/vitrina");
const vitrinaSistema = require("../systems/logros/vitrina");
const { actualizar, responderPrivado } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

/** Botones de ⭐ Vitrina (abrir privada, cambiar de página, vaciar y buscar). true si lo atendió. */
async function atenderVitrina(interaction, accion, parts, userId, targetId) {
    if (!["vitrina", "vitrinapag", "vitrinavaciar", "vitrinabuscar"].includes(accion)) return false;
    if (String(targetId) !== String(userId)) {
        await interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
        return true;
    }
    if (accion === "vitrina") {
        const page = Math.max(0, parseInt(parts[4], 10) || 0);
        await responderPrivado(interaction, () =>
            vitrinaPanel.pantalla(interaction.guildId, userId, targetId, { page, guild: interaction.guild }),
        );
        return true;
    }
    if (accion === "vitrinapag") {
        await actualizar(interaction, () =>
            vitrinaPanel.pantalla(interaction.guildId, userId, targetId, {
                page: Math.max(0, parseInt(parts[4], 10) || 0),
                busqueda: vitrinaPanel.textoDeToken(parts[5]),
                guild: interaction.guild,
            }),
        );
        return true;
    }
    if (accion === "vitrinavaciar") {
        await actualizar(interaction, () => {
            vitrinaSistema.fijar(interaction.guildId, userId, []);
            return vitrinaPanel.pantalla(interaction.guildId, userId, targetId, {
                aviso: "🧹 Vitrina vacía.",
                guild: interaction.guild,
            });
        });
        return true;
    }
    if (accion === "vitrinabuscar") {
        await interaction.showModal(vitrinaPanel.modalBuscar(userId, targetId));
        return true;
    }
    return false;
}

module.exports = { atenderVitrina };
