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

/** Deja el título de la pantalla en texto limpio para la cabecera («## 🏅 Tus logros` → `Tus logros`). */
function tituloDeCabecera(valor) {
    const limpio = String(valor ?? "")
        .replace(/^#+\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/`/g, "")
        .replace(/<@!?\d+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
    return limpio || "Perfil";
}

function nombreVisible(member, usuarioId) {
    return member?.displayName || member?.user?.username || member?.user?.tag || String(usuarioId);
}

function urlAvatar(member) {
    return member?.user?.displayAvatarURL?.({ size: 128, extension: "png" }) || null;
}

async function miembroDe(interaction, usuarioId) {
    const miembro = await obtenerMiembro(interaction.guild, usuarioId);
    if (miembro) return miembro;
    return String(usuarioId) === String(interaction.user?.id) && interaction.member ? interaction.member : null;
}

async function prepararCabecera(interaction, payload, meta) {
    const usuarioId = meta.usuarioId || interaction.user?.id;
    const member = await miembroDe(interaction, usuarioId);
    const titulo = tituloDeCabecera(meta.titulo);
    const nombre = nombreVisible(member, usuarioId);
    const avatarUrl = urlAvatar(member);
    const colorNombre = colorHexDe(member);
    const nombreArchivo = nombreDeImagen("perfil-cabecera", { titulo, nombre, avatarUrl, colorNombre }, "png");
    const existente = adjuntoEnMensaje(interaction.message, nombreArchivo);
    if (existente) {
        return {
            payload: payloadConAdjuntoReutilizado(payload, nombreArchivo, existente),
            nombre: nombreArchivo,
            bytes: 0,
            reutilizada: true,
        };
    }
    let png = leerImagenDeCache(nombreArchivo);
    if (!png) {
        const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
        png = await dibujo.renderizarCabecera({ titulo, nombre, avatar }, colorNombre ? { colorNombre } : {});
        guardarImagenEnCache(nombreArchivo, png);
    }
    return {
        payload: payloadConImagenNueva(payload, png, nombreArchivo),
        nombre: nombreArchivo,
        bytes: png.length,
        reutilizada: false,
    };
}

module.exports = { tituloDeCabecera, prepararCabecera };
