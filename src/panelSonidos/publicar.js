// 🔊 Publica el panel nuevo en el canal y lo deja registrado como el panel de ese canal (#891).
const { pantallaPanel } = require("./panel");
const { VISTA_POR_DEFECTO } = require("./constantes");
const repintado = require("./repintado");

async function publicar(interaction) {
    await interaction.reply(pantallaPanel(interaction.guildId, VISTA_POR_DEFECTO));
    await repintado.publicado(interaction);
}

module.exports = { publicar };
