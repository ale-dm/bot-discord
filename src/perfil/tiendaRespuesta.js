// Respuesta de la portada de /tienda con su cabecera dibujada (#1316): se responde antes de dibujar (defer) y se
// envía con `enviarConImagen`, que reutiliza el adjunto si no cambia y cae al respaldo sin imagen si algo falla.
const { MessageFlags } = require("discord.js");
const { FLAG_V2, edicionV2, numeroFlags } = require("../paneles/v2Comun");
const { enviarConImagen } = require("../paneles/perfil/imagen");

const payloadV2 = (payload) => ({ ...payload, flags: numeroFlags(payload?.flags) | FLAG_V2 });
const cuerpoNueva = (payload) => payloadV2(payload);
const cuerpoEdicion = (payload) => edicionV2(payloadV2(payload), { conservarAdjuntos: true });

/**
 * Responde con una pantalla que lleva imagen dibujada: en un mensaje nuevo (comando) o editando el pulsado
 * (botones y selects). Diferir siempre antes de dibujar; `enviarConImagen` cae al respaldo sin imagen si falla.
 * Con `efimero`, la respuesta nueva es privada (el `editReply` posterior solo lleva `FLAG_V2`).
 * Si la interacción no admite diferir (mocks antiguos), envía la pantalla sin dibujar.
 */
async function responderPantalla(interaction, construir, { edicion = false, efimero = false } = {}) {
    if (edicion && typeof interaction.deferUpdate === "function" && typeof interaction.editReply === "function") {
        await interaction.deferUpdate();
        return enviarConImagen(interaction, "editReply", await construir(), { animada: true, cuerpo: cuerpoEdicion });
    }
    if (!edicion && typeof interaction.deferReply === "function" && typeof interaction.editReply === "function") {
        await interaction.deferReply(efimero ? { flags: MessageFlags.Ephemeral } : undefined);
        return enviarConImagen(interaction, "editReply", await construir(), { animada: true, cuerpo: cuerpoNueva });
    }
    const payload = await construir();
    if (edicion) return interaction.update(payload);
    if (efimero) return interaction.reply({ ...payloadV2(payload), flags: numeroFlags(payload?.flags) | FLAG_V2 | MessageFlags.Ephemeral });
    return interaction.reply(payload);
}

/** La portada de /tienda: nueva con `/tienda` o editando al volver con «◀ Secciones». */
const responderPortada = responderPantalla;

/** El catálogo de /tienda: siempre edita el mensaje desde el que se pulsó. */
const responderCatalogo = (interaction, construir, opciones = {}) =>
    responderPantalla(interaction, construir, { edicion: true, ...opciones });

/** El inventario de /tienda: siempre edita el mensaje desde el que se pulsó. */
const responderInventario = (interaction, construir, opciones = {}) =>
    responderPantalla(interaction, construir, { edicion: true, ...opciones });

module.exports = { responderPantalla, responderPortada, responderCatalogo, responderInventario, cuerpoNueva, cuerpoEdicion };
