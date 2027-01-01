// Pantallas a las que se vuelve después de "💵 Sacar del banco" (el customId del botón que las pinta).
const tienda = require("../systems/tienda");
const guildSettings = require("../systems/guildSettings");
const panelCasino = require("../paneles/casino");
const panelTienda = require("../paneles/tienda");
const panelCripto = require("../paneles/cripto");
const { aV2 } = require("../paneles/v2");
const { economiaPropia } = require("./dineroComun");

async function repintar(volver, interaction) {
    const userId = interaction.user.id;
    if (volver.startsWith("casino_pick_ruleta_")) {
        const [tipo, valor] = volver.replace("casino_pick_ruleta_", "").split("_");
        return panelCasino.buildPickMontoRuleta(userId, tipo, valor);
    }
    if (volver.startsWith("casino_pick_")) return panelCasino.buildPickApuesta(userId, volver.replace("casino_pick_", ""));
    if (volver.startsWith("tienda_confirmar_")) {
        const item = tienda.itemTienda(parseInt(volver.replace("tienda_confirmar_", ""), 10));
        const cfg = guildSettings.getSettings(interaction.guildId).tienda;
        if (item) return aV2(panelTienda.buildConfirmacion(item, tienda.saldoDe(userId), cfg, userId));
    }
    if (volver.startsWith("cripto_")) return panelCripto.repintar(volver, userId, interaction.guildId);
    return economiaPropia(interaction);
}

module.exports = { repintar };
