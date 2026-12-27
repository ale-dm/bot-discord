// Respuestas efímeras (solo las ve quien las pidió). Acepta un texto o un payload (content, embeds, components...).
const { MessageFlags } = require("discord.js");

function efimero(payload) {
    const datos = typeof payload === "string" ? { content: payload } : payload;
    return { ...datos, flags: MessageFlags.Ephemeral };
}

/** Si el mensaje (o sus flags) es efímero: solo lo ve quien lo abrió. Acepta números y BitField. */
function mensajeEsEfimero(mensaje) {
    if (!mensaje) return false;
    if (mensaje.ephemeral === true) return true;
    const flags = mensaje.flags;
    if (typeof flags === "number") return (flags & MessageFlags.Ephemeral) !== 0;
    if (flags && typeof flags.has === "function") return flags.has(MessageFlags.Ephemeral);
    return Boolean(flags && (Number(flags.bitfield) || 0) & MessageFlags.Ephemeral);
}

/** `payload` (texto u opciones) con el flag de efímero, conservando los flags que ya tuviera. */
function conEfimero(payload) {
    if (typeof payload === "string") return { content: payload, flags: MessageFlags.Ephemeral };
    const datos = { ...(payload || {}) };
    const flags = typeof datos.flags === "number" ? datos.flags : Number(datos.flags?.bitfield) || 0;
    datos.flags = flags | MessageFlags.Ephemeral;
    return datos;
}

/**
 * Lo que sale de un botón, menú o formulario de un mensaje efímero (p. ej. el perfil privado) también es efímero:
 * si un handler responde con un mensaje nuevo, no se publica en el canal. Se llama al enrutar el componente.
 * Sin mensaje efímero (mensajes antiguos o paneles públicos) no toca nada.
 */
function heredarEfimero(interaction) {
    if (!interaction || !mensajeEsEfimero(interaction.message) || interaction.__heredaEfimero) return interaction;
    const reply = typeof interaction.reply === "function" ? interaction.reply.bind(interaction) : null;
    if (reply) interaction.reply = (payload) => reply(conEfimero(payload));
    const deferReply = typeof interaction.deferReply === "function" ? interaction.deferReply.bind(interaction) : null;
    if (deferReply) interaction.deferReply = (opciones) => deferReply(conEfimero(opciones));
    Object.defineProperty(interaction, "__heredaEfimero", { value: true });
    return interaction;
}

module.exports = { efimero, mensajeEsEfimero, conEfimero, heredarEfimero };
