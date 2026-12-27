// Los ocho símbolos de la tragaperras dibujados en SVG (resvg no pinta emojis). Cada uno ocupa un cuadrado
// centrado en (0, 0) de unos 90 px, con el color y la forma de docs/planificacion/diseno/casino/tragaperras.svg.
// Se distinguen de un vistazo en móvil: cereza roja doble, limón amarillo, naranja con hoja, uvas moradas,
// campana dorada, diamante azul, estrella amarilla y siete rojo.

const DIBUJOS = {
    "🍒": `
        <path d="M-20 14Q-6-30 22-40M20 20Q14-12 22-40" fill="none" stroke="#3d7a2a" stroke-width="6"/>
        <circle cx="-20" cy="22" r="20" fill="#c8232c"/>
        <circle cx="20" cy="28" r="20" fill="#e0313b"/>
        <circle cx="-27" cy="15" r="5" fill="#fff" opacity=".6"/>
        <circle cx="13" cy="21" r="5" fill="#fff" opacity=".6"/>`,
    "🍋": `
        <path d="M-42 0Q-24-32 8-28Q36-20 44 0Q28 30-6 30Q-32 24-42 0Z" fill="#f4d21f" stroke="#c9a400" stroke-width="3"/>
        <ellipse cx="-10" cy="-10" rx="14" ry="6" fill="#fff" opacity=".5"/>`,
    "🍊": `
        <circle cx="0" cy="4" r="34" fill="#f58a1f" stroke="#b85c00" stroke-width="3"/>
        <path d="M-4-30Q2-44 20-42Q14-30 0-27Z" fill="#3d7a2a"/>
        <ellipse cx="-12" cy="-8" rx="12" ry="6" fill="#fff" opacity=".35"/>
        <circle cx="10" cy="16" r="2.5" fill="#b85c00" opacity=".55"/>
        <circle cx="-4" cy="22" r="2.5" fill="#b85c00" opacity=".55"/>
        <circle cx="20" cy="0" r="2.5" fill="#b85c00" opacity=".55"/>`,
    "🍇": `
        <path d="M0-26Q4-40 18-40" fill="none" stroke="#3d7a2a" stroke-width="6"/>
        <circle cx="-20" cy="-14" r="13" fill="#7b3fb0" stroke="#4c2373" stroke-width="2"/>
        <circle cx="2" cy="-14" r="13" fill="#7b3fb0" stroke="#4c2373" stroke-width="2"/>
        <circle cx="22" cy="-14" r="13" fill="#7b3fb0" stroke="#4c2373" stroke-width="2"/>
        <circle cx="-10" cy="6" r="13" fill="#7b3fb0" stroke="#4c2373" stroke-width="2"/>
        <circle cx="12" cy="6" r="13" fill="#7b3fb0" stroke="#4c2373" stroke-width="2"/>
        <circle cx="1" cy="26" r="13" fill="#7b3fb0" stroke="#4c2373" stroke-width="2"/>
        <circle cx="-3" cy="-19" r="3" fill="#fff" opacity=".35"/>`,
    "🔔": `
        <path d="M-36 24Q-24 16-24-8a24 26 0 0 1 48 0Q24 16 36 24Z" fill="#f2b51d" stroke="#a87700" stroke-width="3"/>
        <circle cy="34" r="9" fill="#a87700"/>
        <rect x="-6" y="-42" width="12" height="10" rx="4" fill="#a87700"/>
        <ellipse cx="-9" cy="-12" rx="6" ry="12" fill="#fff" opacity=".25"/>`,
    "💎": `
        <path d="M-38-12-20-32H20L38-12 0 36Z" fill="#59c8ee" stroke="#1d7fa8" stroke-width="3"/>
        <path d="M-38-12H38M-12-12 0 36 12-12M-20-32-12-12 0-32 12-12 20-32" fill="none" stroke="#1d7fa8" stroke-width="2"/>
        <path d="M-20-32-12-12H-2L-8-30Z" fill="#fff" opacity=".3"/>`,
    "⭐": `
        <path d="M0-40 11-13 40-11 18 8 25 36 0 21-25 36-18 8-40-11-11-13Z" fill="#ffd23f" stroke="#c48f00" stroke-width="3"/>
        <path d="M0-28 7-10 25-8 11 3 15 21 0 12-15 21-11 3-25-8-7-10Z" fill="#fff" opacity=".22"/>`,
    "7️⃣": `
        <text x="0" y="34" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="94" fill="#c8232c" stroke="#e3bd68" stroke-width="3">7</text>`,
};

const HEX = /#[0-9a-fA-F]{3,6}\b/g;
const COLOR_CARTA = "#fdfbf5";

function normalizarHex(hex) {
    if (hex.length === 4) return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase();
    return hex.toLowerCase();
}

function hexARgb(hex) {
    const n = parseInt(normalizarHex(hex).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const COLORES_BASE = [...new Set(Object.values(DIBUJOS).join(" ").match(HEX).map(normalizarHex))];

/** Los colores de todos los dibujos, con sus versiones tenues mezcladas con la tarjeta del carrete. */
function coloresSimbolos({ opacidades = [1, 0.28], fondo = COLOR_CARTA } = {}) {
    const fondoRgb = hexARgb(fondo);
    const salida = [fondoRgb];
    const vistos = new Set([fondoRgb.join(",")]);
    for (const hex of COLORES_BASE) {
        const rgb = hexARgb(hex);
        for (const op of opacidades) {
            const color = op >= 1 ? rgb : rgb.map((c, i) => Math.round(fondoRgb[i] * (1 - op) + c * op));
            const clave = color.join(",");
            if (vistos.has(clave)) continue;
            vistos.add(clave);
            salida.push(color);
        }
    }
    return salida;
}

/** El dibujo SVG del símbolo, centrado en (0, 0). */
function svgSimbolo(simbolo) {
    return DIBUJOS[simbolo] || DIBUJOS["⭐"];
}

/** El símbolo colocado en (x, y), escalado y con opacidad opcional (los de arriba y abajo van tenues). */
function colocarSimbolo(simbolo, { x = 0, y = 0, escala = 1, opacidad = 1 } = {}) {
    const op = opacidad !== 1 ? ` opacity="${opacidad}"` : "";
    return `<g transform="translate(${x} ${y}) scale(${escala})"${op}>${svgSimbolo(simbolo)}</g>`;
}

module.exports = { DIBUJOS, COLOR_CARTA, COLORES_BASE, svgSimbolo, colocarSimbolo, coloresSimbolos };
