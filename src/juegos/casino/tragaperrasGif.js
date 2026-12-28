// GIF por tirada de la tragaperras (#1040): los carretes giran y paran de uno en uno en los símbolos que han salido
// de verdad, y el último fotograma es ya la escena del resultado. La paleta fija y los sprites de cada símbolo se
// preparan una sola vez (al primer giro) con resvg async; en cada tirada solo se dibuja el resultado y la base del
// giro y se recolocan los sprites, cediendo el event loop entre trozos para no bloquear al bot.
const { GifWriter } = require("omggif");
const utils = require("../../systems/casino/gif");
const base = require("../../systems/casino/dibujo");
const { ORDEN } = require("../../systems/casino/tragaperrasSimbolos");
const dibujo = require("./tragaperrasDibujo");
const { colocarSimbolo } = require("./tragaperrasSimbolosDibujo");

const W = 600;
const H = 360;
const K = W / dibujo.ANCHO;
const T = 150;
const LADO = Math.round(T * K);
const RX = dibujo.REELES.map((r) => Math.round(r.x * K));
const RY = Math.round(dibujo.REEL_Y * K);
const RW = Math.round(dibujo.REEL_ANCHO * K);
const RH = Math.round(dibujo.REEL_ALTO * K);
const RADIO = Math.round(dibujo.REEL_RADIO * K);
const CY = dibujo.CENTRO_Y;
const SEP = dibujo.SEPARACION_GIRO;
const FRAMES = 26;
const RETARDO_CS = 8; // 80 ms por fotograma
const PARADAS = [13, 18, 24]; // fotograma en que se para cada carrete (el 25 es el resultado completo)
const DURACION_MS = FRAMES * RETARDO_CS * 10;
const MAX_BYTES = 2 * 1024 * 1024;
const NIVELES = [
    { escala: 1.25, opacidad: 1 },
    { escala: 0.92, opacidad: 0.55 },
    { escala: 0.6, opacidad: 0.28 },
];

const ceder = () => new Promise((resolve) => setImmediate(resolve));

function opcionesRender(ancho = W) {
    return { ancho, fuentes: base.FUENTES, fuente: base.FUENTE };
}

function pixelRgba(hex) {
    const n = parseInt(String(hex).replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Máscara de un rectángulo redondeado (píxel central dentro), para no pintar fuera de las esquinas del carrete. */
function mascaraRedondeada(ancho, alto, radio) {
    const mascara = new Uint8Array(ancho * alto);
    for (let y = 0; y < alto; y++) {
        for (let x = 0; x < ancho; x++) {
            const px = x + 0.5;
            const py = y + 0.5;
            const dx = Math.max(radio - px, 0, px - (ancho - radio));
            const dy = Math.max(radio - py, 0, py - (alto - radio));
            if (dx * dx + dy * dy <= radio * radio) mascara[y * ancho + x] = 1;
        }
    }
    return mascara;
}

const MASCARA = mascaraRedondeada(RW, RH, RADIO);

function escenaResultado(vista) {
    return dibujo.dibujarEscena({ estado: "resultado", ...vista });
}

function vistaPaleta() {
    const carretes = ORDEN.slice(0, 3);
    return [
        { tipo: "perdida", multiplicador: "x0", carretes, apuesta: 100, neto: -100, bote: 12345 },
        { tipo: "doble", multiplicador: "x1", carretes: [ORDEN[0], ORDEN[0], ORDEN[1]], apuesta: 100, neto: 0, bote: 12345 },
        { tipo: "doble", multiplicador: "x2", carretes: [ORDEN[3], ORDEN[3], ORDEN[0]], apuesta: 100, neto: 100, bote: 12345 },
        { tipo: "triple", multiplicador: "x8", carretes: [ORDEN[4], ORDEN[4], ORDEN[4]], apuesta: 100, neto: 700, bote: 12345 },
        { tipo: "jackpot", multiplicador: "JACKPOT", carretes: ["7️⃣", "7️⃣", "7️⃣"], apuesta: 100, neto: 12245, bote: 10000 },
    ];
}

async function preparar() {
    const render = (svg, ancho = W) => utils.renderizarSvgAsync(svg, opcionesRender(ancho));
    const vistas = vistaPaleta();
    const fondoTodo = await render(dibujo.dibujarFondo());
    const escenas = await Promise.all([
        ...vistas.map((vista) => render(escenaResultado(vista))),
        render(dibujo.dibujarEscena({ estado: "giro", fase: 2, bote: 12345 })),
    ]);
    await ceder();
    const todo = Buffer.concat(escenas);
    const fondo = Buffer.concat(escenas.map(() => fondoTodo));
    const paleta = utils.construirPaleta(todo, fondo, {
        coloresFondo: 64,
        coloresFijos: dibujo.coloresPaletaSimbolos(),
        coloresResto: 100,
        pasoResto: 16,
        rampa: utils.rampaFondo(fondoTodo, 64),
    });
    await ceder();
    const mapear = utils.crearMapeador(paleta.colores);

    const lienzoSprite = (simbolo, { escala, opacidad }) => {
        const lienzo = base.crearLienzo({ ancho: T, alto: T, fondo: base.COLORES.CARTA, radio: 0 });
        lienzo.agregar(colocarSimbolo(simbolo, { x: T / 2, y: T / 2, escala, opacidad }));
        return lienzo.svg();
    };
    const sprites = [];
    for (const simbolo of ORDEN) {
        const niveles = [];
        for (const nivel of NIVELES) {
            const pix = await render(lienzoSprite(simbolo, nivel), LADO);
            niveles.push(mapear(pix));
            await ceder();
        }
        sprites.push(niveles);
    }
    const carta = mapear(Uint8Array.from(pixelRgba(base.COLORES.CARTA)))[0];
    return { paleta, mapear, sprites, carta };
}

let preparado = null;
function obtenerPreparado() {
    if (!preparado) {
        preparado = preparar().catch((e) => {
            preparado = null;
            throw e;
        });
    }
    return preparado;
}

async function mapearEnTrozos(mapear, pix) {
    const salida = new Uint8Array(pix.length / 4);
    const filas = 60;
    for (let y = 0; y < H; y += filas) {
        const hasta = Math.min(H, y + filas);
        const desdePix = y * W * 4;
        const hastaPix = hasta * W * 4;
        salida.set(mapear(pix.subarray(desdePix, hastaPix)), desdePix / 4);
        await ceder();
    }
    return salida;
}

function copiarCarrete(px, final, r) {
    const x = RX[r];
    for (let y = RY; y < RY + RH; y++) {
        const inicio = y * W + x;
        px.set(final.subarray(inicio, inicio + RW), inicio);
    }
}

function pintarCarreteGirando(px, r, f, objetivo, prep) {
    const x0 = RX[r];
    for (let y = 0; y < RH; y++) {
        const fila = (RY + y) * W + x0;
        const filaMascara = y * RW;
        for (let x = 0; x < RW; x++) if (MASCARA[filaMascara + x]) px[fila + x] = prep.carta;
    }
    // Distancia que falta para su parada: frena al acercarse al símbolo bueno.
    const q = (PARADAS[r] - f) / PARADAS[r];
    const falta = q * q * SEP * (14 + r * 4) + q * SEP;
    const pos = falta / SEP;
    const entero = Math.floor(pos);
    const frac = pos - entero;
    const sx = x0 + ((RW - LADO) >> 1);
    for (let j = -2; j <= 2; j++) {
        const s = (((objetivo + entero + j) % ORDEN.length) + ORDEN.length) % ORDEN.length;
        const y = CY + (frac - j) * SEP;
        const distancia = Math.abs(y - CY);
        const nivel = distancia < 42 ? 0 : distancia < 84 ? 1 : 2;
        const spr = prep.sprites[s][nivel];
        const sy = Math.round(y * K) - (LADO >> 1);
        for (let yy = 0; yy < LADO; yy++) {
            const gy = sy + yy;
            if (gy < RY || gy >= RY + RH) continue;
            const filaMascara = (gy - RY) * RW;
            const filaPx = gy * W;
            const filaSpr = yy * LADO;
            for (let xx = 0; xx < LADO; xx++) {
                const gx = sx + xx;
                if (gx < x0 || gx >= x0 + RW) continue;
                const color = spr[filaSpr + xx];
                if (color === prep.carta) continue;
                if (!MASCARA[filaMascara + (gx - x0)]) continue;
                px[filaPx + gx] = color;
            }
        }
    }
}

/**
 * Genera el GIF de una tirada: carretes girando que frenan de uno en uno en `carretes`, y último fotograma igual
 * a la escena del resultado. `boteAntes` es el bote que se enseña mientras gira; `bote` el de la escena final.
 * @returns {Promise<Buffer>}
 */
async function generarGiro({ carretes, tipo, multiplicador, apuesta, neto, boteAntes, bote }) {
    const prep = await obtenerPreparado();
    const render = (svg) => utils.renderizarSvgAsync(svg, opcionesRender());
    const [pixFinal, pixGiro] = await Promise.all([
        render(escenaResultado({ carretes, tipo, multiplicador, apuesta, neto, bote })),
        render(dibujo.dibujarEscena({ estado: "giro", fase: 2, bote: boteAntes })),
    ]);
    const final = await mapearEnTrozos(prep.mapear, pixFinal);
    const giro = await mapearEnTrozos(prep.mapear, pixGiro);
    const objetivos = carretes.map((s) => Math.max(0, ORDEN.indexOf(s)));
    const buf = Buffer.alloc(MAX_BYTES);
    const gif = new GifWriter(buf, W, H, { palette: prep.paleta.hex });
    let previo = null;
    for (let f = 0; f < FRAMES; f++) {
        if (f > 0) await ceder();
        const fin = f === FRAMES - 1;
        const px = Uint8Array.from(fin ? final : giro);
        if (!fin) {
            for (let r = 0; r < 3; r++) {
                if (f >= PARADAS[r]) copiarCarrete(px, final, r);
                else pintarCarreteGirando(px, r, f, objetivos[r], prep);
            }
        }
        if (!previo) {
            gif.addFrame(0, 0, W, H, px, { delay: RETARDO_CS, disposal: 1 });
        } else {
            const c = utils.fotogramaRecortado(px, previo, prep.paleta.transparente, W, H);
            gif.addFrame(c.x, c.y, c.w, c.h, c.sub, {
                delay: RETARDO_CS,
                disposal: 1,
                transparent: prep.paleta.transparente,
            });
        }
        previo = px;
    }
    return Buffer.from(buf.subarray(0, gif.end()));
}

module.exports = {
    DURACION_MS,
    FRAMES,
    PARADAS,
    generarGiro,
    // Solo para los tests: olvida la preparación una vez hecha.
    __reiniciarPreparacion() {
        preparado = null;
    },
};
