// Piezas comunes de las salas de /casino en Discord (#1018): publicar y editar en Components V2 con su escena
// dibujada, con respaldo sin imagen si falla el dibujo o la subida, editar solo el texto conservando el adjunto y
// convertir mensajes antiguos en embed al editarlos (limpiando content, embeds y adjuntos viejos).
const { ComponentType, MediaGalleryBuilder, MediaGalleryItemBuilder } = require("discord.js");
const { conImagen } = require("../../paneles/v2");
const { edicionV2 } = require("../../paneles/v2Comun");

const METODOS_EDICION = new Set(["update", "editReply"]);
const ID_CDN = /\/attachments\/\d+\/(\d+)\/([^/?#]+)/;

const esEdicion = (metodo) => METODOS_EDICION.has(metodo);

/** El payload de edición: en V2 siempre sin content ni embeds (y sin adjuntos viejos si no se indica otra cosa). */
function cuerpoEdicion(payload) {
    return edicionV2(payload);
}

/** El payload de edición que conserva un adjunto ya subido: Discord exige listar `{ id, filename }`. */
function cuerpoConAdjunto(payload, adjunto) {
    return {
        ...payload,
        content: null,
        embeds: [],
        attachments: [{ id: String(adjunto.id), filename: String(adjunto.filename) }],
    };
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

function refDesdeUrl(url) {
    const texto = String(url || "");
    if (texto.startsWith("attachment://")) {
        return { id: null, filename: decodeURIComponent(texto.slice("attachment://".length).split(/[?#]/)[0]) };
    }
    const m = ID_CDN.exec(texto);
    return m ? { id: m[1], filename: decodeURIComponent(m[2]) } : null;
}

/** Saca las referencias de adjunto del mensaje que devuelve Discord (media de la galería o URL de su CDN). */
function refsAdjunto(valor) {
    const refs = [];
    const anotar = (id, filename) => {
        if (!id) return;
        const ref = { id: String(id), filename: String(filename || "archivo") };
        if (!refs.some((x) => x.id === ref.id)) refs.push(ref);
    };
    const coleccion = valor && typeof valor === "object" && !Array.isArray(valor) ? valor.attachments : null;
    if (coleccion) {
        const lista = typeof coleccion.values === "function" ? [...coleccion.values()] : Array.isArray(coleccion) ? coleccion : [];
        for (const a of lista) if (a?.id && (a?.name || a?.filename)) anotar(a.id, a.name || a.filename);
    }
    const vistos = new WeakSet();
    const raiz = valor && typeof valor === "object" && "components" in valor ? valor.components : valor;
    const visitar = (v) => {
        if (!v || typeof v !== "object") return;
        if (vistos.has(v)) return;
        vistos.add(v);
        if (typeof v.toJSON === "function") return visitar(v.toJSON());
        if (Array.isArray(v)) {
            for (const x of v) visitar(x);
            return;
        }
        const media = v.media && typeof v.media === "object" ? v.media : null;
        const url = typeof v.url === "string" ? v.url : typeof media?.url === "string" ? media.url : "";
        const deUrl = refDesdeUrl(url);
        const id = v.attachment_id ?? media?.attachment_id ?? deUrl?.id;
        if (id) anotar(id, v.filename ?? media?.filename ?? deUrl?.filename);
        if (deUrl) anotar(deUrl.id, deUrl.filename);
        for (const hijo of Object.values(v)) visitar(hijo);
    };
    visitar(raiz);
    return refs;
}

function adjuntoDe(resultado, nombre) {
    const refs = refsAdjunto(resultado);
    return refs.find((r) => r.filename === nombre) || refs[0] || null;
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
    if (!destino?.channelId || !destino?.messageId) return { ok: false, mensaje: null };
    try {
        const canal = await client.channels.fetch(destino.channelId);
        if (!canal?.messages?.edit) return { ok: false, mensaje: null };
        const mensaje = await canal.messages.edit(destino.messageId, payload);
        return { ok: true, mensaje };
    } catch (e) {
        log?.debug(`No se pudo editar ${etiqueta} ${destino.id ?? ""}: ${e.message}`);
        return { ok: false, mensaje: null };
    }
}

/**
 * Edita el mensaje de una sala con su escena nueva (o solo el texto si falla el dibujo o la subida). Siempre limpia
 * content, embeds y adjuntos viejos, así que un mensaje antiguo en embed pasa a V2. Devuelve si quedó imagen y la
 * referencia del adjunto para poder conservarlo en las ediciones de solo texto.
 */
async function editarConEscena(client, destino, { crearPayload, dibujar, nombre = "sala.png", log, etiqueta = "la sala" }) {
    const imagen = await dibujarSiSePuede(dibujar, log, etiqueta);
    if (imagen) {
        const conFoto = conImagen(crearPayload(true), imagen, { nombre });
        const { ok, mensaje } = await editarPayload(client, destino, cuerpoEdicion(conFoto), { log, etiqueta });
        if (ok) return { ok: true, imagen: true, adjunto: adjuntoDe(mensaje, nombre) };
    }
    const { ok } = await editarPayload(client, destino, cuerpoEdicion(crearPayload(false)), { log, etiqueta });
    return { ok, imagen: false, adjunto: null };
}

/** Edita solo el texto de una sala; con `adjunto`, referencia (sin resubir) la escena que ya tiene el mensaje. */
async function editarSoloTexto(client, destino, { crearPayload, adjunto = null, nombre = "sala.png", log, etiqueta = "la sala" }) {
    if (!adjunto?.id) {
        const { ok } = await editarPayload(client, destino, cuerpoEdicion(crearPayload(false)), { log, etiqueta });
        return ok;
    }
    const payload = crearPayload(true);
    conGaleria(payload, nombre);
    const cuerpo = cuerpoConAdjunto(payload, { id: adjunto.id, filename: adjunto.filename || nombre });
    const { ok } = await editarPayload(client, destino, cuerpo, { log, etiqueta });
    return ok;
}

/** Publica una sala en un canal con su escena, con respaldo sin imagen; propaga el error si Discord no responde. */
async function enviarConEscena(canal, { crearPayload, dibujar, nombre = "sala.png", log, etiqueta = "la sala" }) {
    if (!canal?.send) throw new Error(`No hay canal para publicar ${etiqueta}`);
    const imagen = await dibujarSiSePuede(dibujar, log, etiqueta);
    if (imagen) {
        try {
            return await canal.send(conImagen(crearPayload(true), imagen, { nombre }));
        } catch (e) {
            log?.warn(`No se pudo enviar la imagen de ${etiqueta}: ${e.message}`);
        }
    }
    return canal.send(crearPayload(false));
}

/** Responde con una sala en V2 y su escena; si falla la imagen, repite sin ella; propaga si Discord no responde. */
async function responderConEscena(interaction, metodo, { crearPayload, dibujar, nombre = "sala.png", log, etiqueta = "la sala" }) {
    const cuerpo = (payload) => (esEdicion(metodo) ? cuerpoEdicion(payload) : payload);
    const imagen = await dibujarSiSePuede(dibujar, log, etiqueta);
    if (imagen) {
        try {
            return (await interaction[metodo](cuerpo(conImagen(crearPayload(true), imagen, { nombre })))) ?? true;
        } catch (e) {
            log?.warn(`No se pudo enviar la imagen de ${etiqueta}: ${e.message}`);
        }
    }
    return (await interaction[metodo](cuerpo(crearPayload(false)))) ?? true;
}

module.exports = {
    conGaleria,
    cuerpoConAdjunto,
    adjuntoDe,
    editarConEscena,
    editarSoloTexto,
    enviarConEscena,
    responderConEscena,
    cuerpoEdicion,
};
