// Utilidades comunes para preparar los GIF de las mesas del casino (#1007, #1008, #1040): renderiza la escena con
// resvg (en sync para scripts y en async para no bloquear el bot), construye una paleta sin bandas para el degradado
// del fondo (colores propios del resto de la escena) y codifica fotogramas recortados a lo que cambia, con
// transparencia sobre el fotograma anterior.
const { Resvg, renderAsync } = require("@resvg/resvg-js");
const { quantize } = require("gifenc");
const { GifWriter } = require("omggif");

const OPCIONES_RENDER = ({ ancho, fuentes, fuente }) => ({
    fitTo: { mode: "width", value: ancho },
    font: { fontFiles: fuentes, loadSystemFonts: false, defaultFontFamily: fuente },
});

function renderizarSvg(svg, { ancho, fuentes, fuente }) {
    return new Resvg(svg, OPCIONES_RENDER({ ancho, fuentes, fuente })).render().pixels;
}

/** Igual que `renderizarSvg`, pero con resvg en async para no bloquear el event loop del bot. */
async function renderizarSvgAsync(svg, { ancho, fuentes, fuente }) {
    const imagen = await renderAsync(svg, OPCIONES_RENDER({ ancho, fuentes, fuente }));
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

/** Paleta de tonos para el degradado del fondo (en RGB de 8 bits, sin los 565 de gifenc). */
function rampaFondo(pixFondo, cantidad) {
    const todos = coloresUnicos(pixFondo, true).sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    if (todos.length <= cantidad) return todos;
    return Array.from({ length: cantidad }, (_, i) => todos[Math.round((i * (todos.length - 1)) / (cantidad - 1))]);
}

/** Colores del resto de la escena quitando los píxeles del fondo; `paso` toma uno de cada N píxeles. */
function coloresResto(pixFull, pixFondo, cantidad, paso = 1) {
    const resto = new Uint8Array(Math.ceil(pixFull.length / (4 * paso)) * 4);
    let j = 0;
    for (let i = 0; i < pixFull.length; i += 4 * paso) {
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
    return quantize(resto.subarray(0, j), cantidad, { format: "rgb565" });
}

function construirPaleta(
    pixFull,
    pixFondo,
    { coloresFondo = 64, coloresResto: maxResto = 62, coloresFijos = [], pasoResto = 1, rampa = null } = {},
) {
    const colores = [];
    const vistos = new Set();
    const tonosFondo = rampa || rampaFondo(pixFondo, coloresFondo);
    for (const c of [...tonosFondo, ...coloresFijos, ...coloresResto(pixFull, pixFondo, maxResto, pasoResto)]) {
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
    // 0 = sin calcular en la caché; se guarda el índice + 1 para no rellenar los 16 M de entradas al crearla.
    const cache = new Uint16Array(1 << 24);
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
            if (indice === 0) {
                indice = masCercano(r, g, b) + 1;
                cache[key] = indice;
            }
            salida[j] = indice - 1;
        }
        return salida;
    };
}

function cajaCambios(actual, previo, ancho, alto) {
    let x0 = ancho;
    let y0 = alto;
    let x1 = -1;
    let y1 = -1;
    for (let i = 0; i < actual.length; i++) {
        if (actual[i] === previo[i]) continue;
        const x = i % ancho;
        const y = (i / ancho) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
    }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function fotogramaRecortado(actual, previo, transparente, ancho, alto) {
    const caja = cajaCambios(actual, previo, ancho, alto);
    const sub = new Uint8Array(caja.w * caja.h);
    for (let y = 0; y < caja.h; y++) {
        for (let x = 0; x < caja.w; x++) {
            const gi = (caja.y + y) * ancho + (caja.x + x);
            sub[y * caja.w + x] = actual[gi] !== previo[gi] ? actual[gi] : transparente;
        }
    }
    return { ...caja, sub };
}

/** Codifica los fotogramas de una animación con la paleta y el recorte de cambios en los intermedios. */
function codificarFrames({ ancho, alto, maxBytes, paleta, mapear, frames, dibujar, bucle = false }) {
    const buf = Buffer.alloc(maxBytes);
    const gif = new GifWriter(buf, ancho, alto, { palette: paleta.hex, ...(bucle ? { loop: 0 } : {}) });
    const delay = (fr) => Math.round(fr.delay / 10);
    const primero = mapear(dibujar(frames[0]));
    gif.addFrame(0, 0, ancho, alto, primero, { delay: delay(frames[0]), disposal: 1 });
    let previo = primero;
    for (let i = 1; i < frames.length; i++) {
        const fr = frames[i];
        const actual = mapear(dibujar(fr));
        if (i === frames.length - 1) {
            gif.addFrame(0, 0, ancho, alto, actual, { delay: delay(fr), disposal: 1 });
        } else {
            const recorte = fotogramaRecortado(actual, previo, paleta.transparente, ancho, alto);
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

module.exports = {
    renderizarSvg,
    renderizarSvgAsync,
    coloresUnicos,
    rampaFondo,
    coloresResto,
    construirPaleta,
    crearMapeador,
    cajaCambios,
    fotogramaRecortado,
    codificarFrames,
};
