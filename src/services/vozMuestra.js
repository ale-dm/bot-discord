// ▶️ Una muestra de la voz del bot adjunta en un mensaje efímero: la usan 🔊 Probar voz (/paneladmin → Sistema),
// ▶️ Escuchar de la voz global (Config Global → 🤖 Duende) y la de una personalidad (/duende → 🎭 Personalidad).
const { MessageFlags } = require("discord.js");
const tts = require("./tts");
const { createLogger } = require("../core/logger");

const log = createLogger("TTS");

const FRASE = "Hola, soy el Duende. Así sueno ahora mismo.";

/** `ajustes` = { voz, velocidad, tono, volumen } (systems/duende/vozAjustes.js); `etiqueta`, cómo se describe en el mensaje. */
async function enviarMuestra(interaction, ajustes, etiqueta, frase = FRASE) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const t0 = Date.now();
    const tardo = () => `${((Date.now() - t0) / 1000).toFixed(1)} s`;
    try {
        const wav = await tts.synthesizeSpeech(frase, {
            voice: ajustes.voz,
            velocidad: ajustes.velocidad,
            tono: ajustes.tono,
            volumen: ajustes.volumen,
        });
        const segundos = wav.length > 44 ? (wav.length - 44) / (wav.readUInt32LE(24) * 2) : 0;
        const motor = tts.motorActual(ajustes.voz);
        log.info(`Muestra de voz por ${interaction.user.tag}: ok con ${motor} (${tardo()})`);
        await interaction.editReply({
            content:
                `✅ ${etiqueta}: generada con **${motor}** en ${tardo()} (${segundos.toFixed(1)} s de audio).` +
                (motor.startsWith("Gemini") ? "\n⚠️ Ha respondido Gemini (Edge falló): no se aplican velocidad, tono ni volumen." : ""),
            files: [{ attachment: wav, name: "muestra-voz.wav" }],
        });
    } catch (e) {
        log.warn(`Muestra de voz por ${interaction.user.tag}: ${e.message}`);
        await interaction.editReply({ content: `❌ No se pudo generar la voz (${tardo()}):\n${e.message.slice(0, 1800)}` });
    }
    return true;
}

module.exports = { enviarMuestra, FRASE };
