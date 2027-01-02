// Dibujo de la tienda (#1316): cabeceras y fichas de objeto en SVG/PNG sobre la base de src/systems/casino/dibujo.js.
// El PNG se renderiza en async (resvg) para no bloquear el event loop (#881).
const { renderizarPng } = require("../../systems/casino/dibujo");
const { ANCHO, ALTO, dibujarCabecera } = require("./cabecera");
const { ANCHO: ANCHO_OBJETO, ALTO: ALTO_OBJETO, dibujarObjeto } = require("./objeto");

module.exports = {
    ANCHO,
    ALTO,
    ANCHO_OBJETO,
    ALTO_OBJETO,
    dibujarCabecera,
    renderizarCabecera: (datos, opciones) => renderizarPng(dibujarCabecera(datos, opciones)),
    dibujarObjeto,
    renderizarObjeto: (datos, rareza, nombre) => renderizarPng(dibujarObjeto(datos, rareza, nombre)),
};
