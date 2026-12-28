// Fila de pestañas de /casino: 🎰 Juegos · 🃏 Salas · ⚽ Apuestas · ⚔️ Retos · 📋 Lo mío, igual en todas sus
// pantallas principales. La pestaña en la que estás sale resaltada. «Lo mío» junta Mis jugadas y Stats: los
// botones antiguos `juegos_stats` siguen resaltando la misma pestaña.
// Cada pestaña tiene su propio customId (juegos_*): Discord rechaza un mensaje con dos botones con el mismo
// id, y las pantallas ya tienen botones como "⏳ En juego" (misapuestas_activas_…) o "🎰 Casino".
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const PESTANAS = [
    { id: "casino", label: "🎰 Juegos", customId: "juegos_casino" },
    { id: "salas", label: "🃏 Salas", customId: "juegos_salas" },
    { id: "apuestas", label: "⚽ Apuestas", customId: "juegos_apuestas_laliga" },
    { id: "retos", label: "⚔️ Retos", customId: "juegos_retos" },
    { id: "jugadas", label: "📋 Lo mío", customId: "juegos_jugadas", alias: ["stats"] },
];

const esActual = (p, actual) => p.id === actual || (p.alias || []).includes(actual);

function filaPestanas(_userId, actual) {
    return new ActionRowBuilder().addComponents(
        PESTANAS.map((p) =>
            new ButtonBuilder()
                .setCustomId(p.customId)
                .setLabel(p.label)
                .setStyle(esActual(p, actual) ? ButtonStyle.Primary : ButtonStyle.Secondary),
        ),
    );
}

module.exports = { filaPestanas, PESTANAS };
