// Escena dibujada de piedra, papel o tijera (muestra docs/planificacion/diseno/casino/ppt.png): las dos manos
// (piedra, papel o tijera) dentro de su círculo, el ganador con el aro verde, y el resultado y el marcador.
const { COLORES, crearLienzo, defsFieltro, renderizarPng, texto } = require("../../systems/casino/dibujo");

const ANCHO = 700;
const ALTO = 420;
const FIELTRO = { centro: "#1d7f7a", borde: "#062e2c" };
const BORDE = { margen: 10, radio: 14, color: COLORES.DORADO, grosor: 2, opacidad: 0.7 };
const CENTROS = [180, 520];
const COLOR_GANA = "#7dffa8";
const COLOR_PIERDE = "#ff8a8a";
const COLOR_EMPATE = "#e3bd68";

const MANOS = {
    piedra: `
        <path d="M-52 18-40-27-5-45 36-34 54 2 41 38-4 49-38 41Z" fill="#9aa4ad" stroke="#5b646c" stroke-width="5"/>
        <path d="M-27-16-4-27 20-20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
    papel: `
        <g transform="rotate(-7)">
            <path d="M-42-56H20L46-30V56H-42Z" fill="#f4ecd8" stroke="#c9c2b0" stroke-width="4"/>
            <path d="M20-56V-30H46Z" fill="#d8d0bd" stroke="#c9c2b0" stroke-width="4"/>
            <path d="M-24-16H24M-24 6H24M-24 28H6" fill="none" stroke="#7a8794" stroke-width="6" stroke-linecap="round"/>
        </g>`,
    tijera: `
        <g transform="scale(.9)">
            <g stroke="#d9dee3" stroke-width="13" stroke-linecap="round">
                <path d="M-30 30 36-52M30 30-36-52"/>
            </g>
            <circle cx="-38" cy="44" r="20" fill="none" stroke="#c8232c" stroke-width="11"/>
            <circle cx="38" cy="44" r="20" fill="none" stroke="#c8232c" stroke-width="11"/>
            <circle r="7" fill="#161a1d"/>
        </g>`,
};

const ETIQUETA = { piedra: "PIEDRA", papel: "PAPEL", tijera: "TIJERA" };

function mano(jugada, { x, y, ganadora, empate }) {
    const dibujo = MANOS[jugada] || MANOS.piedra;
    const aro = ganadora
        ? `stroke="${COLOR_GANA}" stroke-width="8"`
        : empate
          ? `stroke="${COLOR_EMPATE}" stroke-width="5"`
          : `stroke="${COLOR_EMPATE}" stroke-width="2"`;
    return (
        `<circle cx="${x}" cy="${y}" r="90" fill="#000" opacity=".25"/>` +
        `<circle cx="${x}" cy="${y}" r="90" fill="none" ${aro}/>` +
        `<g transform="translate(${x} ${y})" aria-label="${ETIQUETA[jugada] || "piedra"}">${dibujo}</g>`
    );
}

function colorResultado(tipo) {
    return tipo === "victoria" ? COLOR_GANA : tipo === "derrota" ? COLOR_PIERDE : COLOR_EMPATE;
}

function textoResultado(vista) {
    if (vista.modo !== "serie") {
        const etiqueta = vista.resultado === "victoria" ? "¡GANASTE!" : vista.resultado === "derrota" ? "PIERDES" : "EMPATE";
        return (
            texto({ x: ANCHO / 2, y: 44, texto: "PIEDRA, PAPEL O TIJERA", tamano: 24 }) +
            texto({ x: CENTROS[0], y: 330, texto: "TÚ", tamano: 24 }) +
            texto({ x: CENTROS[1], y: 330, texto: "EL DUENDE", tamano: 24 }) +
            texto({ x: ANCHO / 2, y: 378, texto: etiqueta, tamano: 38, color: colorResultado(vista.resultado) })
        );
    }
    const final = Boolean(vista.final);
    const subtitulo = final ? "AL MEJOR DE 3 · FINAL" : `AL MEJOR DE 3 · MANO ${vista.mano || 1}`;
    const etiqueta = final
        ? vista.resultado === "victoria"
            ? "¡GANASTE LA SERIE!"
            : vista.resultado === "derrota"
              ? "PIERDES LA SERIE"
              : "SERIE EMPATADA"
        : vista.tipoMano === "victoria"
          ? "GANAS LA MANO"
          : vista.tipoMano === "derrota"
            ? "PIERDES LA MANO"
            : "EMPATE";
    return (
        texto({ x: ANCHO / 2, y: 44, texto: subtitulo, tamano: 24 }) +
        texto({ x: 180, y: 312, texto: "TÚ", tamano: 24 }) +
        texto({ x: 520, y: 312, texto: "EL DUENDE", tamano: 24 }) +
        texto({ x: ANCHO / 2, y: 348, texto: etiqueta, tamano: 28, color: colorResultado(final ? vista.resultado : vista.tipoMano) }) +
        texto({
            x: ANCHO / 2,
            y: 390,
            texto: `${vista.ganadas ?? 0} — ${vista.perdidas ?? 0}`,
            tamano: 34,
            color: COLORES.DORADO,
        })
    );
}

/** Dibuja la escena de una mano o de la serie. */
function dibujarEscena(vista = {}) {
    const serie = vista.modo === "serie";
    const cy = serie ? 188 : 196;
    const tipoMano = vista.tipoMano || vista.resultado || "empate";
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsFieltro("fieltro", FIELTRO),
        fondo: "url(#fieltro)",
        radio: 18,
        borde: BORDE,
    });
    lienzo.agregar(
        mano(vista.jugadaUsuario, { x: CENTROS[0], y: cy, ganadora: tipoMano === "victoria", empate: tipoMano === "empate" }),
        mano(vista.jugadaDuende, { x: CENTROS[1], y: cy, ganadora: tipoMano === "derrota", empate: tipoMano === "empate" }),
        texto({ x: ANCHO / 2, y: cy + 12, texto: "VS", tamano: 38, color: COLORES.DORADO }),
        textoResultado(vista),
    );
    return lienzo.svg();
}

async function renderizarEscena(vista) {
    return renderizarPng(dibujarEscena(vista));
}

module.exports = { ANCHO, ALTO, MANOS, dibujarEscena, renderizarEscena };
