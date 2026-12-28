// Envío común de las mesas dibujadas de /casino: adjunta la imagen al panel y, si falla la subida, reintenta solo
// con el texto. Al editar siempre manda un `attachments: []` nuevo para que no quede la imagen anterior.
const { FLAG_V2, aV2, conImagen, esV2 } = require("../../paneles/v2");
const { edicionV2 } = require("../../paneles/v2Comun");
const { createLogger } = require("../../core/logger");

const logCasino = createLogger("Casino");
const METODOS_EDICION = new Set(["update", "editReply"]);

async function enviar(interaction, metodo, payload, { log, etiqueta = "la partida" } = {}) {
    const yaV2 = esV2(payload);
    const cuerpo = METODOS_EDICION.has(metodo) ? edicionV2(yaV2 ? payload : aV2(payload)) : payload;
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
            const conFoto = conImagen(payload, imagen, { nombre });
            const cuerpo = METODOS_EDICION.has(metodo) ? edicionV2(conFoto) : conFoto;
            return (await interaction[metodo](cuerpo)) ?? true;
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

/** Difiere la respuesta inicial dentro de los 3 s de Discord (ante un dibujo lento). Devuelve si se difirió. */
async function diferirInicio(interaction, { log, etiqueta = "la partida" } = {}) {
    if (!interaction || typeof interaction.deferReply !== "function") return false;
    try {
        await interaction.deferReply();
        return true;
    } catch (e) {
        log?.warn(`No se pudo diferir la respuesta de ${etiqueta}: ${e.message}`);
        return false;
    }
}

/** Combina los flags de `extra` con los del payload (V2) sin perder el de Components V2. */
function conExtra(payload, extra) {
    const salida = { ...payload, ...extra };
    if (extra && extra.flags !== undefined) {
        salida.flags = (Number(payload.flags) || 0) | (Number(extra.flags) || 0);
    }
    return salida;
}

/**
 * Envía la portada de /casino con su cabecera dibujada. Si no se puede dibujar o subir la imagen, repite sin ella;
 * la pantalla nunca deja de salir por culpa de la cabecera (#1010).
 */
async function responderPortada(interaction, metodo, { userId, guildId = null, extra = {} } = {}) {
    const { buildHome } = require("../../paneles/casino");
    let payload = null;
    try {
        payload = await buildHome(userId, guildId);
    } catch (e) {
        logCasino.warn(`No se pudo preparar la portada del casino: ${e.message}`);
    }
    const preparar = (datos) => {
        const salida = conExtra(datos, extra);
        return METODOS_EDICION.has(metodo) && (Number(salida.flags) & FLAG_V2) === FLAG_V2 ? edicionV2(salida) : salida;
    };
    if (payload) {
        try {
            return (await interaction[metodo](preparar(payload))) ?? true;
        } catch (e) {
            logCasino.warn(`No se pudo subir la cabecera de la portada: ${e.message}`);
        }
    }
    try {
        const sinImagen = await buildHome(userId, guildId, { cabecera: false });
        return (await interaction[metodo](preparar(sinImagen))) ?? true;
    } catch (e) {
        logCasino.warn(`No se pudo enviar la portada del casino sin cabecera: ${e.message}`);
        return null;
    }
}

module.exports = { enviar, responderConImagen, responderConEscena, responderPortada, diferirInicio };
