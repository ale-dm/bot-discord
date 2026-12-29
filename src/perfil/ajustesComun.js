// Piezas comunes de ⚙️ Mis ajustes y sus pantallas (#998/#1072): respuesta efímera, propiedad y privacidad.
const { esMensajePrivado, avisoRapido } = require("../discord/respuestas");
const { actualizar, responderPrivado } = require("./respuestaV2");

const esPropia = (interaction, ownerId, targetId) => ownerId === interaction.user.id && targetId === interaction.user.id;

/** Edita el mensaje si ya es privado; si no (un botón de un mensaje público), abre uno nuevo en privado. */
function enPrivado(interaction, payloadThunk) {
    if (esMensajePrivado(interaction)) return actualizar(interaction, payloadThunk);
    return responderPrivado(interaction, payloadThunk);
}

module.exports = { avisoRapido, esPropia, enPrivado };
