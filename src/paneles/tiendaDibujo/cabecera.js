// Cabecera dibujada de las pantallas de la tienda (#1316): fondo morado con marco dorado, título, detalle, el
// nombre del servidor y el icono de la sección a la derecha. Es la base que reutilizan las siguientes pantallas.
const { texto } = require("../../systems/casino/dibujo");
const { ANCHO, DORADO, TEXTO, APAGADO, crearLienzoTienda } = require("./comun");
const { barridoLuz } = require("./barrido");
const { iconoTienda, iconoCatalogo, iconoInventario, iconoMercado, iconoSubastas, iconoPrestamos, iconoDm } = require("./iconos");
const { ajustarTexto, limpiarTexto, recortarTexto } = require("../perfilDibujo/texto");

const ALTO = 210;
const ICONOS = {
    tienda: iconoTienda,
    catalogo: iconoCatalogo,
    inventario: iconoInventario,
    mercado: iconoMercado,
    subastas: iconoSubastas,
    prestamos: iconoPrestamos,
    dm: iconoDm,
};

function lineasCabecera(datos, textos = {}) {
    const titulo = ajustarTexto(datos.titulo, {
        maxAncho: 430,
        max: 31,
        min: 20,
        porDefecto: "TIENDA DEL SERVIDOR",
        ...textos.titulo,
    });
    const detalle = ajustarTexto(datos.detalle, { maxAncho: 430, max: 19, min: 14, porDefecto: "", ...textos.detalle });
    const gremio = datos.gremio ? recortarTexto(limpiarTexto(datos.gremio), 360, 16) : "";
    const piezas = [
        texto({ x: 36, y: 62, texto: titulo.texto, tamano: titulo.tamano, color: DORADO, peso: 700, ancla: "start" }),
        texto({ x: 36, y: 98, texto: detalle.texto, tamano: detalle.tamano, color: TEXTO, peso: 400, ancla: "start" }),
    ];
    if (gremio) piezas.push(texto({ x: 36, y: 132, texto: gremio, tamano: 16, color: APAGADO, peso: 400, ancla: "start" }));
    return piezas;
}

/**
 * SVG de la cabecera de la tienda; `datos.icono` elige tienda, catalogo, inventario, mercado, subastas o prestamos.
 * Con `opciones.tiempoMs` (0..1500) lleva encima el barrido de luz. `opciones.iconos` y `opciones.alto` permiten
 * reutilizar la cabecera en otras secciones del bot sin cambiar cómo se ve la tienda.
 */
function dibujarCabecera(datos = {}, opciones = {}) {
    const alto = opciones.alto || ALTO;
    if (opciones.soloFondo) return crearLienzoTienda({ ancho: ANCHO, alto }).svg();
    const barrido = barridoLuz({ ancho: ANCHO, alto, tiempoMs: opciones.tiempoMs });
    const lienzo = crearLienzoTienda({ ancho: ANCHO, alto, defs: barrido.defs });
    const iconos = opciones.iconos || ICONOS;
    const icono = iconos[datos.icono] || Object.values(iconos)[0] || iconoTienda;
    const centroY = alto / 2 + 8;
    lienzo.agregar(...lineasCabecera(datos, opciones.textos), icono(558, centroY, datos.escala || 0.88), barrido.svg);
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, dibujarCabecera };
