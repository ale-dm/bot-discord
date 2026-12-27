// Imágenes de la tragaperras: el GIF de carretes girando (assets/tragaperras/girando.gif, preparado por
// scripts/generar-tragaperras-gif.js) y los PNG que se dibujan al vuelo (resultado, resumen de la serie y ayuda).
// Si falta o falla un fichero se responde sin imagen y se cobra y paga igual.
const fs = require("fs");
const path = require("path");
const { ASSETS_DIR } = require("../../core/paths");
const { createLogger } = require("../../core/logger");
const dibujo = require("./tragaperrasDibujo");

const log = createLogger("Tragaperras");
const DIR_GIFS = path.join(ASSETS_DIR, "tragaperras");
const RUTA_GIF_GIRO = path.join(DIR_GIFS, "girando.gif");
const NOMBRE_GIF = "tragaperras.gif";
const NOMBRE_PNG = "tragaperras.png";
const NOMBRE_RESUMEN = "resumen.png";
const NOMBRE_AYUDA = "ayuda.png";

function leerGifGiro() {
    try {
        return fs.readFileSync(RUTA_GIF_GIRO);
    } catch (e) {
        log.warn(`No se pudo leer el GIF de la tragaperras: ${e.message}`);
        return null;
    }
}

async function dibujarCon(nombre, tarea) {
    try {
        return await tarea();
    } catch (e) {
        log.warn(`No se pudo dibujar ${nombre} de la tragaperras: ${e.message}`);
        return null;
    }
}

const dibujarResultado = (vista) => dibujarCon("el resultado", () => dibujo.renderizarResultado(vista));
const dibujarResumen = (vista) => dibujarCon("el resumen", () => dibujo.renderizarResumen(vista));
const dibujarAyuda = () => dibujarCon("la ayuda", () => dibujo.renderizarAyuda());

function esperarGiro() {
    return new Promise((resolve) => setTimeout(resolve, dibujo.ESPERA_GIRO_MS));
}

module.exports = {
    DIR_GIFS,
    RUTA_GIF_GIRO,
    NOMBRE_GIF,
    NOMBRE_PNG,
    NOMBRE_RESUMEN,
    NOMBRE_AYUDA,
    leerGifGiro,
    dibujarResultado,
    dibujarResumen,
    dibujarAyuda,
    esperarGiro,
};
