// Dibujo de la tienda (#1316): cabeceras y fichas de objeto en SVG/PNG sobre la base de src/systems/casino/dibujo.js.
// El PNG se renderiza en async (resvg) para no bloquear el event loop (#881).
const { renderizarPng } = require("../../systems/casino/dibujo");
const { ANCHO, ALTO, dibujarCabecera } = require("./cabecera");
const { ANCHO: ANCHO_OBJETO, ALTO: ALTO_OBJETO, dibujarObjeto } = require("./objeto");
const { ANCHO: ANCHO_PRESTAMO, ALTO: ALTO_PRESTAMO, dibujarPrestamo } = require("./prestamo");
const { BARRIDO_MS } = require("./barrido");
const { MAX_PESO_BYTES, LIMITE_ANIMACION_MS, generarGifCabecera, generarGifObjeto } = require("./animacion");

module.exports = {
    ANCHO,
    ALTO,
    ANCHO_OBJETO,
    ALTO_OBJETO,
    ANCHO_PRESTAMO,
    ALTO_PRESTAMO,
    BARRIDO_MS,
    MAX_PESO_BYTES,
    LIMITE_ANIMACION_MS,
    dibujarCabecera,
    renderizarCabecera: (datos, opciones) => renderizarPng(dibujarCabecera(datos, opciones)),
    dibujarObjeto,
    renderizarObjeto: (datos, rareza, nombre, opciones) => renderizarPng(dibujarObjeto(datos, rareza, nombre, opciones)),
    dibujarPrestamo,
    renderizarPrestamo: (datos) => renderizarPng(dibujarPrestamo(datos)),
    generarGifCabecera,
    generarGifObjeto,
};
