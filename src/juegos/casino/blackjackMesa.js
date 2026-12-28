// Lo común de la mesa de blackjack: las partidas en curso, cerrar una, cobrar una apuesta extra (doblar, separar),
// liquidar un blackjack natural y encolar las interacciones de cada jugador para que no se pisen.
// Lo usan juegos/casino/blackjack y juegos/casino/blackjackSplit.
const { MessageFlags } = require("discord.js");
const activeGames = require("../../systems/activeGames");
const { cobrarExtraBJ, cobrarNatural } = require("../../systems/blackjackCobros");
const { ERROR_RESULTADO, embedNatural, textoNatural, filaFin } = require("./blackjackVista");
const dibujoMesa = require("./blackjackDibujo");
const { responderConMesa } = require("./blackjackRespuesta");
const { avisoPrivado } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");
const { encolar } = require("./cola");

const log = createLogger("Blackjack");

// Partidas en curso: userId -> estado. El dinero apostado se registra además en
// activeGames para poder devolverlo si el bot se reinicia a mitad de partida.
const partidasBJ = {};

function terminarPartida(userId) {
    delete partidasBJ[userId];
    activeGames.cerrar(userId, "blackjack");
}

// Cobra la apuesta extra de doblar o separar (parte de la misma jugada: sin mínimo ni cooldown).
async function cobrarExtra(interaction, state) {
    const resultado = cobrarExtraBJ(interaction.user.id, interaction.guildId, state.apuesta);
    if (!resultado.exito) {
        await interaction.reply({ content: resultado.mensaje, flags: MessageFlags.Ephemeral });
        return false;
    }
    state.negro = (state.negro || 0) + (resultado.negro || 0);
    return true;
}

// Blackjack natural al repartir (o al decidir el seguro): se liquida y se responde en el acto. `editar`: se responde sobre el
// mensaje de la partida (un botón) en vez de con uno nuevo; `nota` es lo que se añade (el seguro).
async function responderNatural(interaction, state, tipo, { editar = false, nota = "", metodo, diferido = false } = {}) {
    const userId = interaction.user.id;
    const { exito, cobro } = cobrarNatural(userId, interaction.guildId, state, tipo);
    const embed = embedNatural(tipo, state, cobro);
    if (nota) embed.addFields({ name: "🛡️ Seguro", value: nota });
    // Si el cobro falla, la partida termina igual: si no, el jugador queda bloqueado con una mano en memoria.
    if (!exito) {
        terminarPartida(userId);
        if (metodo === "editReply") return interaction.editReply({ content: ERROR_RESULTADO });
        return interaction.reply({ content: ERROR_RESULTADO, flags: MessageFlags.Ephemeral });
    }
    // Se cierra antes de dibujar y responder: otra pulsación seguida ya encuentra la partida terminada.
    terminarPartida(userId);
    const respuesta = await responderConMesa(interaction, metodo || (editar ? "update" : "reply"), {
        payload: { embeds: [embed], components: [filaFin(state)] },
        vista: dibujoMesa.vistaNatural(state, tipo),
    });
    if (respuesta !== null && respuesta !== false) return respuesta;
    // La mano ya está cobrada y cerrada: si tampoco se pudo enseñar la mesa, se avisa en privado de cómo ha quedado (#1060).
    await avisoPrivado(interaction, textoNatural(tipo, state, cobro, nota), {
        diferido,
        metodo: diferido ? "deferReply" : "reply",
        log,
    });
    return true;
}

module.exports = { partidasBJ, terminarPartida, cobrarExtra, responderNatural, encolar };
