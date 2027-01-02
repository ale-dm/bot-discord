// Panel de /tienda, por secciones: 🛒 Catálogo (páginas, filtros, confirmación y resultado de una compra), 🎒 Inventario
// (tus objetos, con Usar), 🧾 Mis compras y los extras (mercado y deseos en tiendaExtras). Solo construyen las
// pantallas; los datos y el cobro están en systems/tienda y systems/objetos. Los filtros los guarda el comando por persona.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const objetos = require("../systems/objetos");
const deseos = require("../systems/tiendaDeseos");
const { botonSacar } = require("./economia");
const dinero = require("../systems/dinero");
const { paginaDeLista } = require("./menuPaginado");
const {
    SIN_FILTRO,
    TITULO_SECCION,
    sinMenciones,
    conCabeceraSeccion,
    colorPorRareza,
    textoPrecio,
    campoObjetoCatalogo,
    filaCompras,
    filasFiltros,
    botonesBuscar,
    campoObjetoInventario,
} = require("./tiendaComun");

const ITEMS_POR_PAGINA = 4; // una fila con un botón de compra por objeto
const HISTORIAL_POR_PAGINA = 5;
const INVENTARIO_POR_PAGINA = 5; // una fila con un botón de Usar por objeto

/** Una página del catálogo (ya filtrado): embed con los objetos, un botón de compra por cada uno y los filtros. */
function buildTiendaPage(items, pagina, isAdmin, filtros = {}) {
    const pag = paginaDeLista(items, pagina, { tamano: ITEMS_POR_PAGINA, base: 1 });
    pagina = pag.pagina;
    const totalPaginas = pag.paginas;
    const pageItems = pag.items;
    const hayFiltros = Boolean(filtros.categoria || filtros.rareza || filtros.busqueda);

    const embed = new EmbedBuilder()
        .setDescription(
            !items.length
                ? hayFiltros
                    ? "No hay objetos con estos filtros. Cambia el filtro o quítalo."
                    : "La tienda está vacía de momento."
                : "Compra objetos con tu 💵 efectivo y 🥷 dinero negro. Pulsa un botón para comprar.",
        )
        .setColor(colorPorRareza(pageItems[0]?.rareza))
        .setFooter({ text: `Página ${pagina} de ${totalPaginas} — ${items.length} objetos en total` });

    if (pageItems[0]?.imagen) embed.setThumbnail(pageItems[0].imagen);

    pageItems.forEach((item) => {
        embed.addFields(campoObjetoCatalogo(item, isAdmin));
    });

    const filas = [];
    if (pageItems.length) filas.push(filaCompras(pageItems));

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`tienda_page_${pagina - 1}`)
            .setLabel("◀ Anterior")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina <= 1),
        new ButtonBuilder()
            .setCustomId(`tienda_page_${pagina + 1}`)
            .setLabel("Siguiente ▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina >= totalPaginas),
        ...botonesBuscar("catalogo", filtros),
        new ButtonBuilder().setCustomId("mercado_deseos").setLabel("⭐ Mis deseos").setStyle(ButtonStyle.Secondary),
    );
    filas.push(navRow, ...filasFiltros("catalogo", filtros));

    return conCabeceraSeccion({ content: "", embeds: [embed], components: filas }, TITULO_SECCION.catalogo);
}

function buildConfirmacion(item, saldo, tiendaCfg, userId = null) {
    const embed = new EmbedBuilder()
        .setTitle("¿Confirmar compra?")
        .setDescription(
            (
                `**${item.nombre}**\n${item.descripcion}\n\n` +
                `💰 Precio: **${textoPrecio(item)}**\n` +
                `${item.stock !== null ? `Stock disponible: ${item.stock}\n` : ""}` +
                `Tu efectivo: **${saldo} monedas**${saldo < item.precio ? " (no te llega: saca del banco)" : ""}\n\n` +
                `Política: cooldown **${Number(tiendaCfg.buy_cooldown_sec || 0)}s** · límite diario **${Number(tiendaCfg.daily_limit || 0) || "∞"}**`
            ).slice(0, 4096),
        )
        .setColor(0xf39c12);
    if (item.imagen) embed.setThumbnail(item.imagen);

    const sigue = userId ? deseos.sigue(userId, item.tiendaId) : false;
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`tienda_comprar_${item.tiendaId}`).setLabel("✅ Confirmar compra").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("tienda_cancelar").setLabel("Cancelar").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`mercado_deseo_${item.tiendaId}`)
            .setLabel(sigue ? "⭐ Siguiendo (quitar)" : "⭐ Seguir")
            .setStyle(ButtonStyle.Secondary),
    );
    // Si no te llega el efectivo pero tienes en el banco, sacarlo sin salir de aquí.
    if (saldo < item.precio && userId && dinero.banco(userId) > 0) row.addComponents(botonSacar(`tienda_confirmar_${item.tiendaId}`));
    return sinMenciones({ embeds: [embed], components: [row] });
}

function buildCompraRealizada(item, rolMsg, saldo) {
    // Después de comprar: volver, verlo en el inventario o usarlo ya (si hace algo al usarse).
    const embed = new EmbedBuilder()
        .setTitle("✅ ¡Compra realizada!")
        .setDescription(
            `Has comprado **${item.nombre}** por **${item.precio} monedas**.${rolMsg}\n\n💵 Efectivo: **${saldo ?? 0} monedas**`.slice(
                0,
                4096,
            ),
        )
        .setColor(0x2ecc40);
    if (item.imagen) embed.setThumbnail(item.imagen);
    const volverRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("tienda_volver_1").setLabel("⬅️ Volver a la tienda").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("tienda_inv_1").setLabel("🎒 Ver en inventario").setStyle(ButtonStyle.Secondary),
    );
    // Los roles se dan al comprar: "Usar ya" solo para los consumibles.
    if (String(item.tipo || "").toLowerCase() === "consumible") {
        volverRow.addComponents(
            new ButtonBuilder().setCustomId(`tienda_usar_${item.id}_1`).setLabel("🔮 Usar ya").setStyle(ButtonStyle.Success),
        );
    }
    return sinMenciones({ content: "", embeds: [embed], components: [volverRow] });
}

/** Sección 🧾 Mis compras: una página del historial de compras (con lo gastado en esa página). */
function buildHistorialCompras(historial, pagina) {
    if (!historial.length) {
        const vacio = new EmbedBuilder().setDescription("No tienes compras en la tienda todavía.").setColor(0x95a5a6);
        return conCabeceraSeccion({ content: "", embeds: [vacio], components: [] }, TITULO_SECCION.compras);
    }
    const pag = paginaDeLista(historial, pagina, { tamano: HISTORIAL_POR_PAGINA, base: 1 });
    pagina = pag.pagina;
    const totalPaginas = pag.paginas;
    const filas = pag.items;
    const totalGastado = filas.reduce((acc, h) => acc - h.cantidad, 0);

    const embed = new EmbedBuilder()
        .setColor(0x95a5a6)
        .setFooter({ text: `Página ${pagina} de ${totalPaginas} | Total mostrado: ${totalGastado} monedas` });
    for (const h of filas) {
        embed.addFields({
            name: `${h.descripcion}`.slice(0, 256),
            value: `Fecha: ${new Date(h.fecha).toLocaleString("es-ES")}\nGastado: ${-h.cantidad} monedas`.slice(0, 1024),
            inline: false,
        });
    }

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`historial_prev_${pagina}`)
            .setLabel("⬅️ Anterior")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina === 1),
        new ButtonBuilder()
            .setCustomId(`historial_next_${pagina}`)
            .setLabel("Siguiente ➡️")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(pagina === totalPaginas),
    );
    return conCabeceraSeccion({ content: "", embeds: [embed], components: [row] }, TITULO_SECCION.compras);
}

/** La fila de Usar de una página: un botón por objeto de la página que hace algo al usarse. */
function filaUsar(usables, pagina) {
    return new ActionRowBuilder().addComponents(
        usables.map((obj) =>
            new ButtonBuilder()
                .setCustomId(`tienda_usar_${obj.id}_${pagina}`)
                .setLabel(`Usar ${obj.nombre}`.slice(0, 80))
                .setStyle(ButtonStyle.Success),
        ),
    );
}

/** Sección 🎒 Inventario: tus objetos (agrupados, con cuántos tienes), con filtros y un botón de Usar por cada uno que haga algo. */
function buildInventario(userId, pagina = 1, aviso = null, filtros = {}) {
    const busqueda = filtros.busqueda ? filtros.busqueda.toLowerCase() : null;
    const lista = objetos
        .inventarioDe(userId, { categoria: filtros.categoria, rareza: filtros.rareza })
        .filter((o) => !busqueda || o.nombre.toLowerCase().includes(busqueda));
    const pag = paginaDeLista(lista, pagina, { tamano: INVENTARIO_POR_PAGINA, base: 1 });
    pagina = pag.pagina;
    const totalPaginas = pag.paginas;
    const pagItems = pag.items;

    const hayFiltros = Boolean(filtros.categoria || filtros.rareza || filtros.busqueda);
    const embed = new EmbedBuilder()
        .setDescription(
            (
                (aviso ? `${aviso}\n\n` : "") +
                (lista.length
                    ? `💵 Efectivo: **${dinero.efectivo(userId)}**`
                    : hayFiltros
                      ? "No tienes objetos con estos filtros."
                      : "No tienes objetos todavía. ¡Mira el 🛒 Catálogo!")
            ).slice(0, 4096),
        )
        .setColor(colorPorRareza(pagItems[0]?.rareza))
        .setFooter({ text: `Página ${pagina} de ${totalPaginas} · ${lista.reduce((a, o) => a + o.cantidad, 0)} objetos` });
    for (const obj of pagItems) embed.addFields(campoObjetoInventario(obj));
    if (pagItems[0]?.imagen) embed.setThumbnail(pagItems[0].imagen);

    const filas = [];
    const usables = pagItems.filter(objetos.esUsable);
    if (usables.length) filas.push(filaUsar(usables, pagina));
    filas.push(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`tienda_inv_${pagina - 1}`)
                .setLabel("⬅️ Anterior")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(pagina <= 1),
            new ButtonBuilder()
                .setCustomId(`tienda_inv_${pagina + 1}`)
                .setLabel("Siguiente ➡️")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(pagina >= totalPaginas),
            ...botonesBuscar("inventario", filtros),
            new ButtonBuilder().setCustomId("mercado_gestionar").setLabel("🎁 Gestionar").setStyle(ButtonStyle.Primary),
        ),
        ...filasFiltros("inventario", filtros),
    );
    return conCabeceraSeccion({ content: "", embeds: [embed], components: filas }, TITULO_SECCION.inventario);
}

module.exports = {
    SIN_FILTRO,
    buildTiendaPage,
    buildConfirmacion,
    buildCompraRealizada,
    buildHistorialCompras,
    buildInventario,
};
