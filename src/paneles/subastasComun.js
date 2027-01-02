// Piezas comunes de las subastas (#1322): color, cabecera dibujada, vistas, estados y botones de abrir y volver
// que comparten la lista y la ficha (#1323).
const { ButtonStyle } = require("discord.js");
const { boton } = require("./v2Comun");
const { COLOR_TIENDA, metaCabeceraTienda, metaObjetoTienda } = require("./tiendaComun");

const COLOR_SUBASTAS = COLOR_TIENDA;
const ID_PORTADA_SUBASTAS = "subastas_portada";
const VISTAS = { activas: "🔨 Abiertas", pujas: "🙋 Mis pujas", mias: "📦 Mis subastas" };
const ESTADO = { abierta: "🟢 abierta", cerrada: "✅ vendida", desierta: "⚪ sin pujas", cancelada: "✖️ cancelada" };
const CABECERA = { titulo: "CASA DE SUBASTAS", detalle: "Objetos entre jugadores", icono: "subastas" };
const ABRIR = "Abrir ▸";

/** Meta de la cabecera dibujada de las subastas, con su respaldo sin dibujo si falla. */
function metaCabeceraSubastas({
    titulo = CABECERA.titulo,
    detalle = CABECERA.detalle,
    prefijo = "subastas-cabecera",
    etiqueta = "cabecera de las subastas",
    descripcion = "Cabecera de la casa de subastas",
    sinImagen,
    animada = false,
} = {}) {
    return metaCabeceraTienda({ titulo, detalle, icono: CABECERA.icono, prefijo, etiqueta, descripcion, sinImagen, animada });
}

/** Meta de la ficha dibujada del lote de una subasta (#1323), con su respaldo sin dibujo si falla. */
function metaFichaSubasta({ subasta, prefijo = "subasta-ficha", etiqueta = "ficha de la subasta", descripcion, sinImagen }) {
    return metaObjetoTienda({
        item: subasta,
        lote: `LOTE #${subasta?.id ?? ""}`,
        prefijo,
        etiqueta,
        descripcion: descripcion || `Ficha dibujada de ${subasta?.nombre || "la subasta"}`,
        sinImagen,
    });
}

const botonAbrirSubasta = (id) => boton(`subastas_ver_${id}`, ABRIR, ButtonStyle.Secondary);

const botonVolverSubastas = (vista, label = "⬅️ Volver") => boton(`subastas_vista_${vista}`, label, ButtonStyle.Secondary);

module.exports = {
    COLOR_SUBASTAS,
    ID_PORTADA_SUBASTAS,
    VISTAS,
    ESTADO,
    CABECERA,
    ABRIR,
    metaCabeceraSubastas,
    metaFichaSubasta,
    botonAbrirSubasta,
    botonVolverSubastas,
};
