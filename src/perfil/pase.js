// 🛡️ Botones y menús del pase de batalla (#36/#1073): se cargan sin el comando /pase, que desapareció.
// Conservan los ids publicados (`pase_vista_*`, `pase_historial_sel`, `pase_reclamar`) y la clave ACL `pase`.
const { MessageFlags } = require("discord.js");
const { pantallaPase } = require("../paneles/pase");
const { actualizar } = require("./respuestaV2");
const { atenderInfo } = require("./perfilBotones");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

module.exports = {
    componentHandlers: [{ types: ["button", "stringSelect"], prefixes: ["pase_"], method: "handleButton", acl: "pase" }],

    /** Las vistas del pase y el selector del historial; las respuestas siempre son privadas. */
    async handleButton(client, interaction) {
        const id = interaction.customId;
        const guildId = interaction.guildId;
        const userId = interaction.user.id;
        if (!guildId) return interaction.reply(avisoRapido("Este panel solo funciona en servidores."));
        // Botón antiguo de mensajes ya enviados: las recompensas se cobran solas al subir de nivel (#961).
        if (id === "pase_reclamar") {
            return actualizar(interaction, () =>
                pantallaPase(guildId, userId, "resumen", {
                    aviso: "🎁 Las recompensas del pase ya se cobran solas al subir de nivel.",
                    guild: interaction.guild,
                }),
            );
        }
        // 🕰️ La temporada pasada que se elige en el menú del historial.
        if (id === "pase_historial_sel") {
            return actualizar(interaction, () =>
                pantallaPase(guildId, userId, "historial", { temporada: interaction.values?.[0], guild: interaction.guild }),
            );
        }
        // ℹ️ La frase del pie (y, en Topes, la del tope diario) se enseña en privado.
        if (/^pase_info_(resumen|niveles|misiones|top|topes|historial)$/.test(id)) {
            await atenderInfo(interaction, "paseinfo", id.split("_"));
            return;
        }
        const vista = /^pase_vista_(resumen|niveles|misiones|top|topes|historial)$/.exec(id)?.[1];
        if (vista) return actualizar(interaction, () => pantallaPase(guildId, userId, vista, { guild: interaction.guild }));
        return interaction.reply(avisoRapido("❌ Esa vista ya no existe."));
    },
};
