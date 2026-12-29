// 🎙️ Entrada al canal de voz por la vía de siempre: conexión vigilada y espera a Ready, con `deps` para tests.
const { joinVoiceChannel, entersState, VoiceConnectionStatus } = require("@discordjs/voice");
const { conErrorVigilado } = require("../core/conexionVoz");

/** Crea la conexión al canal con la vigilancia de errores, sin esperar todavía a que esté lista. */
function crearConexion(canal, guildId, deps = {}) {
    return conErrorVigilado(
        (deps.unirse || joinVoiceChannel)({
            channelId: canal.id,
            guildId,
            adapterCreator: canal.guild.voiceAdapterCreator,
            selfDeaf: true,
        }),
    );
}

/** Espera a que la conexión esté lista (Ready), con `deps.esperarListo` para los tests. */
function esperarConexion(conexion, deps = {}) {
    return (deps.esperarListo || ((c) => entersState(c, VoiceConnectionStatus.Ready, 10 * 1000)))(conexion);
}

module.exports = { crearConexion, esperarConexion };
