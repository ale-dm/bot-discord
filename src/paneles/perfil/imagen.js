// Envío de las pantallas de /perfil con su imagen dibujada (#684/#1074): prepara la tarjeta, la cabecera o una
// escena (podio, camino del pase...), reutiliza el adjunto ya subido si no cambia, mide dibujo y envío en ms y KB,
// y si falla el dibujo o la subida manda el respaldo sin imagen. Lo usan respuestaV2, dinero y color.
const { createLogger } = require("../../core/logger");
const {
    metaDe,
    nombreDeImagen,
    adjuntoEnMensaje,
    leerImagenDeCache,
    guardarImagenEnCache,
    conLimite,
    payloadConImagenNueva,
    payloadConAdjuntoReutilizado,
    aplicarTituloConImagen,
    LIMITE_ANIMACION_MS,
} = require("./imagenBase");
const { prepararCabecera } = require("./imagenCabecera");
const { prepararTarjeta } = require("./imagenTarjeta");

const log = createLogger("PerfilImagen");

const msDesde = (inicio) => Math.round(performance.now() - inicio);

function infoBase(meta, msDibujo, fallo = false) {
    return {
        etiqueta: meta.etiqueta || (meta.tipo === "tarjeta" ? "tarjeta" : meta.tipo === "cabecera" ? "cabecera" : "imagen"),
        bytes: 0,
        msDibujo,
        reutilizada: false,
        fallo,
    };
}

function nombreEscena(meta, datos, animada) {
    const extension = animada ? "gif" : meta.extension || "png";
    const prefijo = animada ? meta.prefijoAnimada || `${meta.prefijo || "perfil-imagen"}-animada` : meta.prefijo || "perfil-imagen";
    return nombreDeImagen(prefijo, datos || {}, extension);
}

function reuso(payload, nombre, adjunto, animada = false, descripcion = null) {
    return {
        payload: payloadConAdjuntoReutilizado(payload, nombre, adjunto, descripcion),
        nombre,
        bytes: 0,
        reutilizada: true,
        ...(animada ? { animada: true } : {}),
    };
}

function nueva(payload, buffer, nombre, animada = false, descripcion = null) {
    return {
        payload: payloadConImagenNueva(payload, buffer, nombre, descripcion),
        nombre,
        bytes: buffer.length,
        reutilizada: false,
        ...(animada ? { animada: true } : {}),
    };
}

function descripcionDe(meta, datos) {
    const valor = meta?.descripcion;
    if (typeof valor === "function") return valor(datos);
    return valor ? String(valor) : null;
}

async function escenaAnimada(interaction, payload, meta, prep, datos) {
    const nombre = nombreEscena(meta, datos, true);
    const descripcion = descripcionDe(meta, datos);
    const existente = adjuntoEnMensaje(interaction.message, nombre);
    if (existente) return reuso(payload, nombre, existente, true, descripcion);
    const puedeCache = prep.cachear !== false && meta.cache !== false;
    let gif = puedeCache ? leerImagenDeCache(nombre) : null;
    if (!gif) {
        try {
            gif = await conLimite(
                meta.gif(prep.dibujo),
                meta.limiteAnimacionMs || LIMITE_ANIMACION_MS,
                "La animación ha tardado demasiado",
            );
            if (puedeCache) guardarImagenEnCache(nombre, gif);
        } catch (e) {
            log.warn(`No se pudo animar ${meta.etiqueta || "la imagen"}; sale fija: ${e.message}`);
            return null;
        }
    }
    return nueva(payload, gif, nombre, true, descripcion);
}

async function escenaFija(interaction, payload, meta, prep, datos) {
    const nombre = nombreEscena(meta, datos, false);
    const descripcion = descripcionDe(meta, datos);
    const existente = adjuntoEnMensaje(interaction.message, nombre);
    if (existente) return reuso(payload, nombre, existente, false, descripcion);
    const puedeCache = prep.cachear !== false && meta.cache !== false;
    let buffer = puedeCache ? leerImagenDeCache(nombre) : null;
    if (!buffer) {
        buffer = await meta.png(prep.dibujo);
        if (puedeCache) guardarImagenEnCache(nombre, buffer);
    }
    return nueva(payload, buffer, nombre, false, descripcion);
}

/**
 * Imagen genérica de un panel (#1074): nombre por datos, caché y reutilización; la dibuja `meta.png(dibujo)` (y
 * `meta.gif(dibujo)` si se pide animada). `meta.preparar(interaction)` resuelve apodos/avatares y devuelve los
 * datos del nombre, los del dibujo y si se puede guardar en caché; `meta.datos` permite reutilizar sin resolver.
 */
async function prepararGenerica(interaction, payload, meta, { animada = false } = {}) {
    const quiereAnimada = Boolean(animada && typeof meta.gif === "function");
    if (meta.datos) {
        const nombre = nombreEscena(meta, meta.datos, quiereAnimada);
        const existente = adjuntoEnMensaje(interaction.message, nombre);
        if (existente) return reuso(payload, nombre, existente, quiereAnimada, descripcionDe(meta, meta.datos));
    }
    const prep = meta.preparar
        ? await meta.preparar(interaction)
        : { datos: meta.datos || {}, dibujo: meta.dibujo || null, cachear: meta.cache !== false };
    const datos = prep.datos || {};
    if (quiereAnimada) {
        const animadaRes = await escenaAnimada(interaction, payload, meta, prep, datos);
        if (animadaRes) return animadaRes;
    }
    return escenaFija(interaction, payload, meta, prep, datos);
}

function prepararPorTipo(interaction, payload, meta, animada) {
    if (meta.tipo === "tarjeta") return prepararTarjeta(interaction, payload, meta, { animada });
    if (meta.tipo === "imagen") return prepararGenerica(interaction, payload, meta, { animada });
    return prepararCabecera(interaction, payload, meta);
}

async function prepararImagen(interaction, payload, { animada = false } = {}) {
    const meta = metaDe(payload);
    if (!meta) return { payload, conImagen: false, fallback: null, info: null };
    if (!interaction?.guild && !meta.permitirSinGuild) {
        return { payload, conImagen: false, fallback: meta.sinImagen || null, info: null };
    }
    const inicio = performance.now();
    try {
        const resultado = await prepararPorTipo(interaction, payload, meta, animada);
        if (!resultado) {
            return { payload, conImagen: false, fallback: meta.sinImagen || null, info: null };
        }
        const etiqueta =
            meta.etiqueta ||
            (meta.tipo === "tarjeta"
                ? resultado.animada
                    ? "tarjeta animada"
                    : "tarjeta"
                : meta.tipo === "cabecera"
                  ? "cabecera"
                  : "imagen");
        return {
            payload: aplicarTituloConImagen(resultado.payload, meta),
            conImagen: true,
            fallback: meta.sinImagen || null,
            info: {
                etiqueta,
                nombre: resultado.nombre,
                bytes: resultado.bytes,
                msDibujo: msDesde(inicio),
                reutilizada: resultado.reutilizada,
            },
        };
    } catch (e) {
        log.warn(`No se pudo dibujar la imagen del perfil: ${e.message}`);
        return {
            payload,
            conImagen: false,
            fallback: meta.sinImagen || null,
            info: infoBase(meta, msDesde(inicio), true),
        };
    }
}

function registrarEnvio(info, msEnvio, conImagen) {
    if (!info) return;
    const kb = info.bytes ? Math.round(info.bytes / 1024) : 0;
    const adjunto = info.reutilizada ? " (adjunto reutilizado)" : "";
    const sinImagen = conImagen ? "" : " (sin imagen)";
    log.info(`${info.etiqueta}: dibujo ${info.msDibujo} ms · envío ${msEnvio} ms · ${kb} KB${adjunto}${sinImagen}`);
}

/**
 * Prepara la imagen del payload (si lleva meta) y lo envía con `interaction[metodo]`. `cuerpo` adapta el payload al
 * método (edición V2 conservando adjuntos, V2 nuevo...). Si la subida falla, reintenta con el respaldo sin imagen.
 */
async function enviarConImagen(interaction, metodo, payload, { animada = false, cuerpo = (p) => p } = {}) {
    const prep = await prepararImagen(interaction, payload, { animada });
    if (!prep.conImagen) {
        const alternativa = prep.fallback ? await prep.fallback() : prep.payload;
        const inicioAlternativa = performance.now();
        const resultado = await interaction[metodo](cuerpo(alternativa));
        registrarEnvio(prep.info, msDesde(inicioAlternativa), false);
        return resultado;
    }
    const inicio = performance.now();
    try {
        const resultado = await interaction[metodo](cuerpo(prep.payload));
        registrarEnvio(prep.info, msDesde(inicio), true);
        return resultado;
    } catch (e) {
        log.warn(`No se pudo enviar la imagen del perfil (${prep.info?.nombre || "imagen"}): ${e.message}`);
        const alternativa = prep.fallback ? await prep.fallback() : payload;
        const inicioRespaldo = performance.now();
        const resultado = await interaction[metodo](cuerpo(alternativa));
        registrarEnvio({ ...prep.info, bytes: 0 }, msDesde(inicioRespaldo), false);
        return resultado;
    }
}

module.exports = {
    prepararImagen,
    enviarConImagen,
};
