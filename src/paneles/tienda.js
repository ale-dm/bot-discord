// Panel de /tienda, por secciones: 🛒 Catálogo (páginas, filtros, confirmación y resultado de una compra), 🎒 Inventario
// (tus objetos, con Usar), 🧾 Mis compras y los extras (mercado y deseos en tiendaExtras). Solo construyen las
// pantallas; los datos y el cobro están en systems/tienda y systems/objetos. Los filtros los guarda el comando por persona.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const objetos = require("../systems/objetos");
const deseos = require("../systems/tiendaDeseos");
const { botonSacar } = require("./economia");
const dinero = require("../systems/dinero");
const { recortar } = require("../core/formato");
const { paginaDeLista } = require("./menuPaginado");
const { cabeceraSeccion } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, texto, contarEtiquetas } = require("./v2Comun");
const {
    SIN_FILTRO,
    ID_PORTADA,
    COLOR_TIENDA,
    TITULO_SECCION,
    sinMenciones,
    conCabeceraSeccion,
    metaCabeceraTienda,
    filaObjeto,
    colorPorRareza,
    emojiPorTipo,
    textoPrecio,
    filasFiltros,
    botonesBuscar,
    campoObjetoInventario,
} = require("./tiendaComun");

const ITEMS_POR_PAGINA = 4; // una fila con un objeto y su botón de compra
const HISTORIAL_POR_PAGINA = 5;
const INVENTARIO_POR_PAGINA = 5; // una fila con un botón de Usar por objeto

const capitalizar = (valor) => {
    const s = String(valor ?? "");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
};

/** Resumen de la cabecera del catálogo: cuántos objetos y cuántos en oferta. */
function detalleCatalogo(items) {
    const ofertas = items.filter((i) => i.enOferta).length;
    const partes = [`${items.length} ${items.length === 1 ? "objeto" : "objetos"}`];
    if (ofertas) partes.push(`${ofertas} en oferta`);
    return partes.join(" · ");
}

/** Avisos de un objeto del catálogo: stock, últimas unidades, agotado, fin de oferta y rol. */
function avisosCatalogo(item) {
    const partes = [];
    if (item.stock !== null && item.stock !== undefined && item.stock > 0) partes.push(`Stock ${item.stock}`);
    if (item.stock !== null && item.stock > 0 && item.stock <= 3) partes.push("⚠️ Últimas unidades");
    if (item.stock !== null && item.stock === 0) partes.push("❌ Agotado");
    if (item.enOferta && item.oferta_fin) partes.push(`⏳ Oferta hasta <t:${Math.floor(item.oferta_fin / 1000)}:f>`);
    if (item.rolId || String(item.tipo || "").toLowerCase() === "rol") partes.push("🎭 Asigna rol automáticamente al comprar");
    return partes;
}

/** El texto de la fila de un objeto del catálogo, recortado para no pasar del presupuesto de caracteres. */
function textoFilaCatalogo(item, isAdmin, max = 340) {
    let nombre = String(item.nombre ?? "");
    let descripcion = item.descripcion ? String(item.descripcion) : "Sin descripción";
    const tipo = item.tipo ? recortar(capitalizar(item.tipo), 32) : "";
    const rareza = item.rareza ? recortar(capitalizar(item.rareza), 32) : "";
    const avisos = avisosCatalogo(item);
    const armar = () => {
        const meta = [descripcion, ...(item.unico ? ["Objeto único"] : []), tipo, rareza].filter(Boolean);
        const lineas = [
            `### ${emojiPorTipo(item.tipo)} ${isAdmin ? `[#${item.tiendaId}] ` : ""}${nombre} — ${textoPrecio(item)}`,
            `-# ${meta.join(" · ")}`,
        ];
        if (avisos.length) lineas.push(`-# ${avisos.join(" · ")}`);
        return lineas.join("\n");
    };
    let salida = armar();
    if (salida.length <= max) return salida;
    const exceso = salida.length - max;
    if (descripcion.length > 12) {
        descripcion = recortar(descripcion, Math.max(12, descripcion.length - exceso));
        salida = armar();
    }
    if (salida.length > max && nombre.length > 12) {
        nombre = recortar(nombre, Math.max(12, nombre.length - (salida.length - max)));
        salida = armar();
    }
    return recortar(salida, max);
}

/** El botón de compra del objeto: «🛒 Comprar» o «Agotado» desactivado. */
function botonComprar(item) {
    const agotado = item.stock !== null && item.stock === 0;
    return boton(
        `tienda_confirmar_${item.tiendaId}`,
        agotado ? "Agotado" : "🛒 Comprar",
        agotado ? ButtonStyle.Danger : ButtonStyle.Primary,
        agotado,
    );
}

/** La fila de paginación, búsqueda y deseos del catálogo. */
function filaNavCatalogo(pagina, totalPaginas, filtros) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`tienda_page_${pagina - 1}`)
            .setLabel("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina <= 1),
        new ButtonBuilder()
            .setCustomId(`tienda_page_${pagina + 1}`)
            .setLabel("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(pagina >= totalPaginas),
        ...botonesBuscar("catalogo", filtros),
        new ButtonBuilder().setCustomId("mercado_deseos").setLabel("⭐ Mis deseos").setStyle(ButtonStyle.Secondary),
    );
}

/** Cuántos caracteres puede ocupar cada fila de objeto sin pasar de los 4.000 de V2 (contando filtros y botones). */
function presupuestoFilasCatalogo({ titulo, cabecera, filas, compras, totalFilas }) {
    const etiquetas = contarEtiquetas(filas) + contarEtiquetas(cabecera) + contarEtiquetas(compras);
    const fijo = titulo.length + `### ${TITULO_SECCION.catalogo}\n-# Sección abierta`.length + 20;
    return Math.max(60, Math.floor((4000 - fijo - etiquetas) / Math.max(1, totalFilas)));
}

/** Una página del catálogo: cabecera dibujada, un objeto por fila con su botón de compra y los filtros. */
function buildTiendaPage(items, pagina, isAdmin, filtros = {}, { sinDibujo = false } = {}) {
    const pag = paginaDeLista(items, pagina, { tamano: ITEMS_POR_PAGINA, base: 1 });
    pagina = pag.pagina;
    const totalPaginas = pag.paginas;
    const pageItems = pag.items;
    const hayFiltros = Boolean(filtros.categoria || filtros.rareza || filtros.busqueda);
    const detalle = detalleCatalogo(items);
    const titulo = `## Página ${pagina} de ${totalPaginas}\n-# ${detalle}`;
    const cabecera = cabeceraSeccion({ titulo: TITULO_SECCION.catalogo, customId: ID_PORTADA });
    const filas = [...filasFiltros("catalogo", filtros), filaNavCatalogo(pagina, totalPaginas, filtros)];
    const compras = pageItems.map(botonComprar);
    const presupuesto = presupuestoFilasCatalogo({ titulo, cabecera, filas, compras, totalFilas: pageItems.length });

    const elementos = [cabecera];
    if (!pageItems.length) {
        elementos.push(
            texto(hayFiltros ? "No hay objetos con estos filtros. Cambia el filtro o quítalo." : "La tienda está vacía de momento."),
        );
    } else {
        pageItems.forEach((item, i) => elementos.push(filaObjeto(textoFilaCatalogo(item, isAdmin, presupuesto), compras[i])));
    }
    const imagen = sinDibujo
        ? null
        : metaCabeceraTienda({
              titulo: `PÁGINA ${pagina} DE ${totalPaginas}`,
              detalle,
              icono: "catalogo",
              prefijo: "tienda-catalogo",
              etiqueta: "cabecera del catálogo",
              descripcion: "Cabecera del catálogo de la tienda",
              sinImagen: () => buildTiendaPage(items, pagina, isAdmin, filtros, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        elementos,
        filas,
        ...(imagen ? { imagen } : {}),
    });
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
