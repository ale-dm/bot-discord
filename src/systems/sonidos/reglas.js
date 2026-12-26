// 🔊 Reglas de canal de los sonidos (#743): con la presencia de /conectar o guardia se puede; si no, hace falta un canal
// con permisos. Las comparten los sonidos y las lecturas de 🗣️ Decir (#964); /tts tiene sus propias reglas.
const { getVoiceConnection } = require("@discordjs/voice");
const reproduccion = require("./reproduccion");

/**
 * El motivo por el que no se puede tocar ahora en el canal (o con la presencia), o null si se puede. `presente`: la
 * presencia de /conectar.
 */
function motivoNoSePuede(id, canal, presente, deps = {}) {
    if (presente) return null;
    if (!canal) return "Entra en un canal de voz, o pide al bot que se quede con /conectar.";
    const sonandoEn = reproduccion.canalTemporal(id);
    if (sonandoEn) return sonandoEn === canal.id ? null : "Estoy tocando sonidos en otro canal de voz.";
    if (deps.getConnection ? deps.getConnection(id) : getVoiceConnection(id)) return "Estoy en otra conversación de voz en este servidor.";
    const permisos = canal.permissionsFor(canal.guild.members.me);
    if (!permisos || !permisos.has("Connect") || !permisos.has("Speak"))
        return "Me faltan permisos para entrar a ese canal o hablar en él.";
    return null;
}

module.exports = { motivoNoSePuede };
