// Secciones 🏷️ Mercado y 📋 Mis ofertas de /tienda por filas (#1320): el mercado con su cabecera dibujada y cada
// oferta en su fila con «🛒 Comprar» (desactivado en las propias), y Mis ofertas con cada una en su fila y
// «↩️ Retirar», paginadas para que ninguna oferta se quede sin botón. Solo construye la pantalla; los datos y el
// cobro están en systems/mercado y los botones en perfil/tiendaExtras.
const { ButtonStyle } = require("discord.js");
const { fmtNumero, recortar } = require("../core/formato");
const mercado = require("../systems/mercado");
const { paginaDeLista, paginaValida } = require("./menuPaginado");
const { cabeceraSeccion } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const { ID_PORTADA, COLOR_TIENDA, TITULO_SECCION, metaCabeceraTienda, filaObjeto, emojiPorTipo } = require("./tiendaComun");

const MERCADO_POR_PAGINA = 4; // una fila con una oferta y su botón
const MIS_OFERTAS_POR_PAGINA = 5;

const capitalizar = (valor) => {
    const s = String(valor ?? "");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
};

/** El texto de la fila de una oferta: nombre, precio, tipo, descripción, vendedor y caducidad. */
function textoFilaOferta(o, max = 340, { conVendedor = true } = {}) {
    let nombre = String(o.nombre ?? "");
    let descripcion = o.descripcion ? String(o.descripcion) : "Sin descripción";
    const tipo = o.tipo ? recortar(capitalizar(o.tipo), 32) : "";
    const caduca = Math.floor(Number(o.caduca) / 1000);
    const armar = () => {
        const meta = [tipo, descripcion, conVendedor ? `Vendedor: <@${o.vendedor}>` : null, `caduca <t:${caduca}:R>`].filter(Boolean);
        return [`### ${emojiPorTipo(o.tipo)} ${nombre} — ${fmtNumero(o.precio)} 🪙`, `-# ${meta.join(" · ")}`].join("\n");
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

/** Cuántos caracteres puede ocupar cada fila de oferta sin pasar de los 4.000 de V2 (contando el resto). */
function presupuestoFilaObjetos({ titulo, fijo = 0, etiquetas, filas }) {
    return Math.max(60, Math.floor((4000 - titulo.length - fijo - etiquetas) / Math.max(1, filas)));
}

function filaNavMercado(pagina, totalPaginas) {
    return fila(
        boton(`mercado_ver_${pagina - 1}`, "◀", ButtonStyle.Secondary, pagina <= 1),
        boton(`mercado_ver_${pagina + 1}`, "▶", ButtonStyle.Secondary, pagina >= totalPaginas),
        boton("mercado_mias", "📋 Mis ofertas", ButtonStyle.Secondary),
    );
}

function filaNavMias(pagina, totalPaginas) {
    return fila(
        boton(`mercado_mias_${pagina - 1}`, "◀", ButtonStyle.Secondary, pagina <= 1),
        boton(`mercado_mias_${pagina + 1}`, "▶", ButtonStyle.Secondary, pagina >= totalPaginas),
        boton("mercado_ver_1", "◀ Mercado", ButtonStyle.Secondary),
    );
}

function botonComprarOferta(o, userId) {
    const propia = String(o.vendedor) === String(userId);
    return boton(
        `mercado_comprar_${o.id}`,
        propia ? "Tu oferta" : "🛒 Comprar",
        propia ? ButtonStyle.Secondary : ButtonStyle.Primary,
        propia,
    );
}

/** 🏷️ Mercado: cabecera dibujada con la página y las ofertas, cada una en su fila con «🛒 Comprar». */
function buildMercado(userId, pagina = 1, aviso = null, { sinDibujo = false } = {}) {
    const pedida = Math.max(1, Number(pagina) || 1);
    let r = mercado.listar({ pagina: pedida, porPagina: MERCADO_POR_PAGINA });
    pagina = paginaValida(pedida, r.paginas, 1);
    if (pagina !== pedida) r = mercado.listar({ pagina, porPagina: MERCADO_POR_PAGINA });
    const total = r.total;
    const totalPaginas = r.paginas;
    const ofertas = r.filas;
    const tituloCabecera = `PÁGINA ${pagina} DE ${totalPaginas}`;
    const detalleCabecera = `${total} ${total === 1 ? "oferta" : "ofertas"} · se pagan con tu 💵 efectivo`;
    const titulo = `## ${tituloCabecera}\n-# ${detalleCabecera}`;
    const cabecera = cabeceraSeccion({ titulo: TITULO_SECCION.mercado, customId: ID_PORTADA });
    const nav = filaNavMercado(pagina, totalPaginas);
    const botonesOferta = ofertas.map((o) => botonComprarOferta(o, userId));
    const etiquetas = contarEtiquetas(botonesOferta) + contarEtiquetas(cabecera) + contarEtiquetas(nav);
    const fijo = (aviso ? String(aviso).length + 2 : 0) + `### ${TITULO_SECCION.mercado}\n-# Sección abierta`.length + 40;
    const presupuesto = presupuestoFilaObjetos({ titulo, fijo, etiquetas, filas: botonesOferta.length });
    const elementos = [cabecera];
    if (!ofertas.length) {
        elementos.push(texto("No hay nada a la venta ahora mismo. Pon algo desde 🎒 Inventario → 🎁 Gestionar."));
    } else {
        ofertas.forEach((o, i) => elementos.push(filaObjeto(textoFilaOferta(o, presupuesto), botonesOferta[i])));
    }
    const imagen = sinDibujo
        ? null
        : metaCabeceraTienda({
              titulo: tituloCabecera,
              detalle: detalleCabecera,
              icono: "mercado",
              prefijo: "tienda-mercado",
              etiqueta: "cabecera del mercado",
              descripcion: "Cabecera del mercado de la tienda",
              sinImagen: () => buildMercado(userId, pagina, aviso, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        bloques: aviso ? [String(aviso)] : [],
        elementos,
        filas: [nav],
        ...(imagen ? { imagen } : {}),
    });
}

/** 📋 Mis ofertas: cada oferta en su fila con «↩️ Retirar», paginadas para no dejar ninguna sin botón. */
function buildMisOfertas(userId, pagina = 1, aviso = null) {
    if (typeof pagina === "string") {
        aviso = pagina;
        pagina = 1;
    }
    const { filas: todas } = mercado.listar({ pagina: 1, porPagina: mercado.MAX_OFERTAS, vendedor: userId });
    const pag = paginaDeLista(todas, pagina, { tamano: MIS_OFERTAS_POR_PAGINA, base: 1 });
    const total = pag.total;
    const totalPaginas = pag.paginas;
    const ofertas = pag.items;
    const detalle = `${total} ${total === 1 ? "oferta" : "ofertas"}${totalPaginas > 1 ? ` · página ${pag.pagina} de ${totalPaginas}` : ""}`;
    const titulo = `## 📋 Mis ofertas\n-# ${detalle}`;
    const nav = filaNavMias(pag.pagina, totalPaginas);
    const botones = ofertas.map((o) => boton(`mercado_retirar_${o.id}_${pag.pagina}`, "↩️ Retirar", ButtonStyle.Secondary));
    const etiquetas = contarEtiquetas(botones) + contarEtiquetas(nav);
    const fijo = (aviso ? String(aviso).length + 2 : 0) + 24;
    const presupuesto = presupuestoFilaObjetos({ titulo, fijo, etiquetas, filas: botones.length });
    const elementos = ofertas.length
        ? ofertas.map((o, i) => filaObjeto(textoFilaOferta(o, presupuesto, { conVendedor: false }), botones[i]))
        : [texto("No tienes ofertas en el mercado.")];
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        bloques: aviso ? [String(aviso)] : [],
        elementos,
        filas: [nav],
    });
}

module.exports = { MERCADO_POR_PAGINA, MIS_OFERTAS_POR_PAGINA, buildMercado, buildMisOfertas, textoFilaOferta };
