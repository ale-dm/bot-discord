// Flechas de subida y bajada de los rankings de /perfil (#694): texto para la lista y el respaldo (▲2, ▼1, =, 🆕)
// y datos para el podio dibujado, que pinta formas y texto porque resvg no dibuja esos emojis.

/** Texto de un cambio: «▲2», «▼1», «=» o «🆕»; vacío si no hay cambio que enseñar. */
function flecha(cambio) {
    if (!cambio) return "";
    if (cambio.tipo === "nuevo") return "🆕";
    if (cambio.tipo === "igual") return "=";
    if (cambio.tipo === "sube") return `▲${cambio.n}`;
    if (cambio.tipo === "baja") return `▼${cambio.n}`;
    return "";
}

/** El cambio de alguien en `clave` según el contexto de la foto semanal, o null si no hay foto aplicable. */
function cambioEn(contexto, clave, userId, posicion) {
    return contexto ? contexto.cambio(clave, userId, posicion) : null;
}

/** Añade la flecha al final de la primera línea de la entrada (o de la única), si tiene cambio. */
function conCambio(texto, cambio) {
    const marca = flecha(cambio);
    if (!marca) return texto;
    const corte = texto.indexOf("\n");
    return corte < 0 ? `${texto} ${marca}` : `${texto.slice(0, corte)} ${marca}${texto.slice(corte)}`;
}

/** Fila del podio con su cambio (solo se añade si existe, para no cambiar los datos cuando no hay foto). */
function filaPodio(item) {
    const fila = { userId: item.userId, valor: item.valor };
    if (item.cambio) fila.cambio = item.cambio;
    return fila;
}

module.exports = { flecha, cambioEn, conCambio, filaPodio };
