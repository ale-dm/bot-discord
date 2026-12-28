// Piezas comunes del dibujo de /perfil: fondo morado con marco dorado, avatar y colores de la muestra aprobada.
const { COLORES, crearLienzo, esc, texto } = require("../../systems/casino/dibujo");
const { inicialDe } = require("./texto");

const FONDO = { centro: "#3b1d5e", borde: "#160a26" };
const BORDE = { margen: 9, radio: 13, color: COLORES.DORADO, grosor: 2, opacidad: 0.6 };
const TEXTO = "#f4ecd8";
const APAGADO = "#b7a9cc";
const DORADO = "#e3bd68";
const AVATAR = "#5b6cf0";

/** Gradiente radial del fondo de las muestras (un poco desplazado arriba a la izquierda). */
function defsFondo(id = "fondo") {
    return `<radialGradient id="${id}" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${FONDO.centro}"/><stop offset="1" stop-color="${FONDO.borde}"/></radialGradient>`;
}

function crearLienzoPerfil({ ancho, alto, defs = "", fondo = "url(#fondo)", radio = 18, borde = BORDE }) {
    return crearLienzo({ ancho, alto, defs: defsFondo("fondo") + defs, fondo, radio, borde });
}

/** Avance lineal entre dos instantes normalizados (0..1), como los `keyTimes` de la maqueta. */
function progresoEntre(u, inicio, fin) {
    if (fin <= inicio) return u >= fin ? 1 : 0;
    return Math.max(0, Math.min(1, (u - inicio) / (fin - inicio)));
}

function datoImagen(imagen) {
    if (Buffer.isBuffer(imagen)) return `data:image/png;base64,${imagen.toString("base64")}`;
    if (typeof imagen === "string" && imagen.startsWith("data:image/")) return imagen;
    return null;
}

/**
 * Avatar redondo: anillo de color, interior con la inicial y, si se pasa `imagen` (Buffer PNG o data URI),
 * la foto recortada en círculo. Sin imagen no falla: queda la inicial.
 */
function avatar({ cx, cy, radio, grosor = 5, color = AVATAR, anillo = DORADO, nombre = "", imagen = null, id = "avatar" }) {
    const rInterno = Math.max(1, radio - grosor);
    const tamano = Math.max(1, Math.round(rInterno));
    const base =
        `<circle cx="${cx}" cy="${cy}" r="${radio}" fill="${anillo}"/>` + `<circle cx="${cx}" cy="${cy}" r="${rInterno}" fill="${color}"/>`;
    const href = datoImagen(imagen);
    if (!href) {
        return base + texto({ x: cx, y: cy + tamano * 0.36, texto: inicialDe(nombre), tamano, color: "#fff", peso: 700 });
    }
    return (
        base +
        `<defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${rInterno}"/></clipPath></defs>` +
        `<image x="${cx - rInterno}" y="${cy - rInterno}" width="${rInterno * 2}" height="${rInterno * 2}" ` +
        `preserveAspectRatio="xMidYMid slice" href="${esc(href)}" clip-path="url(#${id})"/>`
    );
}

module.exports = {
    FONDO,
    BORDE,
    TEXTO,
    APAGADO,
    DORADO,
    AVATAR,
    defsFondo,
    progresoEntre,
    crearLienzoPerfil,
    avatar,
};
