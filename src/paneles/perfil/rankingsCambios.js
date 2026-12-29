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

/**
 * Cambio de «Tu puesto»: compara la posición real en la lista completa actual (con el mismo desempate que la foto),
 * no el puesto compartido que se enseña, para que los empates no inventen flechas.
 */
function cambioPuesto(contexto, clave, userId, posicionVisible) {
    if (!contexto) return null;
    if (typeof contexto.cambioPuesto === "function") return contexto.cambioPuesto(clave, userId);
    return cambioEn(contexto, clave, userId, posicionVisible);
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

module.exports = {
    cambioEn,
    cambioPuesto,
    conCambio,
    filaPodio,
};
