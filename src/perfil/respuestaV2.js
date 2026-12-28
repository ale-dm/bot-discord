// Respuestas de los botones y menús de /perfil cuando el mensaje pulsado es Components V2 (portada del casino,
// #1041): Discord no deja editar un mensaje V2 con embeds ni content, así que el perfil se abre en uno nuevo privado
// y marcado como parte del árbol privado (igual que la pestaña 🎲 Juegos abre el casino en abrirCasino).
const { MessageFlags } = require("discord.js");
const perfilPrivado = require("../systems/perfilPrivado");

const V2 = MessageFlags.IsComponentsV2;
const numeroFlags = (flags) => {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    return Number(flags?.bitfield) || 0;
};

/** Si el mensaje de la interacción es Components V2 (flags como número, bigint, BitField o `has`). */
function esMensajeV2(interaction) {
    const flags = interaction?.message?.flags;
    if (flags === undefined || flags === null) return false;
    if (typeof flags.has === "function") return Boolean(flags.has(V2));
    return (numeroFlags(flags) & V2) === V2;
}

/** Responde en un mensaje nuevo privado y marca su id para que lo que se abra desde él siga en privado. */
async function responderPrivado(interaction, payload) {
    const datos = typeof payload === "string" ? { content: payload } : { ...(payload || {}) };
    datos.flags = numeroFlags(datos.flags) | MessageFlags.Ephemeral;
    datos.withResponse = true;
    const respuesta = await interaction.reply(datos);
    const id = respuesta?.resource?.message?.id || respuesta?.interaction?.responseMessageId;
    if (id) perfilPrivado.marcar(id);
    return respuesta;
}

/** Edita el mensaje actual; si es V2, abre el perfil en un mensaje nuevo privado sin intentar editarlo. */
async function actualizar(interaction, payload) {
    if (esMensajeV2(interaction)) return responderPrivado(interaction, payload);
    return interaction.update(payload);
}

module.exports = { esMensajeV2, responderPrivado, actualizar };
