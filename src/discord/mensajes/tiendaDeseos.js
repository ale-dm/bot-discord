// El DM de la lista de deseos de la tienda (#404, en Components V2 desde #1321): un objeto que sigues vuelve a tener
// stock o ha bajado de precio.
const { contenedor, texto, v2 } = require("../../paneles/v2Comun");
const { fmtNumero, recortar } = require("../../core/formato");

const COLOR_DESEOS = 0xf1c40f;

/** El payload V2 del aviso: lo mismo que el embed de antes, sin content ni embeds. */
function mensajeDeseo(item, motivo) {
    const precio = item.enOferta
        ? `~~${fmtNumero(item.precioLista)}~~ **${fmtNumero(item.precio)}** 🪙 (🏷️ -${item.descuento} %)`
        : `**${fmtNumero(item.precio)}** 🪙`;
    const titulo = motivo === "stock" ? "⭐ ¡Ya hay stock de lo que seguías!" : "⭐ ¡Ha bajado de precio lo que seguías!";
    const nombre = recortar(String(item.nombre ?? "Objeto"), 200);
    const caja = contenedor(COLOR_DESEOS);
    caja.addTextDisplayComponents(texto(`## ${titulo}\n**${nombre}** — ${precio}\nCómpralo en \`/tienda\`.`));
    return v2(caja);
}

module.exports = { mensajeDeseo };
