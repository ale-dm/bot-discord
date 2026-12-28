// Cabecera pequeña dibujada de las pantallas de /perfil sin dibujo propio (#684): avatar, título y nombre,
// con el color de nombre si la persona lo tiene elegido. Si el avatar falla o tarda, se dibuja con la inicial.
const dibujo = require("../perfilDibujo");
const { colorHexDe } = require("../../discord/envios/colores");
const {
    nombreDeImagen,
    cargarAvatar,
    leerImagenDeCache,
    guardarImagenEnCache,
    payloadConImagenNueva,
    payloadConAdjuntoReutilizado,
    adjuntoEnMensaje,
    obtenerMiembro,
} = require("./imagenBase");

async function miembroDe(interaction, usuarioId) {
    const miembro = await obtenerMiembro(interaction.guild, usuarioId);
    if (miembro) return miembro;
    return String(usuarioId) === String(interaction.user?.id) && interaction.member ? interaction.member : null;
}

function nombreVisible(member, usuarioId) {
    return member?.displayName || member?.user?.username || member?.user?.tag || String(usuarioId);
}

function urlAvatar(member) {
    return member?.user?.displayAvatarURL?.({ size: 128, extension: "png" }) || null;
}

/** Si el perfil es de otra persona, el título de la cabecera dice de quién es. */
function tituloConDueno(titulo, interaction, usuarioId, nombre) {
    const esAjeno = Boolean(interaction.user?.id) && String(interaction.user.id) !== String(usuarioId);
    if (!esAjeno || titulo.includes(nombre)) return titulo;
    return `${titulo} · de ${nombre}`;
}

function nombreCabecera(baseDatos, avatar) {
    return nombreDeImagen("perfil-cabecera", { ...baseDatos, avatar: Boolean(avatar) }, "png");
}

async function prepararCabecera(interaction, payload, meta) {
    const usuarioId = meta.usuarioId || interaction.user?.id;
    const member = await miembroDe(interaction, usuarioId);
    const nombre = nombreVisible(member, usuarioId);
    const titulo = tituloConDueno(meta.titulo || "Perfil", interaction, usuarioId, nombre);
    const avatarUrl = urlAvatar(member);
    const colorNombre = colorHexDe(member);
    const baseDatos = { titulo, nombre, avatarUrl, colorNombre };
    const nombreBuena = nombreCabecera(baseDatos, avatarUrl);
    const existente = adjuntoEnMensaje(interaction.message, nombreBuena);
    if (existente) {
        return {
            payload: payloadConAdjuntoReutilizado(payload, nombreBuena, existente),
            nombre: nombreBuena,
            bytes: 0,
            reutilizada: true,
        };
    }
    const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
    const sinAvatarConUrl = Boolean(avatarUrl && !avatar);
    const nombreArchivo = sinAvatarConUrl ? nombreCabecera(baseDatos, false) : nombreBuena;
    let png = sinAvatarConUrl ? null : leerImagenDeCache(nombreArchivo);
    if (!png) {
        png = await dibujo.renderizarCabecera({ titulo, nombre, avatar }, colorNombre ? { colorNombre } : {});
        if (!sinAvatarConUrl) guardarImagenEnCache(nombreArchivo, png);
    }
    return {
        payload: payloadConImagenNueva(payload, png, nombreArchivo),
        nombre: nombreArchivo,
        bytes: png.length,
        reutilizada: false,
    };
}

module.exports = { prepararCabecera, tituloConDueno };
