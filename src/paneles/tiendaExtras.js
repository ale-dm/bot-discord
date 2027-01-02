// Pantallas extra de /tienda: la pestaña ⭐ lista de deseos (#1321) y la fachada de las pantallas de mercado y de
// gestionar objetos, que viven en tiendaMercado.js y tiendaGestion.js. Solo construyen las pantallas; los botones
// (mercado_*) los atiende src/perfil/tiendaExtras.
const { ButtonStyle } = require("discord.js");
const deseos = require("../systems/tiendaDeseos");
const { fmtNumero, recortar } = require("../core/formato");
const { paginaDeLista } = require("./menuPaginado");
const { cabeceraSeccion } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const { ID_PORTADA, COLOR_TIENDA, TITULO_SECCION, filaObjeto, emojiPorTipo } = require("./tiendaComun");
const { buildMercado, buildMisOfertas } = require("./tiendaMercado");
const {
    buildElegirObjeto,
    buildAccionesObjeto,
    buildElegirDestinatario,
    buildConfirmarRegalo,
    buildConfirmarVenta,
} = require("./tiendaGestion");

const DESEOS_POR_PAGINA = 5; // una fila con un deseo y su botón de quitar

/** El texto de la fila de un deseo: nombre, precio y si está agotado. */
function textoFilaDeseo(item, max = 340) {
    let nombre = String(item.nombre ?? "");
    const agotado = item.stock !== null && item.stock !== undefined && item.stock <= 0;
    const meta = [item.tipo ? String(item.tipo) : null, agotado ? "❌ agotado" : null].filter(Boolean);
    const armar = () => {
        const lineas = [`### ${emojiPorTipo(item.tipo)} ${nombre} — ${fmtNumero(item.precio)} 🪙`];
        if (meta.length) lineas.push(`-# ${meta.join(" · ")}`);
        return lineas.join("\n");
    };
    const salida = armar();
    if (salida.length <= max) return salida;
    if (nombre.length > 12) nombre = recortar(nombre, Math.max(12, nombre.length - (salida.length - max)));
    return recortar(armar(), max);
}

function filaNavDeseos(pagina, totalPaginas) {
    return fila(
        boton(`mercado_deseos_${pagina - 1}`, "◀", ButtonStyle.Secondary, pagina <= 1),
        boton(`mercado_deseos_${pagina + 1}`, "▶", ButtonStyle.Secondary, pagina >= totalPaginas),
    );
}

/** ⭐ Mis deseos: cada deseo en su fila con su botón de quitar, paginado para que todos tengan botón. */
function buildDeseos(userId, pagina = 1, aviso = null) {
    if (typeof pagina === "string") {
        aviso = pagina;
        pagina = 1;
    }
    const lista = deseos.lista(userId);
    const pag = paginaDeLista(lista, pagina, { tamano: DESEOS_POR_PAGINA, base: 1 });
    const total = pag.total;
    const totalPaginas = pag.paginas;
    const detalle = `Sigues ${total} de ${deseos.LIMITE}${totalPaginas > 1 ? ` · página ${pag.pagina} de ${totalPaginas}` : ""}`;
    const titulo = `## ${detalle}`;
    const pie = "-# Te aviso por DM cuando uno agotado vuelve a tener stock o baja de precio.";
    const cabecera = cabeceraSeccion({ titulo: TITULO_SECCION.deseos, customId: ID_PORTADA });
    const nav = filaNavDeseos(pag.pagina, totalPaginas);
    const botones = pag.items.map((item) =>
        boton(`mercado_deseo_quitar_${item.tiendaId}_${pag.pagina}`, "✖ Quitar", ButtonStyle.Secondary),
    );
    const etiquetas = contarEtiquetas(botones) + contarEtiquetas(cabecera) + contarEtiquetas(nav);
    const fijo = (aviso ? String(aviso).length + 2 : 0) + pie.length + `### ${TITULO_SECCION.deseos}\n-# Sección abierta`.length + 40;
    const presupuesto = Math.max(60, Math.floor((4000 - titulo.length - fijo - etiquetas) / Math.max(1, botones.length)));
    const elementos = [cabecera];
    if (!pag.items.length) {
        elementos.push(texto("No sigues ningún objeto. Pulsa ⭐ al confirmar una compra para seguirlo."));
    } else {
        pag.items.forEach((item, i) => elementos.push(filaObjeto(textoFilaDeseo(item, presupuesto), botones[i])));
    }
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        bloques: aviso ? [String(aviso)] : [],
        elementos,
        pie,
        filas: [nav],
    });
}

module.exports = {
    DESEOS_POR_PAGINA,
    buildElegirObjeto,
    buildAccionesObjeto,
    buildElegirDestinatario,
    buildConfirmarRegalo,
    buildConfirmarVenta,
    buildMercado,
    buildMisOfertas,
    buildDeseos,
};
