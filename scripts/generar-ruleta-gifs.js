// 🎡 Prepara los 37 GIF de la ruleta (uno por número) que se usan al apostar en /casino (#1007).
// La escena sale de src/juegos/casino/ruletaDibujo.js; se codifican a 600×360 con omggif y paleta propia
// (degradado del tapete sin bandas + colores de la rueda), y cada fotograma intermedio solo codifica la zona
// de la rueda que ha cambiado, con transparencia sobre el anterior para no disparar el peso.
// gifenc y omggif son dependencias de desarrollo: la imagen Docker solo usa los GIF de assets/ruleta. Uso:
//   node scripts/generar-ruleta-gifs.js
const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const { quantize } = require("gifenc");
const { GifWriter } = require("omggif");
const { ASSETS_DIR } = require("../src/core/paths");
const { FUENTES, FUENTE } = require("../src/systems/casino/dibujo");
const dibujo = require("../src/juegos/casino/ruletaDibujo");

const SALIDA = path.join(ASSETS_DIR, "ruleta");
const ANCHO = 600;
const ALTO = 360;
const COLORES_FONDO = 64;
const COLORES_RESTO = 62;
const MAX_BYTES = 4 * 1024 * 1024;

function renderizar(svg) {
    const imagen = new Resvg(svg, {
        fitTo: { mode: "width", value: ANCHO },
        font: { fontFiles: FUENTES, loadSystemFonts: false, defaultFontFamily: FUENTE },
    }).render();
    return imagen.pixels;
}

function coloresUnicos(pixels, soloOpacos = false) {
    const mapa = new Map();
    for (let i = 0; i < pixels.length; i += 4) {
        if (soloOpacos && pixels[i + 3] !== 255) continue;
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const key = (r << 16) | (g << 8) | b;
        if (!mapa.has(key)) mapa.set(key, [r, g, b]);
    }
    return [...mapa.values()];
}

/** Paleta de 64 tonos para el degradado del tapete (en RGB de 8 bits, sin los 565 de gifenc). */
function rampaFondo(pixFondo, cantidad) {
    const todos = coloresUnicos(pixFondo, true).sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    if (todos.length <= cantidad) return todos;
    return Array.from({ length: cantidad }, (_, i) => todos[Math.round((i * (todos.length - 1)) / (cantidad - 1))]);
}

/** Colores del resto de la escena (rueda, marco, panel) quitando los píxeles del fondo. */
function coloresResto(pixFull, pixFondo) {
    const resto = new Uint8Array(pixFull.length);
    let j = 0;
    for (let i = 0; i < pixFull.length; i += 4) {
        if (
            pixFull[i] === pixFondo[i] &&
            pixFull[i + 1] === pixFondo[i + 1] &&
            pixFull[i + 2] === pixFondo[i + 2] &&
            pixFull[i + 3] === pixFondo[i + 3]
        )
            continue;
        resto[j++] = pixFull[i];
        resto[j++] = pixFull[i + 1];
        resto[j++] = pixFull[i + 2];
        resto[j++] = pixFull[i + 3];
    }
    return quantize(resto.subarray(0, j), COLORES_RESTO, { format: "rgb565" });
}

function construirPaleta(pixFull, pixFondo) {
    const colores = [];
    const vistos = new Set();
    for (const c of [...rampaFondo(pixFondo, COLORES_FONDO), ...coloresResto(pixFull, pixFondo)]) {
        const key = ((c[0] || 0) << 16) | ((c[1] || 0) << 8) | (c[2] || 0);
        if (!vistos.has(key)) {
            vistos.add(key);
            colores.push([c[0] || 0, c[1] || 0, c[2] || 0]);
        }
    }
    if (colores.length > 255) colores.length = 255;
    let len = 1;
    while (len < colores.length + 1) len <<= 1;
    const transparente = len - 1;
    const hex = Array.from({ length: len }, (_, i) => {
        const c = colores[i] || [0, 0, 0];
        return (c[0] << 16) | (c[1] << 8) | c[2];
    });
    return { colores, hex, transparente };
}

function crearMapeador(colores) {
    const cache = new Uint16Array(1 << 24).fill(65535);
    const masCercano = (r, g, b) => {
        let indice = 0;
        let menor = Infinity;
        for (let i = 0; i < colores.length; i++) {
            const c = colores[i];
            const dr = c[0] - r;
            const dg = c[1] - g;
            const db = c[2] - b;
            const distancia = dr * dr + dg * dg + db * db;
            if (distancia < menor) {
                menor = distancia;
                indice = i;
            }
        }
        return indice;
    };
    return (pixels) => {
        const salida = new Uint8Array(pixels.length / 4);
        for (let i = 0, j = 0; i < pixels.length; i += 4, j++) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const key = (r << 16) | (g << 8) | b;
            let indice = cache[key];
            if (indice === 65535) {
                indice = masCercano(r, g, b);
                cache[key] = indice;
            }
            salida[j] = indice;
        }
        return salida;
    };
}

function cajaCambios(actual, previo) {
    let x0 = ANCHO;
    let y0 = ALTO;
    let x1 = -1;
    let y1 = -1;
    for (let i = 0; i < actual.length; i++) {
        if (actual[i] === previo[i]) continue;
        const x = i % ANCHO;
        const y = (i / ANCHO) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
    }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function fotogramaRecortado(actual, previo, transparente) {
    const caja = cajaCambios(actual, previo);
    const sub = new Uint8Array(caja.w * caja.h);
    for (let y = 0; y < caja.h; y++) {
        for (let x = 0; x < caja.w; x++) {
            const gi = (caja.y + y) * ANCHO + (caja.x + x);
            sub[y * caja.w + x] = actual[gi] !== previo[gi] ? actual[gi] : transparente;
        }
    }
    return { ...caja, sub };
}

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
            const recorte = fotogramaRecortado(actual, previo, paleta.transparente);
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
    const paleta = construirPaleta(renderizar(primerNumero), pixFondo);
    const mapear = crearMapeador(paleta.colores);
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
