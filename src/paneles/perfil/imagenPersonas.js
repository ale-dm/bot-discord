// Personas en las imágenes de /perfil (#1077): apodo del servidor, avatar con la misma caché que la cabecera y
// color de nombre elegido. Lo usan recompensas, comparar y la vista previa de la vitrina.
const { COLORES, colorHexDe } = require("../../discord/envios/colores");
const { nombreDePerfil } = require("./basicos");
const { cargarAvatar, obtenerMiembro } = require("./imagenBase");

function urlAvatar(member, tamano = 128) {
    return member?.user?.displayAvatarURL?.({ size: tamano, extension: "png" }) || null;
}

/** Lo que se puede saber sin descargar el avatar (para reutilizar el adjunto si los datos no cambian). */
function esperado(guild, userId, respaldo = null) {
    const member = guild?.members?.cache?.get?.(String(userId)) || null;
    const nombre = member ? nombreDePerfil(member, userId) : String(respaldo ?? userId);
    const avatarUrl = member ? urlAvatar(member) : null;
    return { nombre, avatarUrl, avatar: Boolean(avatarUrl) };
}

/** Solo el apodo del servidor (sin descargar el avatar), para imágenes que no pintan foto. */
async function nombreResuelto(interaction, userId, respaldo = null) {
    let member = await obtenerMiembro(interaction?.guild, userId);
    if (!member && String(userId) === String(interaction?.user?.id) && interaction?.member) member = interaction.member;
    return member ? nombreDePerfil(member, userId) : String(respaldo ?? userId);
}

/** Resuelve apodo y avatar de una persona; si el avatar falla o tarda sale la inicial y no se cachea el fallo. */
async function resolver(interaction, userId, { nombreRespaldo = null, memberFallback = null, tamano = 128 } = {}) {
    let member = await obtenerMiembro(interaction?.guild, userId);
    if (!member) member = memberFallback || null;
    if (!member && String(userId) === String(interaction?.user?.id) && interaction?.member) member = interaction.member;
    const nombre = member ? nombreDePerfil(member, userId) : String(nombreRespaldo ?? userId);
    const avatarUrl = member ? urlAvatar(member, tamano) : null;
    const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
    return { member, nombre, avatarUrl, avatar, falloAvatar: Boolean(avatarUrl && !avatar) };
}

/** Color de nombre elegido por `member`: `{ hex, texto }`; sin color, hex null y texto «sin color». */
function colorDeMiembro(member) {
    const hex = colorHexDe(member);
    if (!hex) return { hex: null, texto: "sin color" };
    const nombre = Object.keys(COLORES).find((k) => `#${COLORES[k].toString(16).padStart(6, "0")}` === hex) || hex;
    return { hex, texto: nombre };
}

module.exports = {
    esperado,
    nombreResuelto,
    resolver,
    colorDeMiembro,
};
