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

function datosParaDibujar(dibujoDatos, avatar) {
    const { avatarUrl: _url, ...resto } = dibujoDatos;
    return { ...resto, avatar };
}

function nombreTarjeta(dibujoDatos, { animada = false, avatar = false } = {}) {
    const prefijo = animada ? "perfil-tarjeta-animada" : "perfil-tarjeta";
    // `animacion` cambia el nombre del GIF para no reutilizar en caché ni adjuntos la animación anterior (#1148).
    const hash = { tipo: "tarjeta", ...dibujoDatos, avatar: Boolean(avatar), ...(animada ? { animacion: "barrido" } : {}) };
    return nombreDeImagen(prefijo, hash, animada ? "gif" : "png");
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

async function tarjetaEstatica(payload, dibujoDatos, { avatar, nombre, sinAvatarConUrl }) {
    let png = sinAvatarConUrl ? null : leerImagenDeCache(nombre);
    if (!png) {
        png = await dibujo.renderizarTarjeta(datosParaDibujar(dibujoDatos, avatar));
        if (!sinAvatarConUrl) guardarImagenEnCache(nombre, png);
    }
    return resultadoNuevo(payload, png, nombre, false);
}

async function tarjetaAnimada(interaction, payload, dibujoDatos, opciones) {
    const { avatar, nombre, nombreEstatico, sinAvatarConUrl } = opciones;
    const gifEnCache = sinAvatarConUrl ? null : leerImagenDeCache(nombre);
    if (gifEnCache) return resultadoNuevo(payload, gifEnCache, nombre, true);
    const datos = datosParaDibujar(dibujoDatos, avatar);
    try {
        const gif = await conLimite(
            dibujo.generarGifTarjeta(datos, { bucle: false, ancho: ANCHO_ANIMADA }),
            LIMITE_ANIMACION_MS,
            "La animación de la tarjeta ha tardado demasiado",
        );
        if (!sinAvatarConUrl) guardarImagenEnCache(nombre, gif);
        return resultadoNuevo(payload, gif, nombre, true);
    } catch (e) {
        log.warn(`No se pudo animar la tarjeta; sale fija: ${e.message}`);
        const existente = adjuntoEnMensaje(interaction.message, nombreEstatico);
        if (existente) return resultadoReuso(payload, nombreEstatico, existente, false);
        return tarjetaEstatica(payload, dibujoDatos, { avatar, nombre: nombreEstatico, sinAvatarConUrl });
    }
}

async function prepararTarjeta(interaction, payload, meta, { animada = false } = {}) {
    const dibujoDatos = meta.dibujo || {};
    const avatarUrl = dibujoDatos.avatarUrl || null;
    const nombrePrevio = nombreTarjeta(dibujoDatos, { animada, avatar: Boolean(avatarUrl) });
    const existente = adjuntoEnMensaje(interaction.message, nombrePrevio);
    if (existente) return resultadoReuso(payload, nombrePrevio, existente, animada);
    const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
    const sinAvatarConUrl = Boolean(avatarUrl && !avatar);
    const nombre = sinAvatarConUrl ? nombreTarjeta(dibujoDatos, { animada, avatar: false }) : nombrePrevio;
    if (!animada) return tarjetaEstatica(payload, dibujoDatos, { avatar, nombre, sinAvatarConUrl });
    const nombreEstatico = sinAvatarConUrl
        ? nombreTarjeta(dibujoDatos, { animada: false, avatar: false })
        : nombreTarjeta(dibujoDatos, { animada: false, avatar: Boolean(avatar) });
    return tarjetaAnimada(interaction, payload, dibujoDatos, { avatar, nombre, nombreEstatico, sinAvatarConUrl });
}

module.exports = { LIMITE_ANIMACION_MS, ANCHO_ANIMADA, nombreTarjeta, prepararTarjeta };
