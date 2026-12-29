// Cabecera pequeña de las pantallas de /perfil que no llevan dibujo propio (#1076/#1070): avatar, título
// y nombre. Como en la maqueta de Economía (700×120), pero Economía no la lleva: ahí solo va su gráfico.
const { texto } = require("../../systems/casino/dibujo");
const { DORADO, TEXTO, avatar, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");
const { tituloAjustado } = require("../perfil/tituloCabecera");

const ANCHO = 700;
const ALTO = 120;

function dibujarCabecera(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const titulo = tituloAjustado(datos.titulo);
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 540, max: 22, min: 22, porDefecto: "Sin nombre" });
    const colorNombre = opciones.colorNombre || TEXTO;
    lienzo.agregar(
        avatar({
            cx: 66,
            cy: 60,
            radio: 35,
            grosor: 5,
            anillo: DORADO,
            nombre: datos.nombre,
            imagen: datos.avatar,
        }),
        texto({ x: 118, y: 58, texto: titulo.texto, tamano: titulo.tamano, color: DORADO, ancla: "start" }),
        texto({ x: 118, y: 90, texto: nombre.texto, tamano: 22, color: colorNombre, peso: 400, ancla: "start" }),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, dibujarCabecera };
