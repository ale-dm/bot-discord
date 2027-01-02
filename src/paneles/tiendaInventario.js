// Sección 🎒 Inventario de /tienda por filas (#1318): cabecera dibujada con los objetos y cuántos se pueden usar,
// una fila por objeto con «✨ Usar» (usables) o «🎁 Gestionar» (el resto), filtros, búsqueda, páginas y un
// «🎁 Gestionar» abajo solo si la página tiene usables (para regalarlos o venderlos). Solo construye la pantalla;
// los datos están en systems/objetos y los botones en commands/economia/tienda y perfil/tiendaExtras.
const { ButtonStyle } = require("discord.js");
const objetos = require("../systems/objetos");
const { recortar } = require("../core/formato");
const { paginaDeLista } = require("./menuPaginado");
const { cabeceraSeccion } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const {
    ID_PORTADA,
    COLOR_TIENDA,
    TITULO_SECCION,
    metaCabeceraTienda,
    filaObjeto,
    emojiPorTipo,
    filasFiltros,
    botonesBuscar,
} = require("./tiendaComun");

const INVENTARIO_POR_PAGINA = 5; // una fila con un objeto y su botón

const capitalizar = (valor) => {
    const s = String(valor ?? "");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
};

/** El texto de la fila de un objeto del inventario: cantidad, nombre y tipo, descripción y rareza. */
function textoFilaInventario(obj, max = 340) {
    let nombre = String(obj.nombre ?? "");
    let descripcion = obj.descripcion ? String(obj.descripcion) : "Sin descripción";
    const tipo = obj.tipo ? recortar(capitalizar(obj.tipo), 32) : "";
    const rareza = obj.rareza ? recortar(capitalizar(obj.rareza), 32) : "";
    const cantidad = Number(obj.cantidad) || 1;
    const armar = () => {
        const meta = [tipo, descripcion, rareza].filter(Boolean);
        return [`### ${cantidad}x ${emojiPorTipo(obj.tipo)} ${nombre}`, `-# ${meta.join(" · ")}`].join("\n");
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

/** El botón de la fila: «✨ Usar» si el objeto hace algo al usarse; si no, «🎁 Gestionar». */
function botonFilaInventario(obj, pagina) {
    if (objetos.esUsable(obj)) return boton(`tienda_usar_${obj.id}_${pagina}`, "✨ Usar", ButtonStyle.Success);
    return boton(`mercado_gestion_${obj.id}`, "🎁 Gestionar", ButtonStyle.Secondary);
}

/** La fila de páginas, búsqueda y «🎁 Gestionar» (este solo si la página tiene usables). */
function filaNavInventario(pagina, totalPaginas, filtros, hayUsables) {
    const lista = [
        boton(`tienda_inv_${pagina - 1}`, "◀", ButtonStyle.Secondary, pagina <= 1),
        boton(`tienda_inv_${pagina + 1}`, "▶", ButtonStyle.Secondary, pagina >= totalPaginas),
        ...botonesBuscar("inventario", filtros),
    ];
    if (hayUsables) lista.push(boton("mercado_gestionar", "🎁 Gestionar", ButtonStyle.Secondary));
    return fila(...lista);
}

/** Cuántos caracteres puede ocupar cada fila de objeto sin pasar de los 4.000 de V2 (contando filtros y botones). */
function presupuestoFilasInventario({ titulo, cabecera, filas, botones, aviso }) {
    const etiquetas = contarEtiquetas(filas) + contarEtiquetas(cabecera) + contarEtiquetas(botones);
    const fijo =
        titulo.length + (aviso ? String(aviso).length + 2 : 0) + `### ${TITULO_SECCION.inventario}\n-# Sección abierta`.length + 40;
    return Math.max(60, Math.floor((4000 - fijo - etiquetas) / Math.max(1, botones.length)));
}

/** Sección 🎒 Inventario: cabecera dibujada, un objeto por fila con Usar o Gestionar, filtros y páginas. */
function buildInventario(userId, pagina = 1, aviso = null, filtros = {}, { sinDibujo = false } = {}) {
    const busqueda = filtros.busqueda ? String(filtros.busqueda).toLowerCase() : null;
    const lista = objetos
        .inventarioDe(userId, { categoria: filtros.categoria, rareza: filtros.rareza })
        .filter((o) => !busqueda || String(o.nombre).toLowerCase().includes(busqueda));
    const total = lista.reduce((acc, o) => acc + Number(o.cantidad || 0), 0);
    const usablesTotales = lista.filter(objetos.esUsable).length;
    const pag = paginaDeLista(lista, pagina, { tamano: INVENTARIO_POR_PAGINA, base: 1 });
    pagina = pag.pagina;
    const totalPaginas = pag.paginas;
    const pagItems = pag.items;
    const hayFiltros = Boolean(filtros.categoria || filtros.rareza || filtros.busqueda);

    const tituloCabecera = `${total} ${total === 1 ? "OBJETO" : "OBJETOS"}`;
    const detalleCabecera = `${usablesTotales} ${usablesTotales === 1 ? "se puede usar" : "se pueden usar"}`;
    const titulo = `## ${tituloCabecera}\n-# ${detalleCabecera}`;
    const cabecera = cabeceraSeccion({ titulo: TITULO_SECCION.inventario, customId: ID_PORTADA });
    const usables = pagItems.filter(objetos.esUsable);
    const filas = [...filasFiltros("inventario", filtros), filaNavInventario(pagina, totalPaginas, filtros, usables.length > 0)];
    const botones = pagItems.map((obj) => botonFilaInventario(obj, pagina));
    const presupuesto = presupuestoFilasInventario({ titulo, cabecera, filas, botones, aviso });

    const elementos = [cabecera];
    if (!pagItems.length) {
        elementos.push(texto(hayFiltros ? "No tienes objetos con estos filtros." : "No tienes objetos todavía. ¡Mira el 🛒 Catálogo!"));
    } else {
        pagItems.forEach((obj, i) => elementos.push(filaObjeto(textoFilaInventario(obj, presupuesto), botones[i])));
    }
    const imagen = sinDibujo
        ? null
        : metaCabeceraTienda({
              titulo: tituloCabecera,
              detalle: detalleCabecera,
              icono: "inventario",
              prefijo: "tienda-inventario",
              etiqueta: "cabecera del inventario",
              descripcion: "Cabecera del inventario de la tienda",
              sinImagen: () => buildInventario(userId, pagina, aviso, filtros, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        bloques: aviso ? [String(aviso)] : [],
        elementos,
        filas,
        ...(imagen ? { imagen } : {}),
    });
}

module.exports = { buildInventario, textoFilaInventario, botonFilaInventario };
