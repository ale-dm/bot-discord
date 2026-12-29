// 🖼️ Piezas comunes para poner una imagen en una pantalla V2 de /perfil (#684), reutilizables por el resto de
// imágenes del panel (#1074, #1075, #1077): nombre derivado de los datos, cachés acotadas, descarga del avatar con
// límite y adjunto que se conserva en las ediciones si la imagen no cambia.
const crypto = require("crypto");
const { AttachmentBuilder, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, TextDisplayBuilder } = require("discord.js");
const { adjuntoDe } = require("../../discord/envios/salasComun");
const { datoDe } = require("../v2Comun");

const META = Symbol.for("elduende.perfilImagen");
const LIMITE_AVATAR_MS = 1500;
const LIMITE_ANIMACION_MS = 2000;
const MAX_AVATARES = 64;
const MAX_IMAGENES = 32;

const avatares = new Map();
const imagenes = new Map();

/** Miembro de `usuarioId` en el servidor; si no se encuentra y es quien pulsa, su miembro de la interacción. */
async function miembroDe(interaction, usuarioId) {
    const miembro = await obtenerMiembro(interaction?.guild, usuarioId);
    if (miembro) return miembro;
    return String(usuarioId) === String(interaction?.user?.id) && interaction?.member ? interaction.member : null;
}

/** URL del avatar del miembro en PNG (`tamano` px, 128 por defecto; null si no hay miembro). */
function urlAvatar(member, tamano = 128) {
    return member?.user?.displayAvatarURL?.({ size: tamano, extension: "png" }) || null;
}

/** Entero truncado (admite negativos, como el patrimonio); 0 si no es un número finito. */
function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.floor(n) : 0;
}

/** Entero no negativo (recuentos de logros): 0 si no es un número finito o es negativo. */
function enteroPositivo(valor) {
    return Math.max(0, entero(valor));
}

/** Marca un payload con lo que necesita para poner su imagen (no se serializa: es un Symbol). */
function marcarMeta(payload, meta) {
    payload[META] = meta;
    return payload;
}

function metaDe(payload) {
    return payload?.[META] || null;
}

function normalizar(valor) {
    if (Array.isArray(valor)) return valor.map(normalizar);
    if (!valor || typeof valor !== "object") return valor;
    const salida = {};
    for (const clave of Object.keys(valor).sort()) {
        if (valor[clave] !== undefined) salida[clave] = normalizar(valor[clave]);
    }
    return salida;
}

/** Nombre estable de la imagen a partir de los datos (mismos datos, mismo nombre: se puede reutilizar el adjunto). */
function nombreDeImagen(prefijo, datos, extension = "png") {
    const hash = crypto
        .createHash("sha1")
        .update(JSON.stringify(normalizar(datos)))
        .digest("hex")
        .slice(0, 12);
    return `${prefijo}-${hash}.${extension}`;
}

function guardarCache(mapa, clave, valor, max) {
    if (mapa.has(clave)) mapa.delete(clave);
    mapa.set(clave, valor);
    while (mapa.size > max) mapa.delete(mapa.keys().next().value);
    return valor;
}

function leerCache(mapa, clave) {
    if (!mapa.has(clave)) return null;
    const valor = mapa.get(clave);
    mapa.delete(clave);
    mapa.set(clave, valor);
    return valor;
}

/** Vacía las cachés de avatares e imágenes (útil en tests). */
function limpiarCachesImagen() {
    avatares.clear();
    imagenes.clear();
}

function guardarImagenEnCache(nombre, buffer) {
    return guardarCache(imagenes, nombre, buffer, MAX_IMAGENES);
}

function leerImagenDeCache(nombre) {
    return leerCache(imagenes, nombre);
}

/** Resuelve o rechaza `promesa` como mucho en `ms`, sin dejar el temporizador colgado. */
async function conLimite(promesa, ms, mensaje = "tiempo agotado") {
    let temporizador;
    try {
        return await Promise.race([
            promesa,
            new Promise((_, rechazar) => {
                temporizador = setTimeout(() => rechazar(new Error(mensaje)), ms);
                if (temporizador.unref) temporizador.unref();
            }),
        ]);
    } finally {
        clearTimeout(temporizador);
    }
}

async function descargarAvatar(url) {
    if (!url || typeof global.fetch !== "function") return null;
    const control = new AbortController();
    const abortar = setTimeout(() => control.abort(), LIMITE_AVATAR_MS);
    if (abortar.unref) abortar.unref();
    try {
        const respuesta = await conLimite(Promise.resolve(global.fetch(url, { signal: control.signal })), LIMITE_AVATAR_MS, "avatar");
        if (!respuesta || respuesta.ok === false || typeof respuesta.arrayBuffer !== "function") return null;
        const datos = Buffer.from(await respuesta.arrayBuffer());
        return datos.length ? datos : null;
    } catch {
        return null;
    } finally {
        clearTimeout(abortar);
    }
}

/** Bytes del avatar (Buffer PNG) con caché acotada; si tarda más de 1,5 s o falla, null y se dibuja la inicial. */
async function cargarAvatar(url) {
    if (!url) return null;
    if (avatares.has(url)) return await leerCache(avatares, url);
    // Solo se guarda el avatar descargado: un fallo o un tiempo agotado no deja a la persona sin avatar hasta reiniciar.
    const promesa = descargarAvatar(url)
        .catch(() => null)
        .then((buffer) => {
            if (!buffer) {
                if (avatares.get(url) === promesa) avatares.delete(url);
                return null;
            }
            guardarCache(avatares, url, buffer, MAX_AVATARES);
            return buffer;
        });
    guardarCache(avatares, url, promesa, MAX_AVATARES);
    return promesa;
}

function clonarComponente(componente) {
    const dato = datoDe(componente);
    if (dato && dato.type === 17) return new ContainerBuilder(dato);
    return componente;
}

/** Copia un payload V2 para añadirle la galería sin tocar el original (el respaldo sin imagen sigue limpio). */
function clonarPayload(payload) {
    const copia = { ...payload };
    if (Array.isArray(payload.components)) copia.components = payload.components.map(clonarComponente);
    return copia;
}

function agregarGaleria(payload, nombre, descripcion = null) {
    const caja = payload?.components?.[0];
    if (!caja || typeof caja.spliceComponents !== "function") return payload;
    const item = new MediaGalleryItemBuilder().setURL(`attachment://${nombre}`);
    if (descripcion) item.setDescription(String(descripcion).slice(0, 1024));
    const galeria = new MediaGalleryBuilder().addItems(item);
    caja.spliceComponents(0, 0, galeria);
    return payload;
}

function payloadConImagenNueva(payload, buffer, nombre, descripcion = null) {
    const copia = agregarGaleria(clonarPayload(payload), nombre, descripcion);
    delete copia[META];
    return { ...copia, files: [new AttachmentBuilder(buffer, { name: nombre })], attachments: [] };
}

function payloadConAdjuntoReutilizado(payload, nombre, adjunto, descripcion = null) {
    const copia = agregarGaleria(clonarPayload(payload), nombre, descripcion);
    delete copia[META];
    const { files: _files, ...resto } = copia;
    return { ...resto, attachments: [{ id: String(adjunto.id), filename: String(adjunto.filename || nombre) }] };
}

/** El adjunto ya subido al mensaje si su nombre (derivado de los datos) coincide con el que toca. */
function adjuntoEnMensaje(message, nombre) {
    if (!message) return null;
    const ref = adjuntoDe(message, nombre);
    return ref && ref.id && ref.filename === nombre ? ref : null;
}

function esTitulo(componente, titulo) {
    if (!titulo) return false;
    const dato = datoDe(componente);
    if (!dato || typeof dato !== "object") return false;
    if (dato.type === 10) return dato.content === titulo;
    if (dato.type === 9) return (dato.components || []).some((hijo) => hijo?.type === 10 && hijo.content === titulo);
    return false;
}

/** Con la imagen ya puesta, quita el título de texto (para no repetirlo) y deja solo lo que la cabecera no enseña. */
function aplicarTituloConImagen(payload, meta) {
    if (!meta?.ocultarTitulo) return payload;
    const caja = payload?.components?.[0];
    if (!caja || typeof caja.toJSON !== "function") return payload;
    let componentes = caja.toJSON().components || [];
    const indice = componentes.findIndex((c) => esTitulo(c, meta.tituloPayload));
    if (indice >= 0) caja.spliceComponents(indice, 1);
    if (meta.extraTitulo) {
        componentes = caja.toJSON().components || [];
        const galeria = componentes.findIndex((c) => c.type === 12);
        const extra = String(meta.extraTitulo)
            .split("\n")
            .map((linea) => `-# ${linea}`)
            .join("\n");
        caja.spliceComponents(galeria >= 0 ? galeria + 1 : 0, 0, new TextDisplayBuilder().setContent(extra));
    }
    return payload;
}

async function obtenerMiembro(guild, userId) {
    const cache = guild?.members?.cache;
    const enCache = cache?.get?.(userId);
    if (enCache) return enCache;
    if (typeof guild?.members?.fetch !== "function") return null;
    try {
        return await guild.members.fetch(userId);
    } catch {
        return null;
    }
}

module.exports = {
    LIMITE_ANIMACION_MS,
    miembroDe,
    urlAvatar,
    entero,
    enteroPositivo,
    marcarMeta,
    metaDe,
    nombreDeImagen,
    limpiarCachesImagen,
    guardarImagenEnCache,
    leerImagenDeCache,
    conLimite,
    cargarAvatar,
    payloadConImagenNueva,
    payloadConAdjuntoReutilizado,
    adjuntoEnMensaje,
    aplicarTituloConImagen,
    obtenerMiembro,
};
