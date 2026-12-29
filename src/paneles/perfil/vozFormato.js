// Formato común de las horas en voz y del aviso de mes parcial (#686/#1096): horas con un decimal y coma decimal,
// y « (desde el DD/MM)» solo si el servidor empezó a contar el mes a mitad y una vez el día 1 ha pasado.

/** Número con un decimal y coma decimal, como las horas en voz o la media de valoraciones («12,3»). */
function unDecimal(n) {
    const valor = Number(n);
    return (Number.isFinite(valor) ? valor : 0).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Horas en voz con un decimal y coma decimal («12,3»). */
function horasVoz(segundos) {
    const valor = Number(segundos);
    return unDecimal((Number.isFinite(valor) ? Math.max(0, valor) : 0) / 3600);
}

/** « (desde el DD/MM)» si el mes empezó a contarse a mitad; vacío si empezó el día 1, antes o no hay voz registrada. */
function avisoMesParcial(dia, desde) {
    const parcial = Boolean(desde && dia) && desde.startsWith(dia.slice(0, 7)) && !desde.endsWith("-01");
    return parcial ? ` (desde el ${desde.slice(8, 10)}/${desde.slice(5, 7)})` : "";
}

module.exports = { unDecimal, horasVoz, avisoMesParcial };
