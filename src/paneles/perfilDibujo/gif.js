// GIF de las animaciones de /perfil (#1070): reutiliza el render async y la paleta/recorte de
// src/systems/casino/gif.js, y cede el bucle de eventos entre fotogramas para no bloquear al bot.
const { GifWriter } = require("omggif");
const utils = require("../../systems/casino/gif");
const base = require("../../systems/casino/dibujo");
const { ANIMACIONES, planFotogramas, PASO_MS, DURACION_MS } = require("./animaciones");

const ANCHO_GIF = 600;
const MAX_BYTES = 4 * 1024 * 1024;

const ceder = () => new Promise((resolve) => setImmediate(resolve));

function tamanoGif(alto, ancho = ANCHO_GIF) {
    return { ancho, alto: Math.round((alto * ancho) / 700) };
}

async function mapearEnTrozos(mapear, pix, ancho, alto) {
    const salida = new Uint8Array(pix.length / 4);
    const filas = 40;
    for (let y = 0; y < alto; y += filas) {
        const hasta = Math.min(alto, y + filas);
        const desdePix = y * ancho * 4;
        const hastaPix = hasta * ancho * 4;
        salida.set(mapear(pix.subarray(desdePix, hastaPix)), desdePix / 4);
        await ceder();
    }
    return salida;
}

async function prepararPaleta({ dibujar, datos, plan, ancho, alto, paleta: ajustesPaleta = {} }) {
    const render = (svg) => utils.renderizarSvgAsync(svg, { ancho, fuentes: base.FUENTES, fuente: base.FUENTE });
    const pixFondo = await render(dibujar(datos, { soloFondo: true }));
    await ceder();
    const pixFinal = await render(dibujar(datos, { tiempoMs: plan.at(-1).t }));
    await ceder();
    if (pixFinal.length !== ancho * alto * 4) {
        throw new Error(`Imagen de tamaño inesperado: ${pixFinal.length} bytes para ${ancho}×${alto}`);
    }
    const paleta = utils.construirPaleta(pixFinal, pixFondo, {
        coloresFondo: 64,
        coloresResto: 62,
        pasoResto: 4,
        ...ajustesPaleta,
    });
    await ceder();
    return { paleta, mapear: utils.crearMapeador(paleta.colores), render };
}

function agregarFotograma(gif, actual, previo, paleta, ancho, alto, delay) {
    if (!previo) {
        gif.addFrame(0, 0, ancho, alto, actual, { delay, disposal: 1 });
        return;
    }
    const recorte = utils.fotogramaRecortado(actual, previo, paleta.transparente, ancho, alto);
    gif.addFrame(recorte.x, recorte.y, recorte.w, recorte.h, recorte.sub, {
        delay,
        disposal: 1,
        transparent: paleta.transparente,
    });
}

function iguales(a, b) {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
}

function delayCs(ms) {
    return Math.max(2, Math.round(ms / 10));
}

/** GIF a partir de una definición de animación (dibujar, alto, finMs…), para reutilizar el motor en más paneles. */
async function generarGifCon(def, datos = {}, opciones = {}) {
    if (!def || typeof def.dibujar !== "function") throw new Error("Animación sin dibujar");
    const altoDef = typeof def.alto === "function" ? def.alto(datos) : def.alto;
    const { ancho, alto } = tamanoGif(altoDef, opciones.ancho || ANCHO_GIF);
    const plan = planFotogramas(def.finMs, def.pasoMs || PASO_MS, def.duracionMs || DURACION_MS);
    const paleta = typeof def.paleta === "function" ? def.paleta(datos) : def.paleta || {};
    const prep = await prepararPaleta({ dibujar: def.dibujar, datos, plan, ancho, alto, paleta });
    const buf = Buffer.alloc(MAX_BYTES);
    // Sin `loop` no se escribe el bloque NETSCAPE2.0: el GIF se ve una sola vez y se queda en el último fotograma.
    const ajustesGif = { palette: prep.paleta.hex, ...(opciones.bucle === false ? {} : { loop: 0 }) };
    const gif = new GifWriter(buf, ancho, alto, ajustesGif);
    let ultimo = null;
    let escrito = null;
    let pendienteMs = 0;
    const cerrar = (frame) => {
        agregarFotograma(gif, frame, escrito, prep.paleta, ancho, alto, delayCs(pendienteMs));
        escrito = frame;
    };
    for (const fotograma of plan) {
        const pix = await prep.render(def.dibujar(datos, { tiempoMs: fotograma.t }));
        const actual = await mapearEnTrozos(prep.mapear, pix, ancho, alto);
        await ceder();
        if (ultimo && iguales(actual, ultimo)) {
            pendienteMs += fotograma.delay;
            continue;
        }
        if (ultimo) cerrar(ultimo);
        ultimo = actual;
        pendienteMs = fotograma.delay;
    }
    if (ultimo) cerrar(ultimo);
    return Buffer.from(buf.subarray(0, gif.end()));
}

async function generarGifDe(tipo, datos = {}, opciones = {}) {
    const def = ANIMACIONES[tipo];
    if (!def) throw new Error(`Animación desconocida: ${tipo}`);
    return generarGifCon(def, datos, opciones);
}

module.exports = { ANCHO_GIF, tamanoGif, mapearEnTrozos, prepararPaleta, agregarFotograma, generarGifCon, generarGifDe, ceder };
