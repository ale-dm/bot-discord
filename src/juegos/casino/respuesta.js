// Envío común de las mesas dibujadas de /casino: adjunta la imagen al panel y, si falla la subida, reintenta solo
// con el texto. Al editar siempre manda un `attachments: []` nuevo para que no quede la imagen anterior.
const { FLAG_V2, aV2, conImagen, esV2 } = require("../../paneles/v2");
const { edicionV2 } = require("../../paneles/v2Comun");
const { conGaleria, cuerpoConAdjunto, adjuntoDe } = require("../../discord/envios/salasComun");
const { avisoPrivado } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const logCasino = createLogger("Casino");
const METODOS_EDICION = new Set(["update", "editReply"]);

function cuerpoEdicion(metodo, payload) {
    return METODOS_EDICION.has(metodo) ? edicionV2(esV2(payload) ? payload : aV2(payload)) : payload;
}

async function enviar(interaction, metodo, payload, { log, etiqueta = "la partida" } = {}) {
    try {
        return (await interaction[metodo](cuerpoEdicion(metodo, payload))) ?? true;
    } catch (e) {
        log?.warn(`No se pudo responder al jugador de ${etiqueta}: ${e.message}`);
        return null;
    }
}

/**
 * Como `responderConImagen`, pero devuelve `{ ok, conImagen, mensaje }`: el mensaje de Discord sirve para
 * conservar el adjunto en ediciones posteriores sin volver a subirlo.
 */
async function responderConImagenDetalle(
    interaction,
    metodo,
    { payload, imagen = null, nombre = "imagen.png", log, etiqueta = "la partida" } = {},
) {
    if (imagen) {
        try {
            const conFoto = conImagen(payload, imagen, { nombre });
            const cuerpo = METODOS_EDICION.has(metodo) ? edicionV2(conFoto) : conFoto;
            const mensaje = await interaction[metodo](cuerpo);
            return { ok: true, conImagen: true, mensaje: mensaje ?? true };
        } catch (e) {
            log?.warn(`No se pudo enviar la imagen de ${etiqueta}: ${e.message}`);
        }
    }
    try {
        const mensaje = await interaction[metodo](cuerpoEdicion(metodo, payload));
        return { ok: true, conImagen: false, mensaje: mensaje ?? true };
    } catch (e) {
        log?.warn(`No se pudo responder al jugador de ${etiqueta}: ${e.message}`);
        return { ok: false, conImagen: false, mensaje: null };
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

/**
 * Edita solo el texto y los botones del mensaje conservando su adjunto ya subido: lo referencia con su `id` y
 * `filename` en `attachments` y en la galería, sin mandar `files` (#1040).
 */
async function editarSoloTextoConAdjunto(
    interaction,
    metodo,
    { payload, adjunto, nombre = "imagen.png", log, etiqueta = "la partida" } = {},
) {
    if (!adjunto?.id) return null;
    try {
        const base = esV2(payload) ? payload : aV2(payload);
        conGaleria(base, nombre);
        const cuerpo = cuerpoConAdjunto(base, { id: adjunto.id, filename: adjunto.filename || nombre });
        return (await interaction[metodo](cuerpo)) ?? true;
    } catch (e) {
        log?.warn(`No se pudo editar el texto con el adjunto de ${etiqueta}: ${e.message}`);
        return null;
    }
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

/**
 * Primera respuesta de una partida: difiere antes de dibujar y envía con `mostrar(metodo)`. Devuelve si se mostró,
 * para que quien llama devuelva la apuesta o avise en privado reutilizando `avisoPrivado` (#1059, #1060).
 */
async function responderInicio(interaction, { log, etiqueta = "la partida" } = {}, mostrar) {
    const diferido = await diferirInicio(interaction, { log, etiqueta });
    const metodo = diferido ? "editReply" : "reply";
    try {
        const resultado = await mostrar(metodo, { diferido, metodo });
        return { ok: resultado !== false && resultado !== null, diferido, metodo };
    } catch (e) {
        log?.warn(`No se pudo responder al jugador de ${etiqueta}: ${e.message}`);
        return { ok: false, diferido, metodo };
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

/** Opciones de `extra` sin las que solo valen para una respuesta directa (ya van en el diferido). */
function sinOpcionesDeRespuesta(extra) {
    if (!extra) return {};
    const { flags: _flags, withResponse: _withResponse, fetchReply: _fetchReply, ephemeral: _ephemeral, ...resto } = extra;
    return resto;
}

/** Difiere la portada antes de dibujar la cabecera. Devuelve si se difirió. */
async function diferirPortada(interaction, metodo, extra) {
    if (metodo === "reply") {
        if (!interaction || typeof interaction.deferReply !== "function" || typeof interaction.editReply !== "function") return false;
        const opciones = {};
        if (extra?.flags !== undefined) opciones.flags = extra.flags;
        if (extra?.withResponse !== undefined) opciones.withResponse = extra.withResponse;
        try {
            if (Object.keys(opciones).length) await interaction.deferReply(opciones);
            else await interaction.deferReply();
            return true;
        } catch (e) {
            logCasino.warn(`No se pudo diferir la portada del casino: ${e.message}`);
            return false;
        }
    }
    if (metodo === "update") {
        if (!interaction || typeof interaction.deferUpdate !== "function" || typeof interaction.editReply !== "function") return false;
        try {
            await interaction.deferUpdate();
            return true;
        } catch (e) {
            logCasino.warn(`No se pudo diferir la portada del casino: ${e.message}`);
            return false;
        }
    }
    return false;
}

/**
 * Envía la portada de /casino con su cabecera dibujada. Difiere antes de dibujar; si no se puede dibujar o subir la
 * imagen, repite sin ella. La pantalla nunca deja de salir por culpa de la cabecera (#1010, #1049).
 */
async function responderPortada(interaction, metodo, { userId, guildId = null, extra = {} } = {}) {
    const { buildHome } = require("../../paneles/casino");
    const diferido = await diferirPortada(interaction, metodo, extra);
    const accion = diferido ? "editReply" : metodo;
    const extraPayload = diferido && metodo === "reply" ? sinOpcionesDeRespuesta(extra) : extra;
    let payload = null;
    try {
        payload = await buildHome(userId, guildId);
    } catch (e) {
        logCasino.warn(`No se pudo preparar la portada del casino: ${e.message}`);
    }
    const preparar = (datos) => {
        const salida = conExtra(datos, extraPayload);
        return METODOS_EDICION.has(accion) && (Number(salida.flags) & FLAG_V2) === FLAG_V2 ? edicionV2(salida) : salida;
    };
    if (payload) {
        try {
            return (await interaction[accion](preparar(payload))) ?? true;
        } catch (e) {
            logCasino.warn(`No se pudo subir la cabecera de la portada: ${e.message}`);
        }
    }
    try {
        const sinImagen = await buildHome(userId, guildId, { cabecera: false });
        return (await interaction[accion](preparar(sinImagen))) ?? true;
    } catch (e) {
        logCasino.warn(`No se pudo enviar la portada del casino sin cabecera: ${e.message}`);
        if (diferido) {
            await avisoPrivado(interaction, "❌ No se pudo mostrar la portada del casino.", {
                diferido: true,
                metodo: metodo === "update" ? "deferUpdate" : "deferReply",
                log: logCasino,
            });
        }
        return null;
    }
}

module.exports = {
    enviar,
    responderConImagen,
    responderConImagenDetalle,
    editarSoloTextoConAdjunto,
    adjuntoDe,
    responderConEscena,
    responderPortada,
    diferirInicio,
    responderInicio,
};
