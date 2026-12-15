// 🧓 Ids clásicos de /sonidos en paneles ya publicados (#891): sonido_play suena, sonido_publicar publica el panel
// nuevo y el resto avisa en privado de que el panel es antiguo.
const sonidos = require("../systems/sonidos");
const { efimero } = require("../discord/respuestas");
const acciones = require("./acciones");
const { publicar } = require("./publicar");
const { PANEL_ANTIGUO } = require("./constantes");

const PLAY = /^sonido_play_(\d+)$/;

async function manejar(interaction) {
    const id = String(interaction.customId ?? "");
    if (id === "sonido_publicar") return publicar(interaction);
    const play = PLAY.exec(id);
    if (play) {
        const sonido = sonidos.obtener(interaction.guildId, play[1]);
        if (!sonido) return interaction.reply(efimero("Ese sonido ya no existe."));
        return acciones.pedirSonido(interaction, sonido);
    }
    return interaction.reply(efimero(PANEL_ANTIGUO));
}

module.exports = { manejar };
