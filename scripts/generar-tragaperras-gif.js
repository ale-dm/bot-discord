// 🎰 Prepara el GIF genérico de los carretes girando de la tragaperras (assets/tragaperras/girando.gif, #1008),
// que usan la tirada automática y el respaldo cuando falla el GIF por tirada (#1040). La escena sale de
// src/juegos/casino/tragaperrasDibujo.js; se codifica a 600×360 con omggif y la misma paleta sin bandas del fondo
// morado que usa la ruleta, y cada fotograma intermedio solo guarda la zona que cambia. Va en bucle.
// gifenc y omggif son dependencias de producción (las usa el bot para los GIF de cada tirada, #1040). Uso:
//   node scripts/generar-tragaperras-gif.js
const fs = require("fs");
const path = require("path");
const { GifWriter } = require("omggif");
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
    const buf = Buffer.alloc(MAX_BYTES);
    const gif = new GifWriter(buf, ANCHO, ALTO, { palette: paleta.hex, loop: 0 });
    const delay = (fr) => Math.round(fr.delay / 10);
    const primero = mapear(renderizar(dibujo.dibujarEscena({ estado: "giro", fase: frames[0].fase })));
    gif.addFrame(0, 0, ANCHO, ALTO, primero, { delay: delay(frames[0]), disposal: 1 });
    let previo = primero;
    for (let i = 1; i < frames.length; i++) {
        const fr = frames[i];
        const actual = mapear(renderizar(dibujo.dibujarEscena({ estado: "giro", fase: fr.fase })));
        if (i === frames.length - 1) {
            gif.addFrame(0, 0, ANCHO, ALTO, actual, { delay: delay(fr), disposal: 1 });
        } else {
            const recorte = utils.fotogramaRecortado(actual, previo, paleta.transparente, ANCHO, ALTO);
            gif.addFrame(recorte.x, recorte.y, recorte.w, recorte.h, recorte.sub, {
                delay: delay(fr),
                disposal: 1,
                transparent: paleta.transparente,
            });
        }
        previo = actual;
    }
    return Buffer.from(buf.subarray(0, gif.end()));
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
