// 🎙️ Entrada al canal de voz por la vía de siempre: conexión vigilada y espera a Ready, con `deps` para tests.
const { joinVoiceChannel, entersState, VoiceConnectionStatus } = require("@discordjs/voice");
const { conErrorVigilado } = require("../core/conexionVoz");

/** Entra al canal, espera a que esté lista y la devuelve. Si falla, destruye la conexión y relanza el error. */
async function entrarAlCanal(canal, guildId, deps = {}) {
    const conexion = conErrorVigilado(
        (deps.unirse || joinVoiceChannel)({
            channelId: canal.id,
            guildId,
            adapterCreator: canal.guild.voiceAdapterCreator,
            selfDeaf: true,
        }),
    );
    try {
        await (deps.esperarListo || ((c) => entersState(c, VoiceConnectionStatus.Ready, 10 * 1000)))(conexion);
    } catch (e) {
        try {
            conexion.destroy();
        } catch {
            /* ya estaba cerrada */
        }
        throw e;
    }
    return conexion;
}

module.exports = { entrarAlCanal };
