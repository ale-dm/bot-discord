// 🗂️ Secciones que se abren en las pantallas de /perfil (#1257, #1148): filas con título, resumen y botón,
// bloques de datos y la cabecera de sección con ◀ Secciones. `pantallaV2.pantalla` las monta en orden con sus
// separadores y comprueba el tope de 40 componentes. Reutilizable por el resto de pantallas del rediseño.
const { ButtonBuilder, ButtonStyle, SectionBuilder } = require("discord.js");
const { texto } = require("../v2Comun");

const ABRIR = "Abrir ▸";
const VOLVER = "◀ Secciones";
const RESUMEN_ABIERTA = "Sección abierta";

function lineasResumen(resumen) {
    const lista = Array.isArray(resumen) ? resumen : String(resumen ?? "").split("\n");
    return lista
        .filter((linea) => linea !== null && linea !== undefined && String(linea).length)
        .map((linea) => `-# ${linea}`)
        .join("\n");
}

/** Texto de una fila o bloque: título `###` y resumen `-#` (una o varias líneas). */
function textoSeccion(titulo, resumen = "") {
    const cuerpo = lineasResumen(resumen);
    return texto(cuerpo ? `### ${titulo}\n${cuerpo}` : `### ${titulo}`);
}

/** Una fila con botón a la derecha; sin botón queda un bloque de texto. */
function fila({ titulo, resumen = "", boton = null }) {
    const contenido = textoSeccion(titulo, resumen);
    if (!boton) return contenido;
    const seccion = new SectionBuilder().addTextDisplayComponents(contenido);
    seccion.setButtonAccessory(boton);
    return seccion;
}

/** Una fila con un texto libre (sin título `###`) y un botón opcional a la derecha. */
function filaTexto(contenido, boton = null) {
    const display = texto(contenido);
    if (!boton) return display;
    return new SectionBuilder().addTextDisplayComponents(display).setButtonAccessory(boton);
}

const bloque = (titulo, resumen = "") => textoSeccion(titulo, resumen);

const botonAbrir = (customId) => new ButtonBuilder().setCustomId(customId).setLabel(ABRIR).setStyle(ButtonStyle.Secondary);
const botonSecciones = (customId) => new ButtonBuilder().setCustomId(customId).setLabel(VOLVER).setStyle(ButtonStyle.Secondary);

/** Botón «◀ Economía» para volver a la portada o a una sección concreta de 💰 Economía. */
function botonVolverEconomia(viewerId, targetId = viewerId, seccion = null) {
    const customId = seccion ? `perfil_ecosec_${viewerId}_${targetId}_${seccion}` : `perfil_eco_${viewerId}_${targetId}`;
    return new ButtonBuilder().setCustomId(customId).setLabel("◀ Economía").setStyle(ButtonStyle.Secondary);
}

/** Añade al customId el origen `_sec_<sección>` para que la subpantalla vuelva a su sección. */
const conOrigen = (id, origen) => (origen ? `${id}_sec_${origen}` : id);

/** La sección de origen que viaja al final de un customId (`_sec_avisos`), o null si no hay o no es válida. */
function origenDeId(id, validas = null) {
    const m = /_sec_([a-z]+)$/.exec(String(id || ""));
    if (!m) return null;
    return validas && !validas.includes(m[1]) ? null : m[1];
}

/** Cabecera de una sección abierta: nombre, «Sección abierta» y el botón para volver al índice. */
function cabeceraSeccion({ titulo, customId, boton = null }) {
    return fila({ titulo, resumen: RESUMEN_ABIERTA, boton: boton || botonSecciones(customId) });
}

/** Cabecera del índice y una fila por sección, cada una con su botón Abrir ▸. */
function indiceSecciones({ titulo = "🗂️ Secciones", intro, entradas = [], customIdDe }) {
    const cabecera = bloque(titulo, intro);
    const filas = entradas.map((entrada) =>
        fila({
            titulo: entrada.titulo,
            resumen: entrada.resumen,
            boton: botonAbrir(customIdDe(entrada)),
        }),
    );
    return [cabecera, ...filas];
}

module.exports = {
    fila,
    filaTexto,
    bloque,
    conOrigen,
    botonVolverEconomia,
    origenDeId,
    cabeceraSeccion,
    indiceSecciones,
};
