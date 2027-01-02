// Pantallas de 🎁 gestionar un objeto de /tienda por filas (#1320): la lista de todos los objetos del inventario
// paginada (para que ninguno quede fuera de regalar o vender), las acciones de un objeto y las confirmaciones de
// regalo y venta a la tienda. Solo construye las pantallas; las reglas están en systems/objetosRegalo,
// systems/tiendaRecompra y systems/mercado, y los botones en perfil/tiendaExtras.
const { ButtonStyle, UserSelectMenuBuilder } = require("discord.js");
const objetos = require("../systems/objetos");
const recompra = require("../systems/tiendaRecompra");
const { fmtNumero } = require("../core/formato");
const { paginaDeLista } = require("./menuPaginado");
const { pantalla } = require("./perfil/pantallaV2");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const { COLOR_TIENDA, filaObjeto } = require("./tiendaComun");
const { textoFilaInventario } = require("./tiendaInventario");

const GESTION_POR_PAGINA = 5; // una fila con un objeto y su botón

const idOtroObjeto = (pagina) => `mercado_gestionar${Number(pagina) > 1 ? `_${pagina}` : ""}`;

function filaNavGestion(pagina, totalPaginas) {
    return fila(
        boton(`mercado_gestionar_${pagina - 1}`, "◀", ButtonStyle.Secondary, pagina <= 1),
        boton(`mercado_gestionar_${pagina + 1}`, "▶", ButtonStyle.Secondary, pagina >= totalPaginas),
        boton("tienda_inv_1", "◀ Inventario", ButtonStyle.Secondary),
    );
}

/** 🎁 Elegir qué objeto del inventario gestionar: todos, en páginas de cinco, cada uno en su fila. */
function buildElegirObjeto(userId, aviso = null, pagina = 1) {
    const lista = objetos.inventarioDe(userId);
    const pag = paginaDeLista(lista, pagina, { tamano: GESTION_POR_PAGINA, base: 1 });
    const total = pag.total;
    const totalPaginas = pag.paginas;
    const objetosPag = pag.items;
    const detalle = `${total} ${total === 1 ? "objeto" : "objetos"}${totalPaginas > 1 ? ` · página ${pag.pagina} de ${totalPaginas}` : ""}`;
    const titulo = `## 🎁 Gestionar un objeto\n-# ${detalle}`;
    const nav = filaNavGestion(pag.pagina, totalPaginas);
    const botones = objetosPag.map((o) => boton(`mercado_gestion_${o.id}_${pag.pagina}`, "Elegir ▸", ButtonStyle.Secondary));
    const etiquetas = contarEtiquetas(botones) + contarEtiquetas(nav);
    const fijo = (aviso ? String(aviso).length + 2 : 0) + 24;
    const presupuesto = Math.max(60, Math.floor((4000 - titulo.length - fijo - etiquetas) / Math.max(1, botones.length)));
    const elementos = objetosPag.length
        ? objetosPag.map((o, i) => filaObjeto(textoFilaInventario(o, presupuesto), botones[i]))
        : [texto("No tienes objetos.")];
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        bloques: aviso ? [String(aviso)] : [],
        elementos,
        filas: [nav],
    });
}

/** Lo que se puede hacer con un objeto concreto: regalar, vender a la tienda o poner en el mercado. */
function buildAccionesObjeto(guildId, userId, objeto, aviso = null, pagina = 1) {
    const monedas = recompra.precioDeRecompra(guildId, objeto.id);
    const venta = monedas === null ? "no disponible (no está a la venta o la tienda no recompra)" : `**${fmtNumero(monedas)}** 🪙`;
    const cuerpo =
        `${objeto.descripcion || "Sin descripción"}\n\n` +
        "🎁 **Regalar**: pasa a otra persona, sin cobrar.\n" +
        `💰 **Vender a la tienda**: ${venta}.\n` +
        "🏷️ **Mercado**: lo pones a un precio y lo compra otra persona (caduca a los 7 días).";
    const titulo = `## 🎁 ${String(objeto.nombre ?? "").slice(0, 240)}`;
    return pantalla({
        color: COLOR_TIENDA,
        titulo,
        bloques: aviso ? [String(aviso), cuerpo] : [cuerpo],
        filas: [
            fila(
                boton(`mercado_regalar_${objeto.id}`, "🎁 Regalar", ButtonStyle.Primary),
                boton(`mercado_vender_${objeto.id}`, "💰 Vender a la tienda", ButtonStyle.Secondary, monedas === null),
                boton(`mercado_poner_${objeto.id}`, "🏷️ Poner en el mercado", ButtonStyle.Secondary),
            ),
            fila(boton(idOtroObjeto(pagina), "◀ Otro objeto", ButtonStyle.Secondary)),
        ],
    });
}

function buildElegirDestinatario(objeto) {
    return pantalla({
        color: COLOR_TIENDA,
        titulo: `## 🎁 Regalar ${String(objeto.nombre ?? "").slice(0, 200)}`,
        bloques: ["¿A quién se lo regalas?"],
        filas: [
            fila(
                new UserSelectMenuBuilder()
                    .setCustomId(`mercado_regalo_a_${objeto.id}`)
                    .setPlaceholder("Elige a una persona")
                    .setMaxValues(1),
            ),
            fila(boton("mercado_gestionar", "Cancelar")),
        ],
    });
}

function buildConfirmarRegalo(objeto, destinoId) {
    return pantalla({
        color: COLOR_TIENDA,
        titulo: "## ¿Confirmar regalo?",
        bloques: [`Vas a regalar **${objeto.nombre}** a <@${destinoId}>. No se paga nada y no se puede deshacer.`],
        filas: [
            fila(
                boton(`mercado_regalo_ok_${objeto.id}_${destinoId}`, "✅ Regalar", ButtonStyle.Success),
                boton("mercado_gestionar", "Cancelar"),
            ),
        ],
    });
}

function buildConfirmarVenta(objeto, monedas) {
    return pantalla({
        color: COLOR_TIENDA,
        titulo: "## ¿Vender a la tienda?",
        bloques: [`Vendes una unidad de **${objeto.nombre}** por **${fmtNumero(monedas)}** 🪙 al efectivo.`],
        filas: [fila(boton(`mercado_vender_ok_${objeto.id}`, "✅ Vender", ButtonStyle.Success), boton("mercado_gestionar", "Cancelar"))],
    });
}

module.exports = {
    GESTION_POR_PAGINA,
    buildElegirObjeto,
    buildAccionesObjeto,
    buildElegirDestinatario,
    buildConfirmarRegalo,
    buildConfirmarVenta,
};
