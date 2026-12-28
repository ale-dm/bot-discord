// Frases fijas del Duende (sin IA) para los finales de partida del casino (#1010): solo salen cuando el premio o la
// pérdida es grande, entendido como un jackpot o una diferencia neta de 1.000 monedas o más. Se añaden siempre al
// resultado final, nunca antes de conocerlo.
const UMBRAL_GRANDE = 1000;

const FRASES = {
    premio: [
        "¡Vaya! Hasta el Duende se queda mirando. Menuda ganancia.",
        "Esto no se ve todos los días. El Duende aplaude, aunque le duela.",
        "Los dados te sonríen hoy. No lo estropees todo de golpe.",
        "Con eso ya te puedes pagar una cena... o invitar al Duende.",
    ],
    perdida: [
        "Ay. El Duende ha recogido bastante esta vez. Respira y piensa.",
        "Eso ha dolido. Hasta la mesa se ha quedado en silencio.",
        "La casa gana hoy. Mañana ya veremos.",
        "Cuidado, que el casino cobra rápido. Ponte un límite.",
    ],
};

/** ¿Cuenta como premio o pérdida grande? Un jackpot siempre; si no, 1.000 monedas o más de diferencia neta. */
function esGrande(monto, { jackpot = false } = {}) {
    if (jackpot) return true;
    return Math.abs(Number(monto) || 0) >= UMBRAL_GRANDE;
}

/** Una frase fija de premio o pérdida, o null si el resultado no es grande. */
function fraseDuende({ juego = "", neto = 0, jackpot = false } = {}) {
    if (!esGrande(neto, { jackpot })) return null;
    const lista = Number(neto) < 0 && !jackpot ? FRASES.perdida : FRASES.premio;
    const firma = [...String(juego)].reduce((suma, letra) => suma + letra.charCodeAt(0), 0);
    const indice = (firma + Math.abs(Math.round(Number(neto) || 0))) % lista.length;
    return lista[indice];
}

/** La línea para pegar al final de un resultado, o cadena vacía si no toca. */
function lineaFrase(opciones) {
    const frase = fraseDuende(opciones);
    return frase ? `\n\n🧙 **El Duende:** *"${frase}"*` : "";
}

module.exports = { UMBRAL_GRANDE, FRASES, esGrande, fraseDuende, lineaFrase };
