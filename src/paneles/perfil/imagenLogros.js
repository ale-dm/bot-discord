// Medallas de 🏅 Logros (#1075): seis medallas por página (conseguidas, pendientes con su progreso y secretas sin
// revelar). La imagen sale de la misma lista y resumen que el texto.
const dibujo = require("../perfilDibujo");

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Datos que dibuja `perfilDibujo/logros.js`; `items` ya viene filtrado y con los secretos tapados si toca. */
function datosLogros({ items = [], completados = 0, total = 0 } = {}) {
    return {
        tipo: "logros",
        completados: entero(completados),
        total: entero(total),
        items: (Array.isArray(items) ? items : []).slice(0, 6).map((item) => ({
            nombre: String(item.nombre ?? ""),
            completado: Boolean(item.completado),
            secreto: Boolean(item.secreto),
            progreso: entero(item.progreso),
            objetivo: entero(item.objetivo),
        })),
    };
}

/** Meta de imagen para `pantallaV2.pantalla` con las medallas de la página de logros. */
function metaLogros({ datos, extraTitulo = null, sinImagen }) {
    const listos = datosLogros(datos);
    return {
        tipo: "imagen",
        etiqueta: "logros",
        prefijo: "perfil-logros",
        datos: listos,
        ...(extraTitulo ? { extraTitulo } : {}),
        png: () => dibujo.renderizarLogros(listos),
        sinImagen,
    };
}

module.exports = { datosLogros, metaLogros };
