// 🎬 Acciones de los botones y modales del panel /voz (#965): un envoltorio pequeño sobre las piezas del panel.
const publicarSonidos = require("../../panelSonidos/publicar");
const { modalDecir, decir } = require("./formularios");
const { pantallaCola, saltar } = require("./cola");

const abrirDecir = (interaction, deps = {}) => interaction.showModal(modalDecir(interaction.guildId, deps));
const abrirCola = (interaction, deps = {}) => interaction.reply(pantallaCola(interaction.guildId, deps));
const abrirSonidos = (interaction, deps = {}) => (deps.publicarSonidos || publicarSonidos.publicar)(interaction);
const enviarDecir = (interaction, deps = {}) => decir(interaction, deps);
const saltarLectura = (interaction, id, deps = {}) => saltar(interaction, id, deps);

module.exports = { abrirDecir, abrirCola, abrirSonidos, enviarDecir, saltarLectura };
