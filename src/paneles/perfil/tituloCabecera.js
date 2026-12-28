// Título de las pantallas con cabecera dibujada (#684): separa lo que sí pinta la cabecera (primera línea corta,
// sin formato) de lo que no puede perderse (segunda línea, menciones, servidor, texto truncado o que la fuente vacía).
const { ajustarTexto, limpiarTexto } = require("../perfilDibujo/texto");

const OPCIONES = { maxAncho: 540, max: 36, min: 22, porDefecto: "Perfil" };
const EMOJIS = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3|\ufe0e|\ufe0f|\u200d/gu;
const MENCION_FUENTE = "(?:de\\s+)?(?:<@!?\\d+>|<@&\\d+>|<#\\d+>)";

function sinFormato(valor) {
    return String(valor ?? "")
        .replace(/^#+\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/`/g, "")
        .trim();
}

const sinEmojis = (valor) => valor.replace(EMOJIS, " ").replace(/\s+/g, " ").trim();

/** El título tal y como lo ajusta `dibujarCabecera` (también se usa allí para que no diverjan). */
function tituloAjustado(valor) {
    return ajustarTexto(valor, OPCIONES);
}

function analizarPrimeraLinea(primera, extras) {
    const fragmentos = primera.match(new RegExp(MENCION_FUENTE, "g")) || [];
    if (!fragmentos.length) return primera;
    extras.push(...fragmentos.map((f) => f.trim()));
    return primera
        .replace(new RegExp(MENCION_FUENTE, "g"), "")
        .replace(/\s+/g, " ")
        .replace(/\s*·\s*$/, "")
        .trim();
}

function necesitaExtra(primera, lineaCabecera) {
    const limpio = limpiarTexto(lineaCabecera);
    if (!lineaCabecera) return false;
    if (!limpio) return true;
    if (limpio !== sinEmojis(lineaCabecera)) return true;
    return tituloAjustado(lineaCabecera).texto !== limpio;
}

/**
 * Separa `titulo` en la línea que va a la cabecera y un texto extra con lo que la cabecera no enseña. La
 * presentación (##, **) se quita en ambos; las menciones pasan al extra para que Discord las pinte como nombres.
 */
function analizarTitulo(titulo) {
    const lineas = String(titulo ?? "")
        .replace(/\r/g, "")
        .split("\n");
    const primera = sinFormato(lineas[0] || "");
    const extras = [];
    const cabecera = analizarPrimeraLinea(primera, extras);
    if (necesitaExtra(primera, cabecera)) extras.unshift(primera);
    const resto = lineas
        .slice(1)
        .map((linea) => linea.trim())
        .filter(Boolean);
    return {
        titulo: cabecera,
        extra: [...extras, ...resto].filter(Boolean).join("\n"),
    };
}

module.exports = { OPCIONES, tituloAjustado, analizarTitulo };
