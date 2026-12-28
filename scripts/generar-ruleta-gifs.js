// 🎡 Prepara los 37 GIF de la ruleta (uno por número) que se usan al apostar en /casino (#1007).
// La escena sale de src/juegos/casino/ruletaDibujo.js; se codifican a 600×360 con omggif y paleta propia
// (degradado del tapete sin bandas + colores de la rueda), y cada fotograma intermedio solo codifica la zona
// de la rueda que ha cambiado, con transparencia sobre el anterior para no disparar el peso.
// gifenc y omggif son dependencias de producción (las usa el bot para los GIF de la tragaperras, #1040). Uso:
//   node scripts/generar-ruleta-gifs.js
const fs = require("fs");
const path = require("path");
const { GifWriter } = require("omggif");
const { ASSETS_DIR } = require("../src/core/paths");
const { FUENTES, FUENTE } = require("../src/systems/casino/dibujo");
const dibujo = require("../src/juegos/casino/ruletaDibujo");
const utils = require("../src/systems/casino/gif");

const SALIDA = path.join(ASSETS_DIR, "ruleta");
const ANCHO = 600;
const ALTO = 360;
const COLORES_FONDO = 64;
const COLORES_RESTO = 62;
const MAX_BYTES = 4 * 1024 * 1024;

const renderizar = (svg) => utils.renderizarSvg(svg, { ancho: ANCHO, fuentes: FUENTES, fuente: FUENTE });

function codificarGif(numero, paleta, mapear) {
    const frames = dibujo.planDeGiro(numero);
    const buf = Buffer.alloc(MAX_BYTES);
    const gif = new GifWriter(buf, ANCHO, ALTO, { palette: paleta.hex });
    const delay = (fr) => Math.round(fr.delay / 10);
    const primero = mapear(renderizar(dibujo.dibujarEscena({ estado: frames[0].estado, numero, angulo: frames[0].angulo })));
    gif.addFrame(0, 0, ANCHO, ALTO, primero, { delay: delay(frames[0]), disposal: 1 });
    let previo = primero;
    for (let i = 1; i < frames.length; i++) {
        const fr = frames[i];
        const actual = mapear(renderizar(dibujo.dibujarEscena({ estado: fr.estado, numero, angulo: fr.angulo })));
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
    const primerNumero = dibujo.dibujarEscena({ estado: "giro", numero: 0, angulo: dibujo.planDeGiro(0)[0].angulo });
    const paleta = utils.construirPaleta(renderizar(primerNumero), pixFondo, {
        coloresFondo: COLORES_FONDO,
        coloresResto: COLORES_RESTO,
    });
    const mapear = utils.crearMapeador(paleta.colores);
    let total = 0;
    let mayor = 0;
    for (let numero = 0; numero <= 36; numero++) {
        const buf = codificarGif(numero, paleta, mapear);
        fs.writeFileSync(path.join(SALIDA, `ruleta-${numero}.gif`), buf);
        total += buf.length;
        mayor = Math.max(mayor, buf.length);
    }
    console.log(
        `Generados 37 GIF de ${ANCHO}×${ALTO} (${dibujo.FOTOGRAMAS} fotogramas, ${dibujo.DURACION_GIRO_MS} ms) en ${path.relative(
            process.cwd(),
            SALIDA,
        )}: ${(total / 1048576).toFixed(2)} MB en total, el mayor ${(mayor / 1024).toFixed(0)} KB. Paleta: ${
            paleta.colores.length
        } colores.`,
    );
}

main();
