// El DM semanal de logros sin reclamar (#378). Las reglas están en systems/logros/recordatorio.
const { EmbedBuilder } = require("discord.js");

function embedPendientes(guild, cuantos) {
    return new EmbedBuilder()
        .setTitle("🏅 Logros completados pendientes de cobro")
        .setDescription(
            `En **${guild.name}** tienes **${cuantos}** ${cuantos === 1 ? "logro completado" : "logros completados"} sin cobrar.\n` +
                "Se cobran solos al conseguirlos; si el pago falló, se reintenta al arrancar el bot.",
        )
        .setColor(0xf39c12)
        .setTimestamp();
}

module.exports = { embedPendientes };
