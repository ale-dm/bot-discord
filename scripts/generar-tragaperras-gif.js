// 🎰 Prepara el GIF genérico de los carretes girando de la tragaperras (assets/tragaperras/girando.gif, #1008),
// que usan la tirada automática y el respaldo cuando falla el GIF por tirada (#1040). La escena sale de
// src/juegos/casino/tragaperrasDibujo.js; se codifica a 600×360 con omggif y la misma paleta sin bandas del fondo
// morado que usa la ruleta, y cada fotograma intermedio solo guarda la zona que cambia. Va en bucle.
// gifenc y omggif son dependencias de producción (las usa el bot para los GIF de cada tirada, #1040). Uso:
//   node scripts/generar-tragaperras-gif.js
const fs = require("fs");
const path = require("path");
const { ASSETS_DIR } = require("../src/core/paths");
const { FUENTES, FUENTE } = require("../src/systems/casino/dibujo");
const dibujo = require("../src/juegos/casino/tragaperrasDibujo");
const utils = require("../src/systems/casino/gif");

const SALIDA = path.join(ASSETS_DIR, "tragaperras");
const RUTA = path.join(SALIDA, "girando.gif");
const ANCHO = 600;
const ALTO = 360;
const COLORES_FONDO = 64;
const COLORES_RESTO = 60;
const MAX_BYTES = 2 * 1024 * 1024;

const renderizar = (svg) => utils.renderizarSvg(svg, { ancho: ANCHO, fuentes: FUENTES, fuente: FUENTE });

function codificarGif(paleta, mapear) {
    const frames = dibujo.planDeGiro();
    const dibujar = (fr) => renderizar(dibujo.dibujarEscena({ estado: "giro", fase: fr.fase }));
    return utils.codificarFrames({ ancho: ANCHO, alto: ALTO, maxBytes: MAX_BYTES, paleta, mapear, frames, dibujar, bucle: true });
}

function main() {
    fs.mkdirSync(SALIDA, { recursive: true });
    const pixFondo = renderizar(dibujo.dibujarFondo());
    const primerFrame = dibujo.dibujarEscena({ estado: "giro", fase: 0 });
    const paleta = utils.construirPaleta(renderizar(primerFrame), pixFondo, {
        coloresFondo: COLORES_FONDO,
        coloresFijos: dibujo.coloresPaletaSimbolos(),
        coloresResto: COLORES_RESTO,
    });
    const buf = codificarGif(paleta, utils.crearMapeador(paleta.colores));
    fs.writeFileSync(RUTA, buf);
    console.log(
        `Generado ${path.relative(process.cwd(), RUTA)}: ${ANCHO}×${ALTO}, ${dibujo.FOTOGRAMAS} fotogramas, ${
            dibujo.DURACION_GIRO_MS
        } ms, ${(buf.length / 1024).toFixed(0)} KB. Paleta: ${paleta.colores.length} colores.`,
    );
}

main();
