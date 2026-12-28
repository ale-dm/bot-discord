// Vista previa de la tarjeta en ⭐ Vitrina (#1077): avatar, apodo del servidor con el color de nombre y la
// vitrina que se verá en /perfil, antes de confirmar los logros elegidos. Si falla, queda el texto de la vitrina.
const dibujo = require("../perfilDibujo");
const { esperado, resolver, colorDeMiembro } = require("./imagenPersonas");

function listaNombres(vitrina) {
    return (Array.isArray(vitrina) ? vitrina : [])
        .map((v) => String(v ?? ""))
        .filter(Boolean)
        .slice(0, 3);
}

/** Datos que dibuja `perfilDibujo/vitrina.js` (previa a la tarjeta): color de nombre y vitrina elegida. */
function datosVitrina({
    nombre = "Sin nombre",
    colorNombre = null,
    colorTexto = "sin color",
    vitrina = [],
    avatarUrl = null,
    avatar = false,
} = {}) {
    return {
        tipo: "vitrina",
        nombre: String(nombre || "Sin nombre"),
        colorNombre: colorNombre || null,
        colorTexto: String(colorTexto ?? "sin color"),
        vitrina: listaNombres(vitrina),
        avatarUrl: avatarUrl || null,
        avatar: Boolean(avatar),
    };
}

function descripcionVitrina(datos) {
    const nombres = datos.vitrina.length ? datos.vitrina.join(", ") : "vacía";
    return `Vista previa de la tarjeta de ${datos.nombre}: color de nombre ${datos.colorTexto}, vitrina ${nombres}.`;
}

function miembroEnCache(guild, targetId) {
    return guild?.members?.cache?.get?.(String(targetId)) || null;
}

/** Meta de imagen para `pantallaV2.pantalla` con la vista previa de la vitrina de `targetId`. */
function metaVitrina({ guild = null, targetId, vitrina = [], sinImagen }) {
    const persona = esperado(guild, targetId, targetId);
    const color = colorDeMiembro(miembroEnCache(guild, targetId));
    const base = datosVitrina({
        nombre: persona.nombre,
        colorNombre: color.hex,
        colorTexto: color.texto,
        vitrina,
        avatarUrl: persona.avatarUrl,
        avatar: persona.avatar,
    });
    return {
        tipo: "imagen",
        etiqueta: "vitrina",
        prefijo: "perfil-vitrina",
        datos: base,
        descripcion: (d) => descripcionVitrina(d),
        async preparar(interaction) {
            const p = await resolver(interaction, targetId, { nombreRespaldo: base.nombre });
            const resueltoColor = colorDeMiembro(p.member);
            const datos = datosVitrina({
                nombre: p.nombre,
                colorNombre: resueltoColor.hex,
                colorTexto: resueltoColor.texto,
                vitrina,
                avatarUrl: p.avatarUrl,
                avatar: Boolean(p.avatar),
            });
            return { datos, dibujo: { ...datos, avatar: p.avatar }, cachear: !p.falloAvatar };
        },
        png: (d) => dibujo.renderizarVitrina(d),
        sinImagen,
    };
}

module.exports = { datosVitrina, descripcionVitrina, metaVitrina };
