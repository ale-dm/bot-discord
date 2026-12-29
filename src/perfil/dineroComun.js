// Piezas comunes de los botones dinero_* (#1257): aviso efímero, editar el mensaje con imagen, pintar la
// economía (con su sección abierta) y separar el sufijo `_sec_<sección>` que llevan las acciones por secciones.
const { MessageFlags } = require("discord.js");
const economia = require("../paneles/economia");
const { ABIERTAS } = require("../paneles/economiaSecciones");
const { edicionV2 } = require("../paneles/v2Comun");
const { esV2 } = require("../paneles/v2");
const { enviarConImagen } = require("../paneles/perfil/imagen");
const { esDeMensaje, responderPrivado } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

function economiaPropia(interaction, aviso = null, seccion = null) {
    return economia.buildEconomia({
        viewerId: interaction.user.id,
        nombre: interaction.user.username,
        guildId: interaction.guildId,
        guild: interaction.guild,
        aviso,
        seccion,
    });
}

/** Edita el mensaje actual (V2 conservando solo los adjuntos del payload; los clásicos de casino/cripto/tienda igual). */
async function editar(interaction, payloadOThunk) {
    const construir = typeof payloadOThunk === "function" ? payloadOThunk : () => payloadOThunk;
    const cuerpo = (payload) => (esV2(payload) ? edicionV2(payload, { conservarAdjuntos: true }) : payload);
    if (typeof interaction.deferUpdate === "function" && typeof interaction.editReply === "function") {
        await interaction.deferUpdate();
        const payload = await construir();
        return enviarConImagen(interaction, "editReply", payload, { cuerpo });
    }
    const payload = await construir();
    return enviarConImagen(interaction, "update", payload, { cuerpo });
}

/** Responde en el mensaje si viene de uno; si no, abre un mensaje privado V2. */
async function responderPanel(interaction, payloadOThunk) {
    if (esDeMensaje(interaction)) return editar(interaction, payloadOThunk);
    return responderPrivado(interaction, payloadOThunk, { marcar: false });
}

/** Aviso privado después de un deferUpdate (cuando el panel no cambia). */
async function avisoTrasDefer(interaction, mensaje) {
    if (typeof interaction.followUp === "function") return interaction.followUp(avisoRapido(mensaje));
    if (typeof interaction.reply === "function") return interaction.reply(avisoRapido(mensaje));
}

function ownerDe(interaction) {
    return interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id || null;
}

/** `base` + `_sec_<sección>` si la acción se abrió desde una sección; si no, `base` (mensajes antiguos). */
const conSeccion = (base, seccion) => (seccion ? `${base}_sec_${seccion}` : base);

/** Separa el sufijo `_sec_<sección>` de un customId, si lo lleva. */
function partirSeccion(valor) {
    const m = /^(.*)_sec_([a-z]+)$/.exec(String(valor || ""));
    return m ? { base: m[1], seccion: m[2] } : { base: valor, seccion: null };
}

/** El customId sin el sufijo `_sec_<sección>`, si lo lleva. */
const baseDe = (valor) => partirSeccion(valor).base;

/** La sección de Economía que viaja en el customId (`_sec_<sección>`), o null si no hay o no es válida. */
const origenDe = (valor) => {
    const { seccion } = partirSeccion(valor);
    return ABIERTAS.includes(seccion) ? seccion : null;
};

/** La sección cuando el sufijo llega como «volver» de Sacar del banco (`sec_mover`). */
const seccionDeVolver = (volver) => (typeof volver === "string" && volver.startsWith("sec_") ? volver.slice(4) : null);

module.exports = {
    avisoRapido,
    economiaPropia,
    editar,
    responderPanel,
    avisoTrasDefer,
    ownerDe,
    conSeccion,
    partirSeccion,
    baseDe,
    origenDe,
    seccionDeVolver,
};
