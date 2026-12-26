// 🎬 Acciones de los botones y modales del panel /voz (#965): un envoltorio pequeño sobre las piezas del panel.
const publicarSonidos = require("../../panelSonidos/publicar");
const guildSettings = require("../../systems/guildSettings");
const { efimero } = require("../../discord/respuestas");
const { modalDecir, decir } = require("./formularios");
const { pantallaCola, saltar } = require("./cola");

const abrirDecir = (interaction, deps = {}) => interaction.showModal(modalDecir(interaction.guildId, deps));
const abrirCola = (interaction, deps = {}) => interaction.reply(pantallaCola(interaction.guildId, deps));

function abrirSonidos(interaction, deps = {}) {
    const acl = (deps.guildSettings || guildSettings).isCommandAllowed(interaction, "sonidos");
    if (!acl.ok) return interaction.reply(efimero(acl.message || "⛔ Acción no permitida aquí."));
    return (deps.publicarSonidos || publicarSonidos.publicar)(interaction);
}

const enviarDecir = (interaction, deps = {}) => decir(interaction, deps);
const saltarLectura = (interaction, id, deps = {}) => saltar(interaction, id, deps);

module.exports = { abrirDecir, abrirCola, abrirSonidos, enviarDecir, saltarLectura };
