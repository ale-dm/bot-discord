// Piezas comunes de los préstamos (#1324, #1325): color, cabecera dibujada, estados, textos y botones compartidos
// por la portada, la lista, la ficha y el DM de propuesta.
const { ButtonStyle } = require("discord.js");
const { boton } = require("./v2Comun");
const { COLOR_TIENDA, metaCabeceraTienda } = require("./tiendaComun");

const COLOR_PRESTAMOS = COLOR_TIENDA;
const ID_PORTADA_PRESTAMOS = "prest_portada";
const CABECERA = { titulo: "PRÉSTAMOS", detalle: "Del Duende y entre jugadores", icono: "prestamos" };
const ABRIR = "Abrir ▸";
const ESTADO = {
    propuesto: "📨 propuesto",
    activo: "🟢 activo",
    deuda: "🔴 en deuda",
    devuelto: "✅ devuelto",
    rechazado: "❌ rechazado",
    cancelado: "✖️ cancelado",
    caducado: "⌛ caducado",
};
const ESTADO_PLANO = {
    propuesto: "PROPUESTO",
    activo: "ACTIVO",
    deuda: "EN DEUDA",
    devuelto: "DEVUELTO",
    rechazado: "RECHAZADO",
    cancelado: "CANCELADO",
    caducado: "CADUCADO",
};

const estadoPlano = (estado) => ESTADO_PLANO[estado] || String(estado ?? "").toUpperCase();
const nombreDeUsuario = (user, id) => user?.displayName || user?.username || user?.tag || String(id);

/** Meta de la cabecera dibujada de los préstamos, con su respaldo sin dibujo si falla. */
function metaCabeceraPrestamos({
    titulo = CABECERA.titulo,
    detalle = CABECERA.detalle,
    icono = CABECERA.icono,
    prefijo = "prestamos-portada",
    etiqueta = "cabecera de los préstamos",
    descripcion = "Cabecera de los préstamos",
    sinImagen,
    animada = false,
} = {}) {
    return metaCabeceraTienda({ titulo, detalle, icono, prefijo, etiqueta, descripcion, sinImagen, animada });
}

/** Meta de la cabecera dibujada del DM de propuesta de préstamo (#1325), aunque no haya servidor. */
function metaCabeceraPropuesta({
    nombrePrestamista = "",
    prefijo = "prestamo-propuesta",
    etiqueta = "cabecera de la propuesta de préstamo",
    descripcion = "Propuesta de préstamo",
    sinImagen,
} = {}) {
    const meta = metaCabeceraPrestamos({
        titulo: "PROPUESTA DE PRÉSTAMO",
        detalle: `De ${nombrePrestamista} a ti`,
        icono: "dm",
        prefijo,
        etiqueta,
        descripcion,
        sinImagen,
    });
    return { ...meta, permitirSinGuild: true };
}

const botonAbrirPrestamo = (id) => boton(`prest_ver_${id}`, ABRIR, ButtonStyle.Secondary);

const botonVolverPrestamos = (label = "◀ Secciones") => boton(ID_PORTADA_PRESTAMOS, label, ButtonStyle.Secondary);

module.exports = {
    COLOR_PRESTAMOS,
    ID_PORTADA_PRESTAMOS,
    CABECERA,
    ABRIR,
    ESTADO,
    estadoPlano,
    nombreDeUsuario,
    metaCabeceraPrestamos,
    metaCabeceraPropuesta,
    botonAbrirPrestamo,
    botonVolverPrestamos,
};
