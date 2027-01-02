// 🛒 Vistas V2 del catálogo de objetos (#1360): lista paginada en filas con «Abrir ▸» y cabecera dibujada, ficha
// con el dibujo de objeto de la tienda (fijo, con respaldo en texto), confirmación de borrado y resultados con vuelta.
// Las reglas, los formularios, los ids de siempre y la auditoría viven en catalogo.js.
const { ButtonStyle } = require("discord.js");
const repo = require("../repositorios/catalogo");
const tienda = require("../systems/tienda");
const { fmtNumero, ts } = require("../core/formato");
const { paginaDeTexto } = require("../paneles/menuPaginado");
const { metaObjetoTienda, emojiPorTipo } = require("../paneles/tiendaComun");
const { marcarMeta } = require("../paneles/perfil/imagenBase");
const {
    COLOR_ERROR,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
    textoGremio,
} = require("./pantallaAdmin");

const PAGINAS = "paneladmin_cat_p_";
const PAGINAS_LEGACY = "paneladmin_cat_pag_";
const PREFIJO_VER = "paneladmin_cat_ver_";
const PREFIJO_FICHA = "paneladmin_cat_ficha_pag_";
const PREFIJO_EDITAR = "paneladmin_cat_editar_";
const PREFIJO_VENDER = "paneladmin_cat_vender_";
const PREFIJO_QUITAR = "paneladmin_cat_quitar_";
const PREFIJO_ELIMINAR = "paneladmin_cat_eliminar_";
const PREFIJO_ELIMINAR_OK = "paneladmin_cat_eliminarok_";
const PREFIJO_ELIMINAR_NO = "paneladmin_cat_eliminarno_";
const PREFIJO_OFERTA = "paneladmin_cat_oferta_obj_";
const MAX_POR_PAGINA = 4;
const PRESUPUESTO_LISTA = 2000;
const PRESUPUESTO_FICHA = 2400;
const ETIQUETA_ABRIR = "Abrir ▸";
const ETIQUETA_VOLVER = "◀ Catálogo";
const SIN_DESCRIPCION = "_(sin descripción)_";

const capitalizar = (valor) => {
    const s = String(valor ?? "").trim();
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
};
const plural = (n, singular, forma) => `${fmtNumero(n)} ${Number(n) === 1 ? singular : forma}`;

/** Los objetos del catálogo con los datos de su venta (oferta y precio final si está a la venta). */
function listaCatalogo() {
    const ventas = new Map(tienda.itemsTienda().map((item) => [item.id, item]));
    return repo.listarObjetosConVenta().map((o) => {
        const item = o.tiendaId ? ventas.get(o.id) : null;
        if (!item) return { ...o, enOferta: false, descuento: 0 };
        return {
            ...o,
            enOferta: item.enOferta,
            descuento: item.descuento,
            oferta_fin: item.oferta_fin,
            precioFinal: item.precio,
            precioLista: item.precioLista,
        };
    });
}

/** Un objeto del catálogo con sus datos de venta, o null si ya no existe. */
function objetoVista(id) {
    return listaCatalogo().find((o) => Number(o.id) === Number(id)) || null;
}

function resumenCabecera(items) {
    const ofertas = items.filter((o) => o.enOferta).length;
    const agotados = items.filter((o) => o.tiendaId && o.stock !== null && o.stock !== undefined && Number(o.stock) <= 0).length;
    return `${plural(items.length, "objeto", "objetos")} · ${ofertas} en oferta · ${plural(agotados, "agotado", "agotados")}`;
}

function datosFila(o) {
    const nombre = String(o.nombre ?? "(sin nombre)");
    const precio = o.tiendaId ? ` — ${fmtNumero(o.precio)} 🪙` : "";
    const stock = !o.tiendaId
        ? "— no está a la venta"
        : o.stock === null || o.stock === undefined
          ? "Stock ∞"
          : Number(o.stock) <= 0
            ? "❌ Agotado"
            : `Stock ${o.stock}`;
    const resumen = [
        capitalizar(o.tipo),
        capitalizar(o.rareza),
        stock,
        o.enOferta ? `🏷️ Oferta -${o.descuento} %` : null,
        o.unico ? "Único" : null,
    ]
        .filter(Boolean)
        .join(" · ");
    return { titulo: `${emojiPorTipo(o.tipo)} ${nombre}${precio}`, resumen };
}

const costeFila = (o) => textoFilaAdmin(datosFila(o)).length + ETIQUETA_ABRIR.length + 1;
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: costeFila };

const filaObjeto = (o) =>
    fila({
        ...datosFila(o),
        boton: boton(`${PREFIJO_VER}${o.id}`, ETIQUETA_ABRIR, ButtonStyle.Secondary),
    });

/** Pantalla V2 del catálogo: cabecera dibujada, filas paginadas con Abrir ▸, acciones y vuelta. */
function buildCatalogo({ pagina = 0, aviso = "", gremio = "", sinDibujo = false } = {}) {
    const items = listaCatalogo();
    const pag = paginarFilasAdmin(items, pagina, OPCIONES_LISTA);
    const bloques = [aviso, items.length ? null : "No hay objetos. Crea uno con ➕."].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_cat_crear", "➕ Crear objeto", ButtonStyle.Success),
            boton("paneladmin_cat_oferta", "🏷️ Ofertas", ButtonStyle.Primary),
            boton("paneladmin_cat_precios", "💱 Precios", ButtonStyle.Secondary),
            boton("paneladmin_cat_codigos", "🎟️ Códigos", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS, pag);
    if (paginas) filas.push(paginas);
    filas.push(
        filaBotones(
            boton("paneladmin_cat_home", "🔄 Refrescar", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    );
    return pantallaAdmin({
        seccion: "catalogo",
        titulo: "## 🛒 Catálogo de objetos",
        tituloDibujo: "CATÁLOGO DE LA TIENDA",
        detalle: resumenCabecera(items),
        gremio,
        sinDibujo,
        bloques,
        elementos: pag.items.map(filaObjeto),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** La página de la lista donde está (o estaría) un objeto, con la misma paginación que la lista. */
function paginaDeObjeto(objetoId) {
    return paginaDeItemAdmin(listaCatalogo(), (o) => Number(o.id) === Number(objetoId), OPCIONES_LISTA);
}

function textoStock(o) {
    if (o.stock === null || o.stock === undefined) return "∞ (ilimitado)";
    if (Number(o.stock) <= 0) return "0 · ❌ Agotado";
    return String(o.stock);
}

function textoPrecioFicha(o) {
    const base = `${fmtNumero(o.precio)} 🪙`;
    if (!o.enOferta) return base;
    const final = o.precioFinal ?? Math.max(0, Math.round((Number(o.precio) * (100 - Number(o.descuento))) / 100));
    const fin = o.oferta_fin ? ` hasta ${ts(o.oferta_fin, "d")}` : "";
    return `${base} · 🏷️ Oferta -${o.descuento} % → ${fmtNumero(final)} 🪙${fin}`;
}

function datosFicha(o) {
    const meta = [
        `Objeto #${o.id}`,
        capitalizar(o.tipo) || "sin tipo",
        capitalizar(o.rareza) || "sin rareza",
        o.categoria ? `categoría ${o.categoria}` : null,
        o.unico ? "único" : null,
    ]
        .filter(Boolean)
        .join(" · ");
    return { meta, nombre: String(o.nombre ?? "(sin nombre)") };
}

function cuerpoFicha(o) {
    const lineas = [o.descripcion ? String(o.descripcion) : SIN_DESCRIPCION, ""];
    if (o.tiendaId) {
        lineas.push(`**💰 Precio:** ${textoPrecioFicha(o)}`);
        lineas.push(`**📦 Stock:** ${textoStock(o)}`);
    }
    lineas.push(`**✨ Efecto:** ${o.efecto || "ninguno"}`);
    if (o.rolId || String(o.tipo || "").toLowerCase() === "rol") {
        lineas.push(`**🎭 Rol:** ${o.rolId ? `<@&${o.rolId}>` : "sin rol"}`);
    }
    lineas.push(`**⭐ Único:** ${o.unico ? "sí" : "no"}`);
    lineas.push(`**🛒 Estado:** ${o.tiendaId ? "a la venta en /tienda" : "no está a la venta"}`);
    if (o.imagen) lineas.push(`**🖼️ Imagen:** ${o.imagen}`);
    lineas.push(`-# ID ${o.id}`);
    return lineas.join("\n");
}

/**
 * Ficha V2 de un objeto: dibujo de objeto de la tienda (fijo) con su respaldo en texto, datos, acciones y vuelta a la
 * página donde estaba el objeto. Con `sinDibujo` sale directamente el texto (respaldo del dibujo).
 */
function buildFicha(o, { aviso = null, pagina = 0, gremio = "", sinDibujo = false } = {}) {
    const { meta, nombre } = datosFicha(o);
    const pag = paginaDeTexto(cuerpoFicha(o), PRESUPUESTO_FICHA, pagina);
    const encabezado = sinDibujo ? `-# ${meta}` : `### ${emojiPorTipo(o.tipo)} ${nombre}\n-# ${meta}`;
    const bloques = [aviso, encabezado, pag.texto].filter((x) => x !== null && x !== undefined && String(x).length);
    const enVenta = Boolean(o.tiendaId);
    const filas = [
        filaBotones(
            boton(`${PREFIJO_EDITAR}${o.id}`, "✏️ Editar", ButtonStyle.Primary),
            boton(`${PREFIJO_VENDER}${o.id}`, "🏷️ A la venta", ButtonStyle.Primary),
            boton(`${PREFIJO_OFERTA}${o.id}`, "🏷️ Oferta temporal", ButtonStyle.Secondary, !enVenta),
        ),
        filaBotones(
            boton(`${PREFIJO_QUITAR}${o.id}`, "❌ Quitar de la venta", ButtonStyle.Secondary, !enVenta),
            boton(`${PREFIJO_ELIMINAR}${o.id}`, "🗑️ Eliminar", ButtonStyle.Danger),
        ),
    ];
    const paginas = filaPaginasTexto(`${PREFIJO_FICHA}${o.id}_`, pag);
    if (paginas) filas.push(paginas);
    const paginaLista = paginaDeObjeto(o.id);
    filas.push(filaBotones(boton(`${PAGINAS}${paginaLista}`, ETIQUETA_VOLVER, ButtonStyle.Secondary)));
    const titulo = `## ${emojiPorTipo(o.tipo)} ${nombre}`;
    const payload = pantallaAdmin({
        seccion: "catalogo",
        titulo,
        gremio,
        sinDibujo: true,
        bloques,
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
    if (sinDibujo) return payload;
    const metaImagen = metaObjetoTienda({
        item: o,
        etiqueta: "ficha del objeto",
        descripcion: `Ficha dibujada de ${nombre}`,
        sinImagen: () => buildFicha(o, { aviso, pagina, gremio, sinDibujo: true }),
    });
    return marcarMeta(payload, {
        ...metaImagen,
        ocultarTitulo: true,
        tituloPayload: `${titulo}${textoGremio(gremio)}`,
    });
}

/** Confirmación V2 de borrar un objeto, con vuelta a la ficha o a la página de la lista. */
function buildConfirmarEliminar(o, { gremio = "", pagina = 0 } = {}) {
    const { nombre } = datosFicha(o);
    return pantallaConfirmacionAdmin({
        titulo: "¿Eliminar el objeto?",
        detalle: `¿Eliminar **${nombre}** (#${o.id})? No se puede deshacer.`,
        confirmarId: `${PREFIJO_ELIMINAR_OK}${o.id}`,
        confirmarEtiqueta: "🗑️ Sí, eliminar",
        cancelarId: `${PREFIJO_ELIMINAR_NO}${o.id}`,
        cancelarEtiqueta: "↩️ No, volver",
        volverId: `${PAGINAS}${pagina}`,
        volverEtiqueta: ETIQUETA_VOLVER,
        gremio,
    });
}

/** Resultado (o error) de una acción del catálogo, con vuelta a la pantalla que se indique. */
function buildResultadoCatalogo({
    titulo,
    detalle = "",
    color = COLOR_ERROR,
    volverId = `${PAGINAS}0`,
    volverEtiqueta = ETIQUETA_VOLVER,
    gremio = "",
} = {}) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId, volverEtiqueta, gremio });
}

/** Error de una acción del catálogo con su botón de vuelta (por defecto, a la lista). */
const buildErrorCatalogo = (mensaje, { volverId = `${PAGINAS}0`, volverEtiqueta = ETIQUETA_VOLVER, gremio = "" } = {}) =>
    buildResultadoCatalogo({ titulo: mensaje, color: COLOR_ERROR, volverId, volverEtiqueta, gremio });

const idFicha = (id) => `${PREFIJO_VER}${id}`;

module.exports = {
    PAGINAS,
    PAGINAS_LEGACY,
    PREFIJO_VER,
    PREFIJO_FICHA,
    PREFIJO_EDITAR,
    PREFIJO_VENDER,
    PREFIJO_QUITAR,
    PREFIJO_ELIMINAR,
    PREFIJO_ELIMINAR_OK,
    PREFIJO_ELIMINAR_NO,
    PREFIJO_OFERTA,
    OPCIONES_LISTA,
    listaCatalogo,
    objetoVista,
    paginaDeObjeto,
    idFicha,
    buildCatalogo,
    buildFicha,
    buildConfirmarEliminar,
    buildResultadoCatalogo,
    buildErrorCatalogo,
};
