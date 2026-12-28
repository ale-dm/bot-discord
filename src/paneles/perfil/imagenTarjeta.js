// Tarjeta grande de 👤 Perfil (#684): fija al repintar o al volver a la pestaña, y animada (GIF de una sola vez) al
// abrir el perfil. Si la animación tarda más de 2 s o falla, sale la fija; los datos son los mismos que la fija.
const { createLogger } = require("../../core/logger");
const dibujo = require("../perfilDibujo");
const {
    nombreDeImagen,
    cargarAvatar,
    leerImagenDeCache,
    guardarImagenEnCache,
    conLimite,
    payloadConImagenNueva,
    payloadConAdjuntoReutilizado,
    adjuntoEnMensaje,
} = require("./imagenBase");

const log = createLogger("PerfilImagen");
const LIMITE_ANIMACION_MS = 2000;
const ANCHO_ANIMADA = 700;

async function datosConAvatar(dibujoDatos) {
    const avatarUrl = dibujoDatos.avatarUrl || null;
    const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
    const { avatarUrl: _url, ...resto } = dibujoDatos;
    return { ...resto, avatar };
}

function resultadoReuso(payload, nombre, adjunto, animada) {
    return {
        payload: payloadConAdjuntoReutilizado(payload, nombre, adjunto),
        nombre,
        bytes: 0,
        reutilizada: true,
        animada,
    };
}

function resultadoNuevo(payload, buffer, nombre, animada) {
    return {
        payload: payloadConImagenNueva(payload, buffer, nombre),
        nombre,
        bytes: buffer.length,
        reutilizada: false,
        animada,
    };
}

async function tarjetaEstatica(interaction, payload, dibujoDatos, nombre, datosPrevios = null) {
    const existente = adjuntoEnMensaje(interaction.message, nombre);
    if (existente) return resultadoReuso(payload, nombre, existente, false);
    let png = leerImagenDeCache(nombre);
    if (!png) {
        const datos = datosPrevios || (await datosConAvatar(dibujoDatos));
        png = await dibujo.renderizarTarjeta(datos);
        guardarImagenEnCache(nombre, png);
    }
    return resultadoNuevo(payload, png, nombre, false);
}

async function tarjetaAnimada(interaction, payload, dibujoDatos, nombreEstatico, nombreAnimado) {
    const existente = adjuntoEnMensaje(interaction.message, nombreAnimado);
    if (existente) return resultadoReuso(payload, nombreAnimado, existente, true);
    const gifEnCache = leerImagenDeCache(nombreAnimado);
    if (gifEnCache) return resultadoNuevo(payload, gifEnCache, nombreAnimado, true);
    const datos = await datosConAvatar(dibujoDatos);
    try {
        const gif = await conLimite(
            dibujo.generarGifTarjeta(datos, { bucle: false, ancho: ANCHO_ANIMADA }),
            LIMITE_ANIMACION_MS,
            "La animación de la tarjeta ha tardado demasiado",
        );
        guardarImagenEnCache(nombreAnimado, gif);
        return resultadoNuevo(payload, gif, nombreAnimado, true);
    } catch (e) {
        log.warn(`No se pudo animar la tarjeta; sale fija: ${e.message}`);
        return tarjetaEstatica(interaction, payload, dibujoDatos, nombreEstatico, datos);
    }
}

async function prepararTarjeta(interaction, payload, meta, { animada = false } = {}) {
    const dibujoDatos = meta.dibujo || {};
    const hash = { tipo: "tarjeta", ...dibujoDatos };
    const nombreEstatico = nombreDeImagen("perfil-tarjeta", hash, "png");
    if (!animada) return tarjetaEstatica(interaction, payload, dibujoDatos, nombreEstatico);
    const nombreAnimado = nombreDeImagen("perfil-tarjeta-animada", hash, "gif");
    return tarjetaAnimada(interaction, payload, dibujoDatos, nombreEstatico, nombreAnimado);
}

module.exports = { LIMITE_ANIMACION_MS, ANCHO_ANIMADA, prepararTarjeta };
