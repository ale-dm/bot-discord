// 🗂️ Selector de categoría común al panel público y al menú privado de Opciones del panel de sonidos.
const { StringSelectMenuBuilder } = require("discord.js");
const ajustes = require("../systems/sonidos/ajustes");
const { TODAS } = require("./constantes");
const { fila, quitarMenciones, recortar } = require("./v2");

function opcionCategoria(valor, etiqueta, actual) {
    return { label: recortar(quitarMenciones(String(etiqueta ?? "")), 100), value: valor, default: valor === actual };
}

/** El selector de categoría con `categorias` (vacío = sin selector); solo cambia su `customId`. */
function selectorCategoria(categorias, categoria, customId) {
    if (!categorias.length) return null;
    const actual = categoria === "" ? TODAS : categoria;
    const opciones = [
        opcionCategoria(TODAS, "Todas", actual),
        ...categorias.slice(0, 23).map((c) => opcionCategoria(c, c, actual)),
        opcionCategoria(ajustes.SIN_CATEGORIA, ajustes.SIN_CATEGORIA, actual),
    ];
    const selector = new StringSelectMenuBuilder()
        .setCustomId(customId)
        .setPlaceholder("Categoría")
        .addOptions(...opciones);
    return fila(selector);
}

module.exports = { opcionCategoria, selectorCategoria };
