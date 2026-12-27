// Lo común de la mesa de blackjack: las partidas en curso, cerrar una, cobrar una apuesta extra (doblar, separar),
// liquidar un blackjack natural y encolar las interacciones de cada jugador para que no se pisen.
// Lo usan juegos/casino/blackjack y juegos/casino/blackjackSplit.
const { MessageFlags } = require("discord.js");
const activeGames = require("../../systems/activeGames");
const { cobrarExtraBJ, cobrarNatural } = require("../../systems/blackjackCobros");
const { ERROR_RESULTADO, embedNatural, filaFin } = require("./blackjackVista");
const dibujoMesa = require("./blackjackDibujo");
const { responderConMesa } = require("./blackjackRespuesta");

// Partidas en curso: userId -> estado. El dinero apostado se registra además en
// activeGames para poder devolverlo si el bot se reinicia a mitad de partida.
const partidasBJ = {};
const colas = new Map();

/** Ejecuta `tarea` después de lo que ya esté haciendo ese jugador (pulsaciones seguidas, dibujos asíncronos). */
function encolar(userId, tarea) {
    const anterior = colas.get(userId) || Promise.resolve();
    const siguiente = anterior.then(tarea, tarea);
    const cola = siguiente.then(
        () => {},
        () => {},
    );
    colas.set(userId, cola);
    cola.then(() => {
        if (colas.get(userId) === cola) colas.delete(userId);
    });
    return siguiente;
}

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
async function responderNatural(interaction, state, tipo, { editar = false, nota = "" } = {}) {
    const userId = interaction.user.id;
    const { exito, cobro } = cobrarNatural(userId, interaction.guildId, state, tipo);
    const embed = embedNatural(tipo, state, cobro);
    if (nota) embed.addFields({ name: "🛡️ Seguro", value: nota });
    // Si el cobro falla, la partida termina igual: si no, el jugador queda bloqueado con una mano en memoria.
    if (!exito) {
        terminarPartida(userId);
        await interaction.reply({ content: ERROR_RESULTADO, flags: MessageFlags.Ephemeral });
        return;
    }
    // Se cierra antes de dibujar y responder: otra pulsación seguida ya encuentra la partida terminada.
    terminarPartida(userId);
    await responderConMesa(interaction, editar ? "update" : "reply", {
        payload: { embeds: [embed], components: [filaFin(state)] },
        vista: dibujoMesa.vistaNatural(state, tipo),
    });
}

module.exports = { partidasBJ, terminarPartida, cobrarExtra, responderNatural, encolar };
