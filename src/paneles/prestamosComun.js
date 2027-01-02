// Piezas comunes de los préstamos (#1324): color, cabecera dibujada, textos de estado y botones compartidos
// por la portada, la lista de préstamos entre jugadores y la ficha.
const { ButtonStyle } = require("discord.js");
const { boton } = require("./v2Comun");
const { COLOR_TIENDA, metaCabeceraTienda } = require("./tiendaComun");

const COLOR_PRESTAMOS = COLOR_TIENDA;
const ID_PORTADA_PRESTAMOS = "prest_portada";
const CABECERA = { titulo: "PRÉSTAMOS", detalle: "Del Duende y entre jugadores", icono: "prestamos" };
const ABRIR = "Abrir ▸";

/** Meta de la cabecera dibujada de los préstamos, con su respaldo sin dibujo si falla. */
function metaCabeceraPrestamos({
    titulo = CABECERA.titulo,
    detalle = CABECERA.detalle,
    prefijo = "prestamos-portada",
    etiqueta = "cabecera de los préstamos",
    descripcion = "Cabecera de los préstamos",
    sinImagen,
} = {}) {
    return metaCabeceraTienda({ titulo, detalle, icono: CABECERA.icono, prefijo, etiqueta, descripcion, sinImagen });
}

const botonAbrirPrestamo = (id) => boton(`prest_ver_${id}`, ABRIR, ButtonStyle.Secondary);

const botonVolverPrestamos = (label = "◀ Secciones") => boton(ID_PORTADA_PRESTAMOS, label, ButtonStyle.Secondary);

module.exports = {
    COLOR_PRESTAMOS,
    ID_PORTADA_PRESTAMOS,
    CABECERA,
    ABRIR,
    metaCabeceraPrestamos,
    botonAbrirPrestamo,
    botonVolverPrestamos,
};
