// Camino del pase dibujado (#1074): diez niveles (1-10 o 11-20 según tu nivel), cobrados, alcanzados o por
// alcanzar, con el tramo recorrido animado una sola vez al entrar. Si falla o tarda, sale la imagen fija.
const dibujo = require("../perfilDibujo");
const { LIMITE_ANIMACION_MS } = require("./imagenBase");

/** Meta de imagen para `pantallaV2.pantalla` con el camino del pase; `datos` es lo que dibuja `caminoPase.js`. */
function metaCaminoPase({ datos, sinImagen }) {
    return {
        tipo: "imagen",
        etiqueta: "camino del pase",
        prefijo: "perfil-pase",
        prefijoAnimada: "perfil-pase-animada",
        datos,
        pase: datos,
        png: () => dibujo.renderizarCaminoPase(datos),
        gif: () => dibujo.generarGifPase(datos, { bucle: false, ancho: 700 }),
        limiteAnimacionMs: LIMITE_ANIMACION_MS,
        sinImagen,
    };
}

module.exports = { metaCaminoPase };
