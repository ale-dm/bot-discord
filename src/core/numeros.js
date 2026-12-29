// Enteros en rango: el mismo criterio para ajustes (con valor por defecto) y validaciones (#1171).

/** ¿Es un número entero dentro de [min, max] (los dos incluidos)? */
const enteroEnRango = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

/** Convierte `valor` a número y lo devuelve si es un entero en [min, max]; si no, `defecto`. */
function enteroEnRangoODefecto(valor, defecto, min, max) {
    const n = Number(valor);
    return enteroEnRango(n, min, max) ? n : defecto;
}

module.exports = { enteroEnRango, enteroEnRangoODefecto };
