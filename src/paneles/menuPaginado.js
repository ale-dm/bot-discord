// Menús de selección con más de 25 elementos: Discord no admite más de 25 opciones por menú, así que la lista se reparte en
// páginas con una fila ◀ / ▶ y un contador («1–25 de 40»), en vez de cortarla en silencio.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const MAX_OPCIONES = 25;

/** La página `pagina` (numerada desde `base`, 0 o 1) ajustada a las que existen. */
function paginaValida(pagina, paginas, base = 0) {
    return Math.min(Math.max(base, Number(pagina) || base), base + paginas - 1);
}

/**
 * La página `pagina` de `lista` (ajustada a las que existen), con lo necesario para pintar el contador.
 * Por defecto 25 por página (los menús de Discord) y numerada desde 0; `tamano` y `base` cambian eso.
 */
function paginaDeLista(lista, pagina = 0, { tamano = MAX_OPCIONES, base = 0 } = {}) {
    const total = lista.length;
    const paginas = Math.max(1, Math.ceil(total / tamano));
    const p = paginaValida(pagina, paginas, base);
    const desde = (p - base) * tamano;
    const items = lista.slice(desde, desde + tamano);
    return { items, pagina: p, paginas, total, desde: desde + 1, hasta: desde + items.length };
}

/**
 * La fila ◀ / contador / ▶, o null si todo cabe en una página. Los botones llevan `${prefijo}<página>`, y el contador
 * (desactivado) `${prefijo}info`; quien usa el menú enruta `${prefijo}\d+` a la página pedida.
 */
function filaPaginas(prefijo, { pagina, paginas, total, desde, hasta }, etiqueta = null) {
    if (paginas <= 1) return null;
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`${prefijo}${pagina - 1}`)
            .setLabel("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina <= 0),
        new ButtonBuilder()
            .setCustomId(`${prefijo}info`)
            .setLabel(etiqueta ?? `Mostrando ${desde}–${hasta} de ${total}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
        new ButtonBuilder()
            .setCustomId(`${prefijo}${pagina + 1}`)
            .setLabel("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina >= paginas - 1),
    );
}

/** La fila ◀ Página X/Y ▶ para pantallas paginadas por texto (sin contador de elementos). */
function filaPaginasTexto(prefijo, { pagina, paginas }) {
    return filaPaginas(
        prefijo,
        { pagina, paginas, total: paginas, desde: pagina + 1, hasta: pagina + 1 },
        `Página ${pagina + 1}/${paginas}`,
    );
}

/** El número de página de un customId `${prefijo}<n>`, o null si no es un botón de página de ese prefijo. */
function paginaDeId(prefijo, customId) {
    if (!customId.startsWith(prefijo)) return null;
    const resto = customId.slice(prefijo.length);
    return /^\d+$/.test(resto) ? Number(resto) : null;
}

/** Caracteres que ocupa un elemento según lo que devuelva `costeDe`: un número o un texto (se mide su longitud). */
function costeElemento(valor) {
    if (typeof valor === "number") return Number.isFinite(valor) ? Math.max(0, valor) : 0;
    return Math.max(0, String(valor ?? "").length);
}

/**
 * Reparte `lista` en páginas de como mucho `tamano` elementos y `presupuesto` caracteres. `costeDe(item)` mide lo que
 * ocupa cada elemento en la pantalla (texto y etiqueta de menú), como número o como texto; un elemento nunca se parte y,
 * si solo no cabe, va en su propia página. Devuelve lo mismo que `paginaDeLista`.
 */
function paginaDeListaPorTexto(
    lista,
    pagina = 0,
    { tamano = MAX_OPCIONES, presupuesto = 3000, costeDe = (x) => String(x ?? "").length, base = 0, separador = 1 } = {},
) {
    const total = lista.length;
    const grupos = [];
    let actual = [];
    let coste = 0;
    for (const item of lista) {
        const suyo = costeElemento(costeDe(item));
        if (actual.length && (actual.length >= tamano || coste + separador + suyo > presupuesto)) {
            grupos.push(actual);
            actual = [];
            coste = 0;
        }
        coste += (actual.length ? separador : 0) + suyo;
        actual.push(item);
    }
    if (actual.length || !grupos.length) grupos.push(actual);
    const p = paginaValida(pagina, grupos.length, base);
    const items = grupos[p - base] || [];
    const antes = grupos.slice(0, p - base).reduce((n, grupo) => n + grupo.length, 0);
    return { items, pagina: p, paginas: grupos.length, total, desde: antes + 1, hasta: antes + items.length };
}

/**
 * Parte un texto largo en trozos de como mucho `max` caracteres sin perder contenido: por saltos de línea, luego por
 * espacios y, si una palabra sola no cabe, por caracteres. Devuelve al menos un trozo (aunque esté vacío).
 */
function partirTexto(texto, max) {
    const s = String(texto ?? "");
    if (max <= 0) return [""];
    if (s.length <= max) return [s];
    const trozos = [];
    let resto = s;
    while (resto.length > max) {
        let corte = resto.lastIndexOf("\n", max);
        if (corte < max * 0.5) corte = resto.lastIndexOf(" ", max);
        if (corte < max * 0.5) {
            trozos.push(resto.slice(0, max));
            resto = resto.slice(max);
            continue;
        }
        trozos.push(resto.slice(0, corte));
        resto = resto.slice(corte + 1);
    }
    if (resto) trozos.push(resto);
    return trozos.length ? trozos : [""];
}

/** La página `pagina` (ajustada) de un texto partido con `partirTexto` en trozos de `max` caracteres. */
function paginaDeTexto(texto, max, pagina = 0) {
    const trozos = partirTexto(texto, max);
    const p = paginaValida(pagina, trozos.length);
    return { texto: trozos[p], pagina: p, paginas: trozos.length };
}

module.exports = {
    MAX_OPCIONES,
    paginaValida,
    paginaDeLista,
    paginaDeListaPorTexto,
    partirTexto,
    paginaDeTexto,
    filaPaginas,
    filaPaginasTexto,
    paginaDeId,
};
