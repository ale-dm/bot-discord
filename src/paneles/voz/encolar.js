// 🗣️ Encolar una lectura de /voz desde los paneles: el objeto de la cola y el aviso privado de fallo, compartidos.
const { createLogger } = require("../../core/logger");
const { efimero } = require("../../discord/respuestas");
const { quienDe } = require("./comun");

const log = createLogger("Voz");

/** `avisar(content)` avisa en privado cuando ya hay respuesta inicial (`respondida` se asigna después). */
function avisoPosterior(interaction, respondida, que) {
    return (content) =>
        Promise.resolve(respondida())
            .then(() => interaction.followUp(efimero(content)))
            .catch((e) => log.warn(`No pude avisar de ${que} en ${interaction.guildId}: ${e.message}`));
}

/** Encola la lectura con los campos comunes; `sistema.encolar` se llama en el momento para que los tests lo vean. */
function encolarLectura(interaction, sistema, deps, { texto, voz, efecto = null, sonido = null, avisar }) {
    return sistema.encolar(
        interaction.guildId,
        {
            texto,
            voz,
            ...(efecto && { efecto }),
            ...(sonido && { sonido, miembro: interaction.member }),
            usuarioId: interaction.user?.id,
            autor: quienDe(interaction),
            canal: interaction.member?.voice?.channel ?? null,
            origen: "tts",
            avisar,
        },
        deps.ttsDeps || {},
    );
}

module.exports = { avisoPosterior, encolarLectura };
