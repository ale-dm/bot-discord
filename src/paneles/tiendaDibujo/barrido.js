// Barrido de luz diagonal de las imágenes de la tienda (#1326), como el de la tarjeta de /perfil (#1148): una sola
// pasada en 1,5 s y después la imagen quieta. Se superpone encima del dibujo ya completo.
const { DORADO } = require("./comun");

const BARRIDO_MS = 1500;
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

/** Defs y grupo SVG del barrido para un lienzo de `ancho` × `alto`; sin `tiempoMs` o pasado `duracionMs`, vacío. */
function barridoLuz({ ancho, alto, tiempoMs, color = DORADO, radio = 18, duracionMs = BARRIDO_MS } = {}) {
    if (!(tiempoMs >= 0) || tiempoMs >= duracionMs) return { defs: "", svg: "" };
    const defs =
        `<clipPath id="barridoClip"><rect width="${ancho}" height="${alto}" rx="${radio}"/></clipPath>` +
        `<linearGradient id="brilloBarrido" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0" stop-color="#ffffff" stop-opacity="0"/>` +
        `<stop offset="0.32" stop-color="#ffffff" stop-opacity="0.08"/>` +
        `<stop offset="0.5" stop-color="#ffffff" stop-opacity="0.46"/>` +
        `<stop offset="0.68" stop-color="#ffffff" stop-opacity="0.08"/>` +
        `<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>` +
        `</linearGradient>`;
    const p = easeInOut(Math.max(0, Math.min(1, tiempoMs / duracionMs)));
    const x = -300 + p * (ancho + 640);
    const svg =
        `<g clip-path="url(#barridoClip)"><g transform="rotate(-18 ${ancho / 2} ${alto / 2})">` +
        `<rect x="${(x + 110).toFixed(1)}" y="-160" width="70" height="760" fill="${color}" opacity="0.16"/>` +
        `<rect x="${x.toFixed(1)}" y="-160" width="240" height="760" fill="url(#brilloBarrido)"/>` +
        `</g></g>`;
    return { defs, svg };
}

module.exports = { BARRIDO_MS, barridoLuz };
