// Portada de /tienda por secciones (#1316): cabecera dibujada, una fila por sección con su resumen y su botón
// «Abrir ▸», y «🎟️ Canjear código». Los datos son de quien abre el panel; los botones de cada sección llevan a su
// pantalla y «◀ Secciones» vuelve aquí. Las secciones abiertas viven en tienda.js y tiendaExtras.js.
const { ButtonStyle } = require("discord.js");
const objetos = require("../systems/objetos");
const tienda = require("../systems/tienda");
const mercado = require("../systems/mercado");
const deseos = require("../systems/tiendaDeseos");
const { fmtNumero } = require("../core/formato");
const { indiceSecciones } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, fila } = require("./v2Comun");
const dibujo = require("./tiendaDibujo");
const { IDS_SECCION, TITULO_SECCION } = require("./tiendaComun");

const COLOR_TIENDA = 0xe3bd68;
const ORDEN = ["catalogo", "inventario", "mercado", "compras", "deseos"];
const TITULO_IMAGEN = "TIENDA DEL SERVIDOR";
const DETALLE_IMAGEN = "Compra, vende y gestiona tus objetos";

function resumenCatalogo() {
    const items = tienda.itemsTienda();
    if (!items.length) return "Vacía de momento.";
    const ofertas = items.filter((i) => i.enOferta).length;
    const agotados = items.filter((i) => i.stock !== null && i.stock <= 0).length;
    const partes = [`${items.length} ${items.length === 1 ? "objeto" : "objetos"}`];
    if (ofertas) partes.push(`${ofertas} en oferta`);
    if (agotados) partes.push(`${agotados} ${agotados === 1 ? "agotado" : "agotados"}`);
    return partes.join(" · ");
}

function resumenInventario(userId) {
    const lista = objetos.inventarioDe(userId);
    if (!lista.length) return "No tienes objetos todavía.";
    const total = lista.reduce((a, o) => a + o.cantidad, 0);
    const usables = lista.filter(objetos.esUsable).length;
    const partes = [`${total} ${total === 1 ? "objeto" : "objetos"}`];
    if (usables) partes.push(`${usables} ${usables === 1 ? "se puede usar" : "se pueden usar"}`);
    return partes.join(" · ");
}

function resumenMercado(userId) {
    const total = mercado.listar({ pagina: 1, porPagina: 1 }).total;
    if (!total) return "No hay nada a la venta.";
    const mias = mercado.listar({ pagina: 1, porPagina: 1, vendedor: userId }).total;
    const otros = Math.max(0, total - mias);
    const partes = [];
    if (otros) partes.push(`${otros} ${otros === 1 ? "oferta" : "ofertas"} de otros jugadores`);
    if (mias) partes.push(`${mias} ${mias === 1 ? "tuya" : "tuyas"}`);
    return partes.join(" · ") || "No hay nada a la venta.";
}

function resumenCompras(userId) {
    const historial = tienda.historialCompras(userId);
    if (!historial.length) return "No tienes compras todavía.";
    const gastado = historial.reduce((acc, h) => acc - h.cantidad, 0);
    const n = historial.length;
    return `${n} ${n === 1 ? "compra" : "compras"} · ${fmtNumero(gastado)} 🪙 ${n === 1 ? "gastado" : "gastados"}`;
}

function resumenDeseos(userId) {
    const lista = deseos.lista(userId);
    if (!lista.length) return "No sigues ningún objeto.";
    return `Sigues ${lista.length} ${lista.length === 1 ? "objeto" : "objetos"} · te aviso por DM`;
}

function resumenesDe(userId) {
    return {
        catalogo: resumenCatalogo(),
        inventario: resumenInventario(userId),
        mercado: resumenMercado(userId),
        compras: resumenCompras(userId),
        deseos: resumenDeseos(userId),
    };
}

function textoGremio(guildName) {
    if (!guildName) return "";
    return `\n-# ${String(guildName)
        .replace(/[*_`~|\\]/g, "\\$&")
        .slice(0, 100)}`;
}

/** Datos de la cabecera dibujada: título, detalle, icono y nombre del servidor. */
function datosCabecera(guildName) {
    return { titulo: TITULO_IMAGEN, detalle: DETALLE_IMAGEN, gremio: guildName || "", icono: "tienda" };
}

/** La meta de imagen de la portada, con el respaldo sin imagen si el dibujo falla. */
function metaPortada(userId, guildName) {
    const datos = datosCabecera(guildName);
    return {
        tipo: "imagen",
        etiqueta: "cabecera de la tienda",
        prefijo: "tienda-portada",
        descripcion: "Cabecera de la tienda del servidor",
        datos,
        dibujo: datos,
        png: (dibujoDatos) => dibujo.renderizarCabecera(dibujoDatos),
        sinImagen: () => buildPortada(userId, { guildName, sinDibujo: true }),
    };
}

/** Portada de /tienda: cabecera dibujada (o su texto si no hay dibujo) y las cinco secciones. */
function buildPortada(userId, { guildName = "", sinDibujo = false } = {}) {
    const resumenes = resumenesDe(userId);
    const entradas = ORDEN.map((id) => ({ id, titulo: TITULO_SECCION[id], resumen: resumenes[id] }));
    const elementos = indiceSecciones({
        titulo: "🗂️ Secciones",
        intro: "Elige qué parte de la tienda quieres ver.",
        entradas,
        customIdDe: (entrada) => IDS_SECCION[entrada.id],
    });
    const titulo = `## 🛒 Tienda del Servidor\n${DETALLE_IMAGEN}${textoGremio(guildName)}`;
    const imagen = sinDibujo ? null : metaPortada(userId, guildName);
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        elementos,
        filas: [fila(boton("mercado_canjear", "🎟️ Canjear código", ButtonStyle.Secondary))],
        ...(imagen ? { imagen } : {}),
    });
}

module.exports = { buildPortada, datosCabecera, resumenesDe };
