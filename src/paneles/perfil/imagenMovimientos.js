// Línea del dinero de los últimos 30 días en 📜 Movimientos (#1075), con la evolución de `patrimonioDiario`.
const dibujo = require("../perfilDibujo");

/** Datos que dibuja `perfilDibujo/movimientos.js`: puntos {dia,total} y el cambio neto. */
function datosMovimientos({ puntos = [], neto = 0, propio = true } = {}) {
    const lista = (Array.isArray(puntos) ? puntos : []).slice(-30).map((punto) => ({
        dia: String(punto?.dia ?? ""),
        total: Math.round(Number(punto?.total) || 0),
    }));
    return { tipo: "lineaDinero", propio: Boolean(propio), puntos: lista, neto: Math.round(Number(neto) || 0) };
}

/** Meta de imagen para `pantallaV2.pantalla` con la línea del dinero. */
function metaMovimientos({ datos, extraTitulo = null, sinImagen }) {
    const listos = datosMovimientos(datos);
    return {
        tipo: "imagen",
        etiqueta: "movimientos",
        prefijo: "perfil-movimientos",
        datos: listos,
        ...(extraTitulo ? { extraTitulo } : {}),
        png: () => dibujo.renderizarMovimientos(listos),
        sinImagen,
    };
}

module.exports = { datosMovimientos, metaMovimientos };
