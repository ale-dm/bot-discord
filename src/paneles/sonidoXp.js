// ✨ Da la XP de un sonido y pinta las subidas de nivel (anuncio y roles). Nunca estorba al sonido: los fallos van al log.
const sistema = require("../systems/sonidos/xp");
const { procesarResultadoXp } = require("../discord/envios/xp");
const { createLogger } = require("../core/logger");

const log = createLogger("Sonidos");

async function premiarSonido(interaction, opciones) {
    try {
        for (const { member, resultado } of await sistema.premiar(interaction.guild, interaction.member, opciones)) {
            await procesarResultadoXp(interaction.guild, member, resultado);
        }
    } catch (e) {
        log.warn(`No pude dar la XP de un sonido: ${e.message}`);
    }
}

module.exports = { premiarSonido };
