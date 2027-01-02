// Dibujo de la tienda (#1316): cabeceras y fichas de objeto en SVG/PNG sobre la base de src/systems/casino/dibujo.js.
// El PNG se renderiza en async (resvg) para no bloquear el event loop (#881).
const { renderizarPng } = require("../../systems/casino/dibujo");
const { ANCHO, ALTO, dibujarCabecera } = require("./cabecera");
const { ANCHO: ANCHO_OBJETO, ALTO: ALTO_OBJETO, dibujarObjeto } = require("./objeto");
const { ANCHO: ANCHO_PRESTAMO, ALTO: ALTO_PRESTAMO, dibujarPrestamo } = require("./prestamo");

module.exports = {
    ANCHO,
    ALTO,
    ANCHO_OBJETO,
    ALTO_OBJETO,
    ANCHO_PRESTAMO,
    ALTO_PRESTAMO,
    dibujarCabecera,
    renderizarCabecera: (datos, opciones) => renderizarPng(dibujarCabecera(datos, opciones)),
    dibujarObjeto,
    renderizarObjeto: (datos, rareza, nombre) => renderizarPng(dibujarObjeto(datos, rareza, nombre)),
    dibujarPrestamo,
    renderizarPrestamo: (datos) => renderizarPng(dibujarPrestamo(datos)),
};
