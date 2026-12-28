// Piezas comunes de las salas de /casino en Discord (#1018): publicar y editar en Components V2 con su escena
// dibujada, con respaldo sin imagen si falla el dibujo o la subida, editar solo el texto conservando el adjunto y
// convertir mensajes antiguos en embed al editarlos (limpiando content, embeds y adjuntos viejos).
const { ComponentType, MediaGalleryBuilder, MediaGalleryItemBuilder } = require("discord.js");
const { conImagen, esV2 } = require("../../paneles/v2");
const { edicionV2 } = require("../../paneles/v2Comun");

const METODOS_EDICION = new Set(["update", "editReply"]);

const esEdicion = (metodo) => METODOS_EDICION.has(metodo);

/** El payload de edición: en V2 siempre sin content ni embeds; con `conservarAdjuntos` no manda `attachments: []`. */
function cuerpoEdicion(payload, conservarAdjuntos = false) {
    return conservarAdjuntos ? { ...payload, content: null, embeds: [] } : edicionV2(payload);
}

/** Añade la galería que referencia `attachment://<nombre>` sin subir un fichero nuevo (conserva el adjunto actual). */
function conGaleria(payload, nombre) {
    const contenedor = payload?.components?.[0];
    if (!contenedor || typeof contenedor.spliceComponents !== "function") return payload;
    const galeria = new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${nombre}`));
    const indice = contenedor.components.findIndex((c) => {
        const dato = typeof c.toJSON === "function" ? c.toJSON() : c;
        return dato?.type === ComponentType.ActionRow;
    });
    contenedor.spliceComponents(indice < 0 ? contenedor.components.length : indice, 0, galeria);
    return payload;
}

async function dibujarSiSePuede(dibujar, log, etiqueta) {
    if (!dibujar) return null;
    try {
        return await dibujar();
    } catch (e) {
        log?.warn(`No se pudo dibujar ${etiqueta}: ${e.message}`);
        return null;
    }
}

async function editarPayload(client, destino, payload, { log, etiqueta }) {
    if (!destino?.channelId || !destino?.messageId) return false;
    try {
        const canal = await client.channels.fetch(destino.channelId);
        if (!canal?.messages?.edit) return false;
        await canal.messages.edit(destino.messageId, payload);
        return true;
    } catch (e) {
        log?.debug(`No se pudo editar ${etiqueta} ${destino.id ?? ""}: ${e.message}`);
        return false;
    }
}

/**
 * Edita el mensaje de una sala con su escena nueva (o solo el texto si falla el dibujo o la subida). Siempre limpia
 * content, embeds y adjuntos viejos, así que un mensaje antiguo en embed pasa a V2. Devuelve si quedó la imagen.
 */
async function editarConEscena(client, destino, { crearPayload, dibujar, nombre = "sala.png", log, etiqueta = "la sala" }) {
    const imagen = await dibujarSiSePuede(dibujar, log, etiqueta);
    if (imagen) {
        const conFoto = conImagen(crearPayload(), imagen, { nombre });
        if (await editarPayload(client, destino, cuerpoEdicion(conFoto), { log, etiqueta })) return true;
    }
    await editarPayload(client, destino, cuerpoEdicion(crearPayload()), { log, etiqueta });
    return false;
}

/** Edita solo el texto de una sala. Con `conservarAdjunto`, mantiene la escena que ya tenga el mensaje. */
async function editarSoloTexto(
    client,
    destino,
    { crearPayload, conservarAdjunto = false, nombre = "sala.png", log, etiqueta = "la sala" },
) {
    const payload = crearPayload();
    if (conservarAdjunto) conGaleria(payload, nombre);
    return editarPayload(client, destino, cuerpoEdicion(payload, conservarAdjunto), { log, etiqueta });
}

/** Publica una sala en un canal con su escena, con respaldo sin imagen; propaga el error si Discord no responde. */
async function enviarConEscena(canal, { crearPayload, dibujar, nombre = "sala.png", log, etiqueta = "la sala" }) {
    if (!canal?.send) throw new Error(`No hay canal para publicar ${etiqueta}`);
    const imagen = await dibujarSiSePuede(dibujar, log, etiqueta);
    if (imagen) {
        try {
            return await canal.send(conImagen(crearPayload(), imagen, { nombre }));
        } catch (e) {
            log?.warn(`No se pudo enviar la imagen de ${etiqueta}: ${e.message}`);
        }
    }
    return canal.send(crearPayload());
}

/** Responde con una sala en V2 y su escena; si falla la imagen, repite sin ella; propaga si Discord no responde. */
async function responderConEscena(interaction, metodo, { crearPayload, dibujar, nombre = "sala.png", log, etiqueta = "la sala" }) {
    const cuerpo = (payload) => (esEdicion(metodo) ? cuerpoEdicion(payload) : payload);
    const imagen = await dibujarSiSePuede(dibujar, log, etiqueta);
    if (imagen) {
        try {
            return (await interaction[metodo](cuerpo(conImagen(crearPayload(), imagen, { nombre })))) ?? true;
        } catch (e) {
            log?.warn(`No se pudo enviar la imagen de ${etiqueta}: ${e.message}`);
        }
    }
    return (await interaction[metodo](cuerpo(crearPayload()))) ?? true;
}

module.exports = {
    conGaleria,
    editarConEscena,
    editarSoloTexto,
    enviarConEscena,
    responderConEscena,
    cuerpoEdicion,
    esV2,
};
