// Envío común de las mesas dibujadas de /casino: adjunta la imagen al panel y, si falla la subida, reintenta solo
// con el texto. Al editar siempre manda un `attachments: []` nuevo para que no quede la imagen anterior.
const { conImagen } = require("../../paneles/v2");

const METODOS_EDICION = new Set(["update", "editReply"]);

async function enviar(interaction, metodo, payload, { log, etiqueta = "la partida" } = {}) {
    const cuerpo = METODOS_EDICION.has(metodo) ? { ...payload, attachments: [] } : payload;
    try {
        return (await interaction[metodo](cuerpo)) ?? true;
    } catch (e) {
        log?.warn(`No se pudo responder al jugador de ${etiqueta}: ${e.message}`);
        return null;
    }
}

/** Envía `payload` con `imagen` (si la hay); si el envío con adjunto falla, lo reintenta con el texto sin imagen. */
async function responderConImagen(
    interaction,
    metodo,
    { payload, imagen = null, nombre = "imagen.png", log, etiqueta = "la partida" } = {},
) {
    if (imagen) {
        try {
            return (await interaction[metodo](conImagen(payload, imagen, { nombre }))) ?? true;
        } catch (e) {
            log?.warn(`No se pudo enviar la imagen de ${etiqueta}: ${e.message}`);
        }
    }
    return enviar(interaction, metodo, payload, { log, etiqueta });
}

/** Dibuja la escena (si falla, se sigue sin imagen) y la envía con `payload`, con el respaldo sin adjunto de siempre. */
async function responderConEscena(interaction, metodo, { payload, dibujar, nombre = "imagen.png", log, etiqueta = "la partida" } = {}) {
    let imagen = null;
    if (dibujar) {
        try {
            imagen = await dibujar();
        } catch (e) {
            log?.warn(`No se pudo dibujar ${etiqueta}: ${e.message}`);
        }
    }
    return responderConImagen(interaction, metodo, { payload, imagen, nombre, log, etiqueta });
}

module.exports = { enviar, responderConImagen, responderConEscena };
