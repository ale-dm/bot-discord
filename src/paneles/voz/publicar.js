// 📤 Publica el panel de /voz en el canal y lo registra como el panel de ese canal (#965).
const { MessageFlags } = require("discord.js");
const { createLogger } = require("../../core/logger");
const registro = require("../../systems/vozPanel");
const { pantallaPanel } = require("./panel");
const { publico } = require("../../discord/respuestas");

const log = createLogger("Voz");

function esEfimero(mensaje) {
    return typeof mensaje.flags === "number"
        ? (mensaje.flags & MessageFlags.Ephemeral) !== 0
        : Boolean(mensaje.flags?.has?.(MessageFlags.Ephemeral));
}

/** Apunta el panel publicado y borra el anterior del mismo canal; si algo falla, se sigue con el panel nuevo. */
async function apuntar(interaction) {
    try {
        const mensaje = await interaction.fetchReply();
        if (!mensaje?.id || esEfimero(mensaje)) return;
        const canalId = mensaje.channelId ?? interaction.channelId ?? interaction.channel?.id;
        const previo = registro.sustituir(interaction.guildId, canalId, mensaje.id);
        if (previo && String(previo) !== String(mensaje.id)) {
            await interaction.channel?.messages?.delete(previo);
        }
    } catch (e) {
        log.debug(`No pude registrar o sustituir el panel de /voz: ${e.message}`);
    }
}

async function publicar(interaction) {
    await interaction.reply(publico(pantallaPanel(interaction.guildId)));
    await apuntar(interaction);
}

module.exports = { publicar };
