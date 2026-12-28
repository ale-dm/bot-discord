// 🎨 Vista previa de la tarjeta al editar la vitrina (#1077), como
// docs/planificacion/diseno/perfil/imagenes-nuevas.html: avatar, apodo del servidor con el color de nombre elegido,
// el color en texto y la vitrina que se va a enseñar, antes de confirmar los logros elegidos.
const { texto } = require("../../systems/casino/dibujo");
const { APAGADO, AVATAR, DORADO, TEXTO, avatar, crearLienzoPerfil } = require("./comun");
const { ajustarTexto, limpiarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 230;

function listaVitrina(valor) {
    return (Array.isArray(valor) ? valor : [])
        .map((v) => limpiarTexto(v))
        .filter(Boolean)
        .slice(0, 3);
}

function lineaVitrina(nombres) {
    return nombres.length ? `Vitrina: ${nombres.join(" · ")}` : "Vitrina: vacía";
}

/** SVG de la vista previa previa a la tarjeta; `opciones.soloFondo` deja solo el lienzo. */
function dibujarVitrina(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 480, max: 38, min: 22, porDefecto: "Sin nombre" });
    const colorTexto = String(datos.colorTexto ?? "sin color");
    const colorNombre = datos.colorNombre || TEXTO;
    const vitrina = ajustarTexto(lineaVitrina(listaVitrina(datos.vitrina)), {
        maxAncho: 480,
        max: 22,
        min: 14,
        porDefecto: "Vitrina: vacía",
    });
    lienzo.agregar(
        avatar({
            cx: 100,
            cy: 135,
            radio: 52,
            grosor: 4,
            color: AVATAR,
            anillo: DORADO,
            nombre: datos.nombre || "",
            imagen: datos.avatar || null,
        }),
        texto({ x: 36, y: 48, texto: "VISTA PREVIA", tamano: 22, color: APAGADO, ancla: "start" }),
        texto({ x: 176, y: 125, texto: nombre.texto, tamano: nombre.tamano, color: colorNombre, ancla: "start" }),
        texto({
            x: 176,
            y: 162,
            texto: ajustarTexto(`Color de nombre: ${colorTexto}`, { maxAncho: 480, max: 22, min: 14 }).texto,
            tamano: 22,
            color: APAGADO,
            peso: 400,
            ancla: "start",
        }),
        texto({ x: 176, y: 197, texto: vitrina.texto, tamano: vitrina.tamano, color: TEXTO, peso: 400, ancla: "start" }),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, listaVitrina, lineaVitrina, dibujarVitrina };
