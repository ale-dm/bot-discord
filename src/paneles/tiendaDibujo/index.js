// Dibujo de la tienda (#1316): cabeceras en SVG/PNG sobre la base de src/systems/casino/dibujo.js.
// El PNG se renderiza en async (resvg) para no bloquear el event loop (#881).
const { renderizarPng } = require("../../systems/casino/dibujo");
const { ANCHO, ALTO, dibujarCabecera } = require("./cabecera");

module.exports = {
    ANCHO,
    ALTO,
    dibujarCabecera,
    renderizarCabecera: (datos, opciones) => renderizarPng(dibujarCabecera(datos, opciones)),
};
