// Envío de las pantallas de /perfil con su imagen dibujada (#684): prepara la tarjeta o la cabecera (o reutiliza el
// adjunto ya subido si no cambia), mide dibujo y envío en ms y KB, y si falla el dibujo o la subida manda el
// respaldo sin imagen. Lo usan respuestaV2, dinero y color para no repetir la lógica en cada pantalla.
const { createLogger } = require("../../core/logger");
const {
    metaDe,
    nombreDeImagen,
    adjuntoEnMensaje,
    leerImagenDeCache,
    guardarImagenEnCache,
    payloadConImagenNueva,
    payloadConAdjuntoReutilizado,
    aplicarTituloConImagen,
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

/** Imagen genérica de un panel: nombre por datos, caché y reutilización; la dibuja `meta.dibujar()`. */
async function prepararGenerica(interaction, payload, meta) {
    const extension = meta.extension || "png";
    const nombre = nombreDeImagen(meta.prefijo || "perfil-imagen", meta.datos || {}, extension);
    const existente = adjuntoEnMensaje(interaction.message, nombre);
    if (existente) {
        return { payload: payloadConAdjuntoReutilizado(payload, nombre, existente), nombre, bytes: 0, reutilizada: true };
    }
    let buffer = meta.cache === false ? null : leerImagenDeCache(nombre);
    if (!buffer) {
        buffer = await meta.dibujar();
        if (meta.cache !== false) guardarImagenEnCache(nombre, buffer);
    }
    return { payload: payloadConImagenNueva(payload, buffer, nombre), nombre, bytes: buffer.length, reutilizada: false };
}

function prepararPorTipo(interaction, payload, meta, animada) {
    if (meta.tipo === "tarjeta") return prepararTarjeta(interaction, payload, meta, { animada });
    if (meta.tipo === "imagen") return prepararGenerica(interaction, payload, meta);
    return prepararCabecera(interaction, payload, meta);
}

async function prepararImagen(interaction, payload, { animada = false } = {}) {
    const meta = metaDe(payload);
    if (!meta) return { payload, conImagen: false, fallback: null, info: null };
    if (!interaction?.guild) {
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
    const reuso = info.reutilizada ? " (adjunto reutilizado)" : "";
    const sinImagen = conImagen ? "" : " (sin imagen)";
    log.info(`${info.etiqueta}: dibujo ${info.msDibujo} ms · envío ${msEnvio} ms · ${kb} KB${reuso}${sinImagen}`);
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

module.exports = { prepararImagen, enviarConImagen, registrarEnvio, prepararGenerica };
