// Barajado de listas con azar inyectable (Fisher-Yates): el mismo orden con el mismo `rng` (#1173).

/** Devuelve una copia de `lista` barajada; `rng` devuelve un número en [0, 1). */
function barajar(lista, rng = Math.random) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(rng() * (i + 1)));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

module.exports = { barajar };
