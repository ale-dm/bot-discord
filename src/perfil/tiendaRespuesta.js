// Respuesta de la portada de /tienda con su cabecera dibujada (#1316): se responde antes de dibujar (defer) y se
// envía con `enviarConImagen`, que reutiliza el adjunto si no cambia y cae al respaldo sin imagen si algo falla.
const { FLAG_V2, edicionV2, numeroFlags } = require("../paneles/v2Comun");
const { enviarConImagen } = require("../paneles/perfil/imagen");

const payloadV2 = (payload) => ({ ...payload, flags: numeroFlags(payload?.flags) | FLAG_V2 });
const cuerpoNueva = (payload) => payloadV2(payload);
const cuerpoEdicion = (payload) => edicionV2(payloadV2(payload), { conservarAdjuntos: true });

/**
 * Responde con la portada: en un mensaje nuevo (comando) o editando el pulsado (botón «◀ Secciones»).
 * Si la interacción no admite diferir (mocks antiguos), envía la pantalla sin dibujar.
 */
async function responderPortada(interaction, construir, { edicion = false } = {}) {
    if (edicion && typeof interaction.deferUpdate === "function" && typeof interaction.editReply === "function") {
        await interaction.deferUpdate();
        return enviarConImagen(interaction, "editReply", construir(), { cuerpo: cuerpoEdicion });
    }
    if (!edicion && typeof interaction.deferReply === "function" && typeof interaction.editReply === "function") {
        await interaction.deferReply();
        return enviarConImagen(interaction, "editReply", construir(), { cuerpo: cuerpoNueva });
    }
    const payload = construir();
    return edicion ? interaction.update(payload) : interaction.reply(payload);
}

module.exports = { responderPortada, cuerpoNueva, cuerpoEdicion };
