// Panel de /tienda, por secciones: 🛒 Catálogo (páginas, filtros, confirmación y resultado de una compra), 🎒 Inventario
// (tus objetos, con Usar), 🧾 Mis compras y los extras (mercado y deseos en tiendaExtras). Solo construyen las
// pantallas; los datos y el cobro están en systems/tienda y systems/objetos. Los filtros los guarda el comando por persona.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const deseos = require("../systems/tiendaDeseos");
const { botonSacar } = require("./economia");
const dinero = require("../systems/dinero");
const { recortar, fmtNumero } = require("../core/formato");
const { paginaDeLista } = require("./menuPaginado");
const { cabeceraSeccion } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const {
    SIN_FILTRO,
    ID_PORTADA,
    COLOR_TIENDA,
    TITULO_SECCION,
    metaCabeceraTienda,
    metaObjetoTienda,
    filaObjeto,
    emojiPorTipo,
    textoPrecio,
    filasFiltros,
    botonesBuscar,
} = require("./tiendaComun");
const { buildInventario } = require("./tiendaInventario");

const ITEMS_POR_PAGINA = 4; // una fila con un objeto y su botón de compra
const HISTORIAL_POR_PAGINA = 5;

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

/** Meta de la ficha dibujada del objeto, con su respaldo sin imagen si el dibujo falla. */
function metaFichaObjeto(item, etiqueta, sinImagen) {
    return metaObjetoTienda({
        item,
        prefijo: "tienda-objeto",
        etiqueta,
        descripcion: `Ficha dibujada de ${item.nombre || "el objeto"}`,
        sinImagen,
    });
}

/** Cuerpo de la confirmación: objeto, descripción, precio, stock y efectivo a la vista. */
function cuerpoConfirmacion(item, saldo) {
    const falta = saldo < item.precio;
    const lineas = [
        `**${item.nombre}**`,
        item.descripcion ? String(item.descripcion) : "Sin descripción",
        "",
        `💰 Precio: **${textoPrecio(item)}**`,
    ];
    if (item.stock !== null && item.stock !== undefined) lineas.push(`📦 Stock: ${item.stock}`);
    lineas.push(`💵 Tu efectivo: **${fmtNumero(saldo)} 🪙**${falta ? " (no te llega: saca del banco)" : ""}`);
    return lineas.join("\n");
}

function buildConfirmacion(item, saldo, tiendaCfg, userId = null, { sinDibujo = false } = {}) {
    const sigue = userId ? deseos.sigue(userId, item.tiendaId) : false;
    const botones = [
        boton("tienda_cancelar", "Cancelar"),
        boton(`mercado_deseo_${item.tiendaId}`, sigue ? "⭐ Siguiendo (quitar)" : "⭐ Seguir"),
    ];
    // Si no te llega el efectivo pero tienes en el banco, sacarlo sin salir de aquí.
    if (saldo < item.precio && userId && dinero.banco(userId) > 0) {
        botones.push(botonSacar(`tienda_confirmar_${item.tiendaId}`));
    }
    const filas = [fila(boton(`tienda_comprar_${item.tiendaId}`, "✅ Confirmar compra", ButtonStyle.Success)), fila(...botones)];
    const pie = `-# Política: cooldown **${Number(tiendaCfg.buy_cooldown_sec || 0)}s** · límite diario **${Number(tiendaCfg.daily_limit || 0) || "∞"}**`;
    const imagen = sinDibujo
        ? null
        : metaFichaObjeto(item, "ficha del objeto", () => buildConfirmacion(item, saldo, tiendaCfg, userId, { sinDibujo: true }));
    return pantalla({
        color: COLOR_TIENDA,
        titulo: "## ¿Confirmar compra?",
        ...(item.imagen ? { miniatura: item.imagen } : {}),
        bloques: [cuerpoConfirmacion(item, saldo)],
        pie,
        filas,
        conservarTitulo: true,
        ...(imagen ? { imagen } : {}),
    });
}

/** Botones de después de comprar: volver, verlo en el inventario o usarlo ya (si es consumible). */
function botonesCompraRealizada(item) {
    const botones = [
        boton("tienda_volver_1", "⬅️ Volver a la tienda", ButtonStyle.Primary),
        boton("tienda_inv_1", "🎒 Ver en inventario", ButtonStyle.Secondary),
    ];
    // Los roles se dan al comprar: "Usar ya" solo para los consumibles.
    if (String(item.tipo || "").toLowerCase() === "consumible") {
        botones.push(boton(`tienda_usar_${item.id}_1`, "🔮 Usar ya", ButtonStyle.Success));
    }
    return fila(...botones);
}

function buildCompraRealizada(item, rolMsg, saldo, { sinDibujo = false } = {}) {
    const cuerpo = `Has comprado **${item.nombre}** por **${fmtNumero(item.precio)} 🪙**.${rolMsg || ""}\n\n💵 Efectivo: **${fmtNumero(saldo ?? 0)} 🪙**`;
    const imagen = sinDibujo
        ? null
        : metaFichaObjeto(item, "ficha del objeto comprado", () => buildCompraRealizada(item, rolMsg, saldo, { sinDibujo: true }));
    return pantalla({
        color: 0x2ecc40,
        titulo: "## ✅ ¡Compra realizada!",
        ...(item.imagen ? { miniatura: item.imagen } : {}),
        bloques: [cuerpo],
        filas: [botonesCompraRealizada(item)],
        conservarTitulo: true,
        ...(imagen ? { imagen } : {}),
    });
}

/** El texto de la fila de una compra: descripción, fecha y lo gastado. */
function textoFilaCompra(h, max = 340) {
    let descripcion = String(h.descripcion ?? "");
    const fecha = new Date(h.fecha).toLocaleString("es-ES");
    const armar = () => [`### 🧾 ${descripcion}`, `-# Fecha: ${fecha} · Gastado: ${-h.cantidad} monedas`].join("\n");
    const salida = armar();
    if (salida.length <= max) return salida;
    if (descripcion.length > 12) descripcion = recortar(descripcion, Math.max(12, descripcion.length - (salida.length - max)));
    return recortar(armar(), max);
}

function filaNavHistorial(pagina, totalPaginas) {
    return fila(
        boton(`historial_prev_${pagina}`, "⬅️ Anterior", ButtonStyle.Secondary, pagina <= 1),
        boton(`historial_next_${pagina}`, "Siguiente ➡️", ButtonStyle.Primary, pagina >= totalPaginas),
    );
}

/** Sección 🧾 Mis compras: cada compra en su fila, paginada, con lo gastado en la página. */
function buildHistorialCompras(historial, pagina) {
    const cabecera = cabeceraSeccion({ titulo: TITULO_SECCION.compras, customId: ID_PORTADA });
    if (!historial.length) {
        return pantalla({
            color: COLOR_TIENDA,
            elementos: [cabecera, texto("No tienes compras en la tienda todavía.")],
        });
    }
    const pag = paginaDeLista(historial, pagina, { tamano: HISTORIAL_POR_PAGINA, base: 1 });
    pagina = pag.pagina;
    const totalPaginas = pag.paginas;
    const filas = pag.items;
    const totalGastado = filas.reduce((acc, h) => acc - h.cantidad, 0);
    const titulo = `## Página ${pagina} de ${totalPaginas}`;
    const pie = `-# Página ${pagina} de ${totalPaginas} | Total mostrado: ${totalGastado} monedas`;
    const nav = filaNavHistorial(pagina, totalPaginas);
    const etiquetas = contarEtiquetas(cabecera) + contarEtiquetas(nav);
    const fijo = pie.length + `### ${TITULO_SECCION.compras}\n-# Sección abierta`.length + 40;
    const presupuesto = Math.max(60, Math.floor((4000 - titulo.length - fijo - etiquetas) / Math.max(1, filas.length)));
    const elementos = [cabecera, ...filas.map((h) => filaObjeto(textoFilaCompra(h, presupuesto)))];
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        pie,
        elementos,
        filas: [nav],
    });
}

module.exports = {
    SIN_FILTRO,
    buildTiendaPage,
    buildConfirmacion,
    buildCompraRealizada,
    buildHistorialCompras,
    buildInventario,
};
