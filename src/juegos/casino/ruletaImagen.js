// Imágenes de la ruleta: los GIF de cada número (assets/ruleta, preparados por scripts/generar-ruleta-gifs.js) y el
// PNG del resultado dibujado al terminar. Si falta o falla un fichero se responde sin imagen y se paga igual.
const fs = require("fs");
const path = require("path");
const { ASSETS_DIR } = require("../../core/paths");
const { createLogger } = require("../../core/logger");
const dibujo = require("./ruletaDibujo");

const log = createLogger("Ruleta");
const NOMBRE_GIF = "ruleta.gif";
const NOMBRE_PNG = "ruleta.png";
const DIR_GIFS = path.join(ASSETS_DIR, "ruleta");

function rutaGif(numero) {
    return path.join(DIR_GIFS, `ruleta-${Number(numero)}.gif`);
}

function leerGif(numero) {
    try {
        return fs.readFileSync(rutaGif(numero));
    } catch (e) {
        log.warn(`No se pudo leer el GIF de la ruleta (${numero}): ${e.message}`);
        return null;
    }
}

async function dibujarResultado(vista) {
    try {
        return await dibujo.renderizarResultado(vista);
    } catch (e) {
        log.warn(`No se pudo dibujar el resultado de la ruleta: ${e.message}`);
        return null;
    }
}

function esperarGiro() {
    return new Promise((resolve) => setTimeout(resolve, dibujo.ESPERA_GIRO_MS));
}

module.exports = { NOMBRE_GIF, NOMBRE_PNG, DIR_GIFS, rutaGif, leerGif, dibujarResultado, esperarGiro };
