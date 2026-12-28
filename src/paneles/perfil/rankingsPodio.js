// Piezas comunes de las listas de 🏆 Rankings con podio (#1074): textos con su medalla y datos del podio a partir
// de la misma lista (así la imagen y el texto enseñan a las mismas personas, también con la economía oculta).
const { MEDALLAS } = require("./basicos");

const prefijoPosicion = (i) => (i < 3 ? MEDALLAS[i] : `**${i + 1}.**`);

/** Líneas de la lista con medalla (1.º-3.º) o número; `desde` salta las primeras posiciones. */
function lineasLista(items, { desde = 0, formatoPos = prefijoPosicion } = {}) {
    return items
        .map((item, i) => (i >= desde ? `${formatoPos(i)} ${item.texto}` : null))
        .filter(Boolean)
        .join("\n");
}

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
 * Resultado de una lista con podio: `cuerpo` es el texto completo (respaldo) y `cuerpoPodio` el que acompaña al
 * podio (sin repetir los tres primeros). `encabezado` y `cola` se conservan en los dos.
 */
function resultadoLista({
    color,
    titulo,
    pie = null,
    extraTitulo = null,
    tituloPodio,
    items,
    vacio,
    encabezado = "",
    cola = "",
    extra = "",
    bloqueVacioPodio = "",
    formatoPos = prefijoPosicion,
}) {
    const armar = (lista) => [encabezado, lista, extra, cola].filter(Boolean).join("\n\n");
    const listaCompleta = items.length ? lineasLista(items, { formatoPos }) : vacio;
    const resto = lineasLista(items, { desde: 3, formatoPos });
    const listaResto = items.length ? resto || bloqueVacioPodio : vacio;
    const bloques = bloquesPodio(tituloPodio, items);
    return {
        color,
        titulo,
        pie,
        ...(extraTitulo ? { extraTitulo } : {}),
        cuerpo: armar(listaCompleta),
        cuerpoPodio: armar(listaResto),
        podio: bloques ? { bloques } : null,
    };
}

module.exports = { prefijoPosicion, lineasLista, bloquesPodio, resultadoLista };
