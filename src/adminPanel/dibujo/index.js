// Dibujo del panel admin (#1345): cabeceras fijas por sección en SVG/PNG sobre la base de tiendaDibujo. El PNG se
// renderiza en async (resvg) para no bloquear el event loop (#881).
const { renderizarPng } = require("../../systems/casino/dibujo");
const {
    ANCHO,
    ALTO_PORTADA,
    ALTO_SECCION,
    CABECERAS,
    ICONOS,
    resolverSeccion,
    cabeceraDeSeccion,
    datosCabecera,
    dibujarCabecera,
} = require("./cabecera");

module.exports = {
    ANCHO,
    ALTO_PORTADA,
    ALTO_SECCION,
    CABECERAS,
    ICONOS,
    resolverSeccion,
    cabeceraDeSeccion,
    datosCabecera,
    dibujarCabecera,
    renderizarCabecera: (datos, opciones) => renderizarPng(dibujarCabecera(datos, opciones)),
};
