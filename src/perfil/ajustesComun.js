// Piezas comunes de ⚙️ Mis ajustes y sus pantallas (#998/#1072): respuesta efímera, propiedad y privacidad.
const { MessageFlags } = require("discord.js");
const perfilPrivado = require("../systems/perfilPrivado");
const { actualizar, responderPrivado } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

const esPropia = (interaction, ownerId, targetId) => ownerId === interaction.user.id && targetId === interaction.user.id;

function numeroFlags(flags) {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    if (typeof flags?.has === "function") return flags.has(MessageFlags.Ephemeral) ? MessageFlags.Ephemeral : 0;
    return Number(flags?.bitfield) || 0;
}

/** Si el mensaje desde el que se pulsa ya es privado (efímero o abierto desde un perfil privado). */
function esMensajePrivado(interaction) {
    const flags = interaction.message?.flags;
    if (flags !== undefined && flags !== null && (numeroFlags(flags) & MessageFlags.Ephemeral) === MessageFlags.Ephemeral) return true;
    return perfilPrivado.esDePerfilPrivado(interaction.message?.id);
}

/** Edita el mensaje si ya es privado; si no (un botón de un mensaje público), abre uno nuevo en privado. */
function enPrivado(interaction, payloadThunk) {
    if (esMensajePrivado(interaction)) return actualizar(interaction, payloadThunk);
    return responderPrivado(interaction, payloadThunk);
}

module.exports = { avisoRapido, esPropia, esMensajePrivado, enPrivado };
