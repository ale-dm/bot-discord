// Base del dibujo de mesas de casino: colores, fuente, lienzo SVG y render a PNG con resvg.
// La usan las mesas de las partidas (blackjack y las que vengan detrás); cada mesa solo arma su SVG.
const path = require("path");
const { renderAsync } = require("@resvg/resvg-js");

const FUENTE = "Outfit";
const FUENTES = [
    path.join(__dirname, "../../../assets/fonts/Outfit-Regular.ttf"),
    path.join(__dirname, "../../../assets/fonts/Outfit-Bold.ttf"),
];

const COLORES = {
    MESA_CENTRO: "#1b8a55",
    MESA_BORDE: "#093522",
    DORADO: "#e3bd68",
    TEXTO: "#f4ecd8",
    CARTA: "#fdfbf5",
    ROJO: "#c8232c",
    NEGRO: "#161a1d",
    REVERSO: "#8b1e2d",
    VERDE: "#138a4a",
    RUEDA_BORDE: "#5a3416",
    RUEDA_CENTRO: "#7a4a20",
    GANANCIA: "#7dffa8",
    PERDIDA: "#ff8a8a",
    SOMBRA: "#000000",
};

/** Marco dorado por defecto de las escenas de casino. */
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };

/** Atributos SVG de un rectángulo redondeado, con sombra opcional. */
function rect({ x = 0, y = 0, ancho, alto, radio = 0, fill = "none", stroke = null, grosor = 1, opacidad = 1 }) {
    const borde = stroke ? ` stroke="${stroke}" stroke-width="${grosor}"` : "";
    const op = opacidad !== 1 ? ` opacity="${opacidad}"` : "";
    return `<rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="${radio}" fill="${fill}"${borde}${op}/>`;
}

function esc(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

/** Texto SVG con la fuente Outfit. `ancla`: start, middle o end. `trazo`: contorno opcional detrás del relleno. */
function texto({
    x,
    y,
    texto: contenido,
    tamano = 14,
    peso = 700,
    color = COLORES.TEXTO,
    ancla = "middle",
    espaciado = 0,
    opacidad = 1,
    trazo = null,
    grosorTrazo = 2,
}) {
    const tracking = espaciado ? ` letter-spacing="${espaciado}"` : "";
    const op = opacidad !== 1 ? ` opacity="${opacidad}"` : "";
    const borde = trazo ? ` stroke="${trazo}" stroke-width="${grosorTrazo}" paint-order="stroke" stroke-linejoin="round"` : "";
    return `<text x="${x}" y="${y}" text-anchor="${ancla}" font-family="${FUENTE}" font-weight="${peso}" font-size="${tamano}" fill="${color}"${borde}${tracking}${op}>${esc(contenido)}</text>`;
}

/** Número con separador de miles siempre (también en cuatro cifras: 1.000, 9.975), como en las escenas. */
function formatoNumero(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Un neto con su signo delante: +1.000, -500. */
function formatoNeto(neto) {
    return `${Number(neto) >= 0 ? "+" : "-"}${formatoNumero(Math.abs(Number(neto) || 0))}`;
}

/** Recorta un texto para que quepa en `ancho` píxeles con el tamaño de fuente dado. */
function recortar(valor, ancho, tamano) {
    const s = String(valor ?? "");
    const maximos = Math.max(1, Math.floor(ancho / (tamano * 0.58)));
    return s.length > maximos ? `${s.slice(0, maximos - 1)}…` : s;
}

/** Tamaño de fuente justo para que `contenido` quepa en `ancho` píxeles, entre `min` y `max`. */
function tamanoJusto(contenido, { max = 36, ancho = 420, factor = 0.56, min = 22 } = {}) {
    const largo = String(contenido ?? "").length;
    return Math.max(min, Math.min(max, Math.floor(ancho / (Math.max(1, largo) * factor))));
}

/** El degradado radial del tapete verde, compartido por las mesas. */
function defsFieltro(id = "fieltro", { centro = COLORES.MESA_CENTRO, borde = COLORES.MESA_BORDE } = {}) {
    return `<radialGradient id="${id}" cy=".45" r=".75"><stop offset="0" stop-color="${centro}"/><stop offset="1" stop-color="${borde}"/></radialGradient>`;
}

/**
 * Lienzo SVG: un fondo redondeado y, si se pide, el marco dorado interior. Se le van añadiendo piezas y
 * `svg()` devuelve el documento final.
 */
function crearLienzo({ ancho, alto, defs = "", fondo = "none", radio = 18, borde = null }) {
    const piezas = [];
    const marco = borde
        ? rect({
              x: borde.margen ?? 10,
              y: borde.margen ?? 10,
              ancho: ancho - 2 * (borde.margen ?? 10),
              alto: alto - 2 * (borde.margen ?? 10),
              radio: borde.radio ?? 14,
              stroke: borde.color ?? COLORES.DORADO,
              grosor: borde.grosor ?? 2,
              opacidad: borde.opacidad ?? 0.7,
          })
        : "";
    const lienzo = {
        ancho,
        alto,
        agregar(...nuevas) {
            for (const pieza of nuevas) if (pieza) piezas.push(pieza);
            return lienzo;
        },
        svg() {
            const definiciones = defs ? `<defs>${defs}</defs>` : "";
            return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">${definiciones}${rect({ ancho, alto, radio, fill: fondo })}${marco}${piezas.join("")}</svg>`;
        },
    };
    return lienzo;
}

/** SVG a PNG con resvg en async, para no bloquear el event loop (#881). */
async function renderizarPng(svg) {
    const imagen = await renderAsync(svg, {
        font: { fontFiles: FUENTES, loadSystemFonts: false, defaultFontFamily: FUENTE },
    });
    return Buffer.from(imagen.asPng());
}

module.exports = {
    FUENTE,
    FUENTES,
    COLORES,
    BORDE,
    esc,
    rect,
    texto,
    defsFieltro,
    recortar,
    tamanoJusto,
    formatoNumero,
    formatoNeto,
    crearLienzo,
    renderizarPng,
};
