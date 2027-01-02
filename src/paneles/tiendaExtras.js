// Pantallas extra de /tienda: la pestaña ⭐ lista de deseos (se rehará en #1321) y la fachada de las pantallas de
// mercado y de gestionar objetos, que viven en tiendaMercado.js y tiendaGestion.js. Solo construyen las pantallas;
// los botones (mercado_*) los atiende src/perfil/tiendaExtras.
const { EmbedBuilder, StringSelectMenuBuilder } = require("discord.js");
const deseos = require("../systems/tiendaDeseos");
const { fmtNumero } = require("../core/formato");
const { TITULO_SECCION, conCabeceraSeccion } = require("./tiendaComun");
const { fila } = require("./v2Comun");
const { buildMercado, buildMisOfertas } = require("./tiendaMercado");
const {
    buildElegirObjeto,
    buildAccionesObjeto,
    buildElegirDestinatario,
    buildConfirmarRegalo,
    buildConfirmarVenta,
} = require("./tiendaGestion");

/** ⭐ Los objetos de la tienda que sigue alguien, con un menú para dejar de seguir. */
function buildDeseos(userId, aviso = null) {
    const lista = deseos.lista(userId);
    const embed = new EmbedBuilder()
        .setDescription(
            (
                (aviso ? `${aviso}\n\n` : "") +
                (lista.length
                    ? lista
                          .map(
                              (i) =>
                                  `• **${i.nombre}** — ${fmtNumero(i.precio)} 🪙${i.stock !== null && i.stock <= 0 ? " · ❌ agotado" : ""}`,
                          )
                          .join("\n")
                    : "No sigues ningún objeto. Pulsa ⭐ al confirmar una compra para seguirlo.") +
                "\n\nTe aviso por DM cuando uno agotado vuelve a tener stock o baja de precio."
            ).slice(0, 4096),
        )
        .setFooter({ text: `Sigues ${lista.length} de ${deseos.LIMITE}` })
        .setColor(0xf1c40f);
    const filasUi = [];
    if (lista.length) {
        filasUi.push(
            fila(
                new StringSelectMenuBuilder()
                    .setCustomId("mercado_deseo_quitar_sel")
                    .setPlaceholder("Dejar de seguir")
                    .addOptions(lista.map((i) => ({ label: i.nombre.slice(0, 100), value: String(i.tiendaId) }))),
            ),
        );
    }
    return conCabeceraSeccion({ content: "", embeds: [embed], components: filasUi }, TITULO_SECCION.deseos);
}

module.exports = {
    buildElegirObjeto,
    buildAccionesObjeto,
    buildElegirDestinatario,
    buildConfirmarRegalo,
    buildConfirmarVenta,
    buildMercado,
    buildMisOfertas,
    buildDeseos,
};
