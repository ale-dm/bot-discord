// Piezas comunes de las listas de 🏆 Rankings con podio (#1074/#1259): datos del podio a partir de la misma lista
// (así la imagen y el texto enseñan a las mismas personas, también con la economía oculta) y el número de puesto.
const posicion = (i) => `${i + 1}.`;

/** Bloques del podio con los tres primeros de la lista (vacío si no hay nadie). */
function bloquesPodio(titulo, items) {
    if (!items.length) return null;
    return [
        {
            titulo,
            filas: items.slice(0, 3).map((item) => ({
                userId: item.userId,
                valor: item.valor,
                ...(item.cambio ? { cambio: item.cambio } : {}),
            })),
        },
    ];
}

/**
 * Resultado de una lista con podio (#1259): `bloquesLista` trae las filas ya formateadas (con su detalle y su
 * flecha) y el podio los tres primeros para la imagen. `vacio` y `extra` («Tu puesto») se conservan aparte.
 */
function resultadoLista({ color, titulo, extraTitulo = null, tituloPodio, items, vacio, extra = "" }) {
    const bloques = bloquesPodio(tituloPodio, items);
    return {
        vista: "podio",
        color,
        titulo,
        ...(extraTitulo ? { extraTitulo } : {}),
        bloquesLista: [{ titulo: null, items, vacio, extra }],
        podio: bloques ? { bloques } : null,
    };
}

module.exports = { posicion, bloquesPodio, resultadoLista };
