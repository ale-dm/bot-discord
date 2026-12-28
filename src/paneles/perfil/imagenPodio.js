// Podio dibujado de 🏆 Rankings y del 🏆 Top del pase (#1074): resuelve el apodo del servidor y el avatar de los
// tres primeros, y deja el respaldo sin imagen y la animación de una sola vez (si tarda o falla sale la fija).
const dibujo = require("../perfilDibujo");
const { nombreDePerfil } = require("./basicos");
const { cargarAvatar, obtenerMiembro } = require("./imagenBase");

const LIMITE_ANIMACION_MS = 2000;

function urlAvatar(member) {
    return member?.user?.displayAvatarURL?.({ size: 128, extension: "png" }) || null;
}

function miembroCache(guild, userId) {
    return guild?.members?.cache?.get?.(userId) || null;
}

/** Datos esperados (sincrónicos) para reutilizar el adjunto sin descargar avatares; si cambia el apodo, cambia. */
function datosEsperados(guild, bloques) {
    return {
        tipo: "podio",
        bloques: bloques.map((b) => ({
            titulo: b.titulo,
            filas: b.filas.map((f) => {
                const member = miembroCache(guild, f.userId);
                const avatarUrl = member ? urlAvatar(member) : null;
                return {
                    userId: String(f.userId),
                    valor: f.valor,
                    ...(f.cambio ? { cambio: f.cambio } : {}),
                    nombre: member ? nombreDePerfil(member, f.userId) : String(f.userId),
                    avatarUrl,
                    avatar: Boolean(avatarUrl),
                };
            }),
        })),
    };
}

async function resolverFila(fila) {
    const member = await obtenerMiembro(fila.guild, fila.userId);
    const nombre = nombreDePerfil(member, fila.userId);
    const url = urlAvatar(member);
    const avatar = url ? await cargarAvatar(url) : null;
    return { ...fila, nombre, avatarUrl: url, avatar, falloAvatar: Boolean(url && !avatar) };
}

async function prepararBloques(interaction, bloques) {
    const guild = interaction?.guild;
    let falloAvatar = false;
    const resueltos = await Promise.all(
        bloques.map(async (bloque) => {
            const filas = await Promise.all(
                bloque.filas.map(async (fila) => {
                    const resuelta = await resolverFila({ ...fila, guild });
                    if (resuelta.falloAvatar) falloAvatar = true;
                    return resuelta;
                }),
            );
            return { titulo: bloque.titulo, filas };
        }),
    );
    return { resueltos, falloAvatar };
}

/**
 * Meta de imagen para `pantallaV2.pantalla` con el podio. `bloques`: [{ titulo, filas: [{ userId, valor }] }],
 * en orden 1.º, 2.º y 3.º. Sin filas no hay podio que enseñar.
 */
function metaPodio({ guild = null, bloques, sinImagen, extraTitulo = null }) {
    const conFilas = (bloques || []).map((b) => ({ ...b, filas: b.filas.slice(0, 3) })).filter((b) => b.filas.length);
    if (!conFilas.length) return null;
    return {
        tipo: "imagen",
        etiqueta: "podio",
        prefijo: "perfil-podio",
        prefijoAnimada: "perfil-podio-animada",
        datos: datosEsperados(guild, conFilas),
        podio: conFilas,
        ...(extraTitulo ? { extraTitulo } : {}),
        async preparar(interaction) {
            const { resueltos, falloAvatar } = await prepararBloques(interaction, conFilas);
            return {
                datos: {
                    tipo: "podio",
                    bloques: resueltos.map((b) => ({
                        titulo: b.titulo,
                        filas: b.filas.map((f) => ({
                            userId: String(f.userId),
                            valor: f.valor,
                            ...(f.cambio ? { cambio: f.cambio } : {}),
                            nombre: f.nombre,
                            avatarUrl: f.avatarUrl || null,
                            avatar: Boolean(f.avatar),
                        })),
                    })),
                },
                dibujo: {
                    bloques: resueltos.map((b) => ({
                        titulo: b.titulo,
                        filas: b.filas.map((f) => ({
                            nombre: f.nombre,
                            valor: f.valor,
                            avatar: f.avatar,
                            ...(f.cambio ? { cambio: f.cambio } : {}),
                        })),
                    })),
                },
                cachear: !falloAvatar,
            };
        },
        png: (dibujoDatos) => dibujo.renderizarPodio(dibujoDatos),
        gif: (dibujoDatos) => dibujo.generarGifPodio(dibujoDatos, { bucle: false, ancho: 700 }),
        limiteAnimacionMs: LIMITE_ANIMACION_MS,
        sinImagen,
    };
}

module.exports = { LIMITE_ANIMACION_MS, datosEsperados, metaPodio };
