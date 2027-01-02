// Ficha dibujada de un préstamo entre jugadores (#1325): número, de quién a quién según quien mira, estado y los
// dos avatares con la flecha del préstamo. Reutiliza la base de la tienda y los avatares de /perfil.
const { texto } = require("../../systems/casino/dibujo");
const { ANCHO, DORADO, TEXTO, APAGADO, crearLienzoTienda, rect } = require("./comun");
const { avatar } = require("../perfilDibujo/comun");
const { ajustarTexto, limpiarTexto, recortarTexto } = require("../perfilDibujo/texto");

const ALTO = 170;
const ESTADOS = {
    activo: { fondo: "#1f4d3a", borde: "#7dffa8", texto: "#7dffa8" },
    devuelto: { fondo: "#1f4d3a", borde: "#7dffa8", texto: "#7dffa8" },
    propuesto: { fondo: "#4a3b1c", borde: DORADO, texto: DORADO },
    deuda: { fondo: "#54211f", borde: "#ff8a8a", texto: "#ff8a8a" },
    rechazado: { fondo: "#33343a", borde: APAGADO, texto: APAGADO },
    cancelado: { fondo: "#33343a", borde: APAGADO, texto: APAGADO },
    caducado: { fondo: "#33343a", borde: APAGADO, texto: APAGADO },
};
const ESTADO_DEFECTO = { fondo: "#33343a", borde: APAGADO, texto: APAGADO };

/** SVG de la ficha de un préstamo: título, detalle («De X a ti»), estado y los dos avatares con su flecha. */
function dibujarPrestamo(datos = {}) {
    const lienzo = crearLienzoTienda({ ancho: ANCHO, alto: ALTO });
    const titulo = ajustarTexto(datos.titulo, { maxAncho: 440, max: 30, min: 20, porDefecto: "PRÉSTAMO" });
    const detalle = ajustarTexto(datos.detalle, { maxAncho: 450, max: 20, min: 14, porDefecto: "" });
    const estado = recortarTexto(limpiarTexto(String(datos.estado ?? "").toUpperCase()), 260, 14);
    const clave = String(datos.estadoClave || datos.estado || "").toLowerCase();
    const colores = ESTADOS[clave] || ESTADO_DEFECTO;
    const piezas = [
        texto({ x: 36, y: 58, texto: titulo.texto, tamano: titulo.tamano, color: DORADO, peso: 700, ancla: "start" }),
        texto({ x: 36, y: 94, texto: detalle.texto, tamano: detalle.tamano, color: TEXTO, peso: 400, ancla: "start" }),
        avatar({
            cx: 530,
            cy: 84,
            radio: 32,
            grosor: 5,
            color: "#2e9e6b",
            anillo: DORADO,
            nombre: datos.inicialA || datos.nombreA || "",
            imagen: datos.avatarA || null,
            id: "prestamoAvatarA",
        }),
        avatar({
            cx: 630,
            cy: 84,
            radio: 32,
            grosor: 5,
            color: "#5b6cf0",
            anillo: DORADO,
            nombre: datos.inicialB || datos.nombreB || "",
            imagen: datos.avatarB || null,
            id: "prestamoAvatarB",
        }),
        `<path d="M568 84 H592" stroke="${DORADO}" stroke-width="5"/>`,
        `<polygon points="592,74 606,84 592,94" fill="${DORADO}"/>`,
    ];
    if (estado) {
        const ancho = Math.min(360, 24 + estado.length * 13);
        piezas.push(
            rect({ x: 36, y: 116, ancho, alto: 32, radio: 8, fill: colores.fondo, stroke: colores.borde, grosor: 2 }),
            texto({ x: 48, y: 138, texto: estado, tamano: 17, color: colores.texto, peso: 700, ancla: "start" }),
        );
    }
    lienzo.agregar(...piezas);
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, dibujarPrestamo };
