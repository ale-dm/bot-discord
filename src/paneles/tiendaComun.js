// Piezas comunes de las pantallas de /tienda: la conversión a Components V2, la cabecera de sección con
// «◀ Secciones», los textos de precio y los botones de filtro que comparten el catálogo y el inventario.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, StringSelectMenuBuilder } = require("discord.js");
const tienda = require("../systems/tienda");
const { aV2 } = require("./v2");
const { cabeceraSeccion } = require("./perfil/secciones");
const { separador, contarEtiquetas, datoDe } = require("./v2Comun");

// Valor del menú que quita el filtro (Discord no admite un valor vacío).
const SIN_FILTRO = "__todas__";
const ID_PORTADA = "tienda_portada";
const TITULO_SECCION = {
    catalogo: "🛒 Catálogo",
    inventario: "🎒 Inventario",
    mercado: "🏷️ Mercado",
    compras: "🧾 Mis compras",
    deseos: "⭐ Mis deseos",
};
// Los ids de siempre: los botones de las pestañas ya publicados siguen llevando a su sección.
const IDS_SECCION = {
    catalogo: "tienda_volver_1",
    inventario: "tienda_inv_1_tab",
    mercado: "mercado_ver_1",
    compras: "historial_ver_1",
    deseos: "mercado_deseos",
};

// Todas las pantallas de la tienda salen en Components V2, sin menciones y con los mismos textos y botones.
const sinMenciones = (payload) => aV2({ allowedMentions: { parse: [] }, ...payload });

function contarTextos(componente) {
    if (Array.isArray(componente)) return componente.reduce((total, hijo) => total + contarTextos(hijo), 0);
    const dato = datoDe(componente);
    if (!dato || typeof dato !== "object") return 0;
    let total = dato.type === ComponentType.TextDisplay ? String(dato.content ?? "").length : 0;
    for (const hijo of Array.isArray(dato.components) ? dato.components : []) total += contarTextos(hijo);
    if (dato.accessory) total += contarTextos(dato.accessory);
    return total;
}

/** Recorta el texto de la caja (la cabecera no se toca) si entre textos y etiquetas pasa de 4.000 caracteres. */
function recortarCaja(caja, max = 4000) {
    const exceso = contarTextos(caja.components || []) + contarEtiquetas(caja.components || []) - max;
    if (exceso <= 0) return;
    let restante = exceso;
    for (const componente of caja.components || []) {
        const dato = datoDe(componente);
        if (dato?.type !== ComponentType.TextDisplay || restante <= 0) continue;
        const actual = String(dato.content ?? "");
        const quitar = Math.min(actual.length, restante);
        const nuevo = quitar >= actual.length ? "" : `${actual.slice(0, actual.length - quitar - 1)}…`;
        if (typeof componente.setContent === "function") componente.setContent(nuevo);
        restante -= quitar;
    }
}

/** Convierte una pantalla al formato V2 y le pone delante la cabecera de su sección con «◀ Secciones». */
function conCabeceraSeccion(payload, titulo) {
    const base = sinMenciones(payload);
    const caja = base.components && base.components[0];
    if (caja && typeof caja.spliceComponents === "function") {
        caja.spliceComponents(0, 0, cabeceraSeccion({ titulo, customId: ID_PORTADA }), separador());
        recortarCaja(caja);
    }
    return base;
}

function colorPorRareza(rareza) {
    switch ((rareza || "").toLowerCase()) {
        case "legendario":
            return 0xf1c40f;
        case "épico":
            return 0x9b59b6;
        case "raro":
            return 0x3498db;
        case "común":
            return 0x95a5a6;
        default:
            return 0x2980b9;
    }
}

function emojiPorTipo(tipo) {
    switch ((tipo || "").toLowerCase()) {
        case "rol":
            return "🎭";
        case "consumible":
            return "🎟️";
        case "arma":
            return "⚔️";
        case "armadura":
            return "🛡️";
        case "moneda":
            return "🪙";
        default:
            return "📦";
    }
}

/** El precio de un objeto: con oferta, el de lista tachado y el rebajado; si ha subido por la demanda, el base. */
function textoPrecio(item) {
    if (item.descuentoVentaja) {
        return `~~${item.precioAntesVentaja}~~ ${item.precio} 🪙 (🎁 -${item.descuentoVentaja} %)`;
    }
    if (item.enOferta) return `~~${item.precioLista}~~ ${item.precio} 🪙 (🏷️ -${item.descuento} %)`;
    if (item.precioLista > item.precioBase) return `${item.precio} 🪙 (base ${item.precioBase})`;
    return `${item.precio} 🪙`;
}

/** El campo del embed de un objeto del catálogo: nombre con precio y stock y, debajo, tipo, rareza y avisos. */
function campoObjetoCatalogo(item, isAdmin) {
    let name = `${emojiPorTipo(item.tipo)} ${isAdmin ? `[#${item.tiendaId}] ` : ""}${item.nombre} — ${textoPrecio(item)}`;
    if (item.unico) name = "🟢 " + name;
    if (item.stock !== null) name += ` (Stock: ${item.stock})`;
    let value = item.descripcion ? item.descripcion.slice(0, 300) : "Sin descripción";
    if (item.tipo) value += `\nTipo: ${item.tipo}`;
    if (item.rareza) value += `  •  Rareza: ${item.rareza}`;
    if (item.stock !== null && item.stock > 0 && item.stock <= 3) value += "  \n⚠️ ¡Últimas unidades!";
    if (item.stock !== null && item.stock === 0) value += "  \n❌ Agotado";
    if (item.rolId || (item.tipo || "").toLowerCase() === "rol") value += "\n🎭 Asigna rol automáticamente al comprar";
    if (item.enOferta && item.oferta_fin) value += `\n⏳ Oferta hasta <t:${Math.floor(item.oferta_fin / 1000)}:f>`;
    return { name: name.slice(0, 256), value: value.slice(0, 1024), inline: false };
}

/** La fila de compra de una página: un botón por objeto (apagado si está agotado). */
function filaCompras(pageItems) {
    const compraRow = new ActionRowBuilder();
    pageItems.forEach((item) => {
        const agotado = item.stock !== null && item.stock === 0;
        compraRow.addComponents(
            new ButtonBuilder()
                .setCustomId(`tienda_confirmar_${item.tiendaId}`)
                .setLabel((agotado ? `${item.nombre} (agotado)` : `🛒 ${item.nombre}`).slice(0, 80))
                .setStyle(agotado ? ButtonStyle.Danger : ButtonStyle.Primary)
                .setDisabled(agotado),
        );
    });
    return compraRow;
}

/** Menús de categoría y de rareza de la pestaña `tab`; cada uno en su fila. */
function filasFiltros(tab, filtros = {}) {
    const valores = tienda.valoresFiltro();
    const categorias = valores.categorias.slice(0, 24);
    const rarezas = valores.rarezas.slice(0, 24);
    // Las opciones de los desplegables cuentan para los 4.000 caracteres de V2: con muchas categorías y rarezas
    // largas se recorta la etiqueta (con lo de siempre, hasta 100, no cambia nada).
    const corte = Math.max(20, Math.min(100, Math.floor(2500 / (categorias.length + rarezas.length + 2))));
    const menu = (tipo, etiqueta, lista, actual) =>
        new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId(`tienda_filtro_${tipo}_${tab}`)
                .setPlaceholder(actual ? `${etiqueta}: ${actual}`.slice(0, 150) : `${etiqueta}: todas`)
                .addOptions([
                    { label: `${etiqueta}: todas`, value: SIN_FILTRO, default: !actual },
                    ...lista.map((v) => ({
                        label: v.slice(0, corte),
                        value: v.slice(0, 100),
                        default: v === actual,
                    })),
                ]),
        );
    return [menu("categoria", "Categoría", categorias, filtros.categoria), menu("rareza", "Rareza", rarezas, filtros.rareza)];
}

/** Botones de búsqueda por nombre o tipo para la pestaña `tab` (y quitarla, si hay una activa). */
function botonesBuscar(tab, filtros = {}) {
    const botones = [
        new ButtonBuilder()
            .setCustomId(`tienda_buscar_${tab}`)
            .setLabel(filtros.busqueda ? `🔍 ${filtros.busqueda}`.slice(0, 80) : "🔍 Buscar")
            .setStyle(ButtonStyle.Secondary),
    ];
    if (filtros.busqueda) {
        botones.push(
            new ButtonBuilder().setCustomId(`tienda_nobuscar_${tab}`).setLabel("✖ Quitar búsqueda").setStyle(ButtonStyle.Secondary),
        );
    }
    return botones;
}

/** El campo del embed de un objeto del inventario: cuántos tienes y su tipo, categoría y rareza. */
function campoObjetoInventario(obj) {
    let value = obj.descripcion ? obj.descripcion.slice(0, 512) : "";
    if (obj.categoria) value += `\nCategoría: ${obj.categoria}`;
    if (obj.rareza) value += `\nRareza: ${obj.rareza}`;
    return {
        name: `${obj.cantidad}x ${emojiPorTipo(obj.tipo)} ${obj.nombre}${obj.tipo ? ` (${obj.tipo})` : ""}`.slice(0, 256),
        value: (value || "—").slice(0, 1024),
    };
}

module.exports = {
    SIN_FILTRO,
    ID_PORTADA,
    TITULO_SECCION,
    IDS_SECCION,
    sinMenciones,
    conCabeceraSeccion,
    colorPorRareza,
    emojiPorTipo,
    textoPrecio,
    campoObjetoCatalogo,
    filaCompras,
    filasFiltros,
    botonesBuscar,
    campoObjetoInventario,
};
