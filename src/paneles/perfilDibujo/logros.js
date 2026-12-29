// Medallas de 🏅 Logros (#1075), como docs/planificacion/diseno/perfil/perfil-economia-logros.html:
// seis por página (3×2); las conseguidas con visto dorado y las pendientes con su aro de progreso o «?» si son secretas.
const { texto } = require("../../systems/casino/dibujo");
const { APAGADO, DORADO, TEXTO, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 360;
const RADIO = 44;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
const POSICIONES = [
    { x: 130, y: 120, etiquetaY: 192 },
    { x: 350, y: 120, etiquetaY: 192 },
    { x: 570, y: 120, etiquetaY: 192 },
    { x: 130, y: 270, etiquetaY: 342 },
    { x: 350, y: 270, etiquetaY: 342 },
    { x: 570, y: 270, etiquetaY: 342 },
];
const FONDO_MEDALLA = "#2a1545";
const ARO = "#ffffff2a";
const OSCURO = "#160a26";

function itemsDe(datos) {
    const lista = Array.isArray(datos.items) ? datos.items : [];
    return lista.slice(0, POSICIONES.length).map((item) => ({
        nombre: String(item.nombre ?? item.name ?? ""),
        completado: Boolean(item.completado ?? item.completed),
        secreto: Boolean(item.secreto ?? item.hidden),
        progreso: Math.max(0, Number(item.progreso ?? item.progress) || 0),
        objetivo: Math.max(0, Number(item.objetivo ?? item.target) || 0),
    }));
}

function ratioDe(item) {
    if (!(item.objetivo > 0)) return 0;
    return Math.max(0, Math.min(1, item.progreso / item.objetivo));
}

function etiqueta(item, posicion) {
    const nombre = item.secreto ? "???" : item.nombre;
    const ajustado = ajustarTexto(nombre, { maxAncho: 200, max: 19, min: 19, porDefecto: "?" });
    return texto({
        x: posicion.x,
        y: posicion.etiquetaY,
        texto: ajustado.texto,
        tamano: 19,
        color: item.completado && !item.secreto ? TEXTO : APAGADO,
        peso: 400,
    });
}

function medalla(item, posicion) {
    const { x, y } = posicion;
    if (item.secreto) {
        return (
            `<circle cx="${x}" cy="${y}" r="${RADIO}" fill="${FONDO_MEDALLA}" stroke="${ARO}" stroke-width="7"/>` +
            texto({ x, y: y + 9, texto: "?", tamano: 24, color: TEXTO }) +
            etiqueta(item, posicion)
        );
    }
    if (item.completado) {
        return (
            `<circle cx="${x}" cy="${y}" r="${RADIO}" fill="${DORADO}" stroke="${ARO}" stroke-width="7"/>` +
            `<path d="M${x - 18} ${y + 2}l12 13 24-28" stroke="${OSCURO}" stroke-width="9" fill="none" stroke-linecap="round"/>` +
            etiqueta(item, posicion)
        );
    }
    const ratio = ratioDe(item);
    const arco =
        ratio > 0
            ? `<circle cx="${x}" cy="${y}" r="${RADIO}" fill="none" stroke="${DORADO}" stroke-width="7" ` +
              `stroke-dasharray="${(CIRCUNFERENCIA * ratio).toFixed(2)} ${CIRCUNFERENCIA.toFixed(2)}" ` +
              `transform="rotate(-90 ${x} ${y})"/>`
            : "";
    return (
        `<circle cx="${x}" cy="${y}" r="${RADIO}" fill="${FONDO_MEDALLA}" stroke="${ARO}" stroke-width="7"/>` +
        arco +
        texto({ x, y: y + 9, texto: `${Math.floor(ratio * 100)}%`, tamano: 24, color: TEXTO }) +
        etiqueta(item, posicion)
    );
}

/** SVG de las medallas de la página de logros; `opciones.soloFondo` deja solo el lienzo. */
function dibujarLogros(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const items = itemsDe(datos);
    const completados = Math.max(0, Math.floor(Number(datos.completados) || 0));
    const total = Math.max(0, Math.floor(Number(datos.total) || 0));
    lienzo.agregar(
        texto({ x: 36, y: 50, texto: "LOGROS", tamano: 30, color: DORADO, ancla: "start" }),
        texto({ x: 664, y: 50, texto: `${completados} de ${total}`, tamano: 22, color: TEXTO, peso: 400, ancla: "end" }),
        items.map((item, i) => medalla(item, POSICIONES[i])).join(""),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, RADIO, POSICIONES, itemsDe, dibujarLogros };
