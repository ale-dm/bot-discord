// Cobros de blackjack (DT-16): pagar una mano según cómo acabó, y cobrar lo que cuesta doblar o separar.
// Las reglas de cada jugada están en ./blackjack; aquí solo el dinero.
const bj = require("./blackjack");
const activeGames = require("./activeGames");
const { descontarExtra, procesarGanancia, procesarPerdida, procesarSeguro, applyRtp } = require("./casinoTransactions");

/** `negro`: la parte de la apuesta que se pagó con dinero negro; en un empate vuelve al negro. */
function liquidarMano(userId, guildId, apuesta, resultado, { blackjack = false, descripcion, detalle, negro = 0 }) {
    if (resultado === "gana") {
        const cobro = applyRtp(guildId, "blackjack", apuesta, bj.cobroGanador(apuesta, blackjack));
        return { exito: procesarGanancia(userId, "blackjack", apuesta, cobro, descripcion(cobro), detalle), cobro };
    }
    if (resultado === "empate") {
        return { exito: procesarGanancia(userId, "blackjack", apuesta, apuesta, descripcion(apuesta), detalle, negro), cobro: apuesta };
    }
    return { exito: procesarPerdida(userId, "blackjack", apuesta, descripcion(0), detalle), cobro: 0 };
}

/** Blackjack natural al repartir: el natural paga, empatan dos naturales, o el crupier con natural gana. Devuelve { exito, cobro }. */
function cobrarNatural(userId, guildId, state, tipo) {
    const { apuesta, userHand, botHand } = state;
    const detalle = { tipo, userHand, botHand };
    if (tipo === "empate_blackjack") {
        return {
            exito: procesarGanancia(
                userId,
                "blackjack",
                apuesta,
                apuesta,
                "Blackjack: empate de blackjacks naturales",
                detalle,
                state.negro,
            ),
            cobro: apuesta,
        };
    }
    if (tipo === "blackjack") {
        return liquidarMano(userId, guildId, apuesta, "gana", {
            blackjack: true,
            descripcion: (cobro) => `Blackjack: blackjack natural (+${cobro - apuesta})`,
            detalle,
        });
    }
    return { exito: procesarPerdida(userId, "blackjack", apuesta, "Blackjack: crupier tiene blackjack natural", detalle), cobro: 0 };
}

/** Pasarse pidiendo carta: se pierde la apuesta en el acto. */
function cobrarPasada(userId, state) {
    return procesarPerdida(userId, "blackjack", state.apuesta, "Blackjack: se pasó pidiendo carta", {
        tipo: "derrota_bust",
        userHand: state.userHand,
        botHand: state.botHand,
    });
}

/** Rendirse (#337): se devuelve la mitad de la apuesta; el resto se pierde. En las partidas queda como «rendido», no como una derrota completa. */
function cobrarRendicion(userId, state, devuelto) {
    const detalle = { tipo: "rendido", guildId: state.guildId, userHand: state.userHand, botHand: state.botHand };
    return procesarGanancia(userId, "blackjack", state.apuesta, devuelto, "Blackjack: rendido (recupera la mitad)", detalle, state.negro);
}

/** Cobra el seguro (#333) como dinero en juego; devuelve { exito, negro } o el error del cobro. */
function cobrarSeguro(userId, guildId, state) {
    const coste = bj.costeSeguro(state);
    const resultado = descontarExtra(userId, coste, guildId);
    if (!resultado.exito) return resultado;
    activeGames.sumarApuesta(userId, "blackjack", coste, resultado.negro);
    state.negro = (state.negro || 0) + (resultado.negro || 0);
    return { exito: true, negro: resultado.negro };
}

/** Partida abandonada (más de 15 min sin tocar): lo que hay en juego se pierde. */
function cobrarAbandono(userId, state) {
    return procesarPerdida(userId, "blackjack", bj.totalApostado(state), "Blackjack: partida abandonada", {
        tipo: "abandono",
        guildId: state.guildId,
        userHand: state.split ? state.hands : state.userHand,
        botHand: state.botHand,
    });
}

/** Liquida una mano de un split (la número `n`) según cómo ha acabado. Devuelve { exito, cobro }. */
function liquidarManoSplit(userId, guildId, state, mano, n, botVal) {
    const { apuesta } = state;
    const detalle = { mano: n, userHand: mano.cartas, botHand: state.botHand };
    if (mano.resultado === "pasada") {
        return liquidarMano(userId, guildId, apuesta, "pierde", {
            descripcion: () => `Blackjack split: mano ${n} se pasó`,
            detalle: { tipo: "derrota_bust_split", ...detalle },
        });
    }
    if (mano.resultado === "gana") {
        const crupierPasado = botVal > 21;
        return liquidarMano(userId, guildId, apuesta, "gana", {
            blackjack: mano.blackjack,
            descripcion: () => `Blackjack split: mano ${n} ganó${crupierPasado ? " (crupier se pasó)" : ""}`,
            detalle: { tipo: mano.blackjack ? "blackjack_split" : "victoria_split", ...detalle },
        });
    }
    if (mano.resultado === "empate") {
        // Si empatan las dos, el dinero negro se reparte entre ellas sin devolverlo dos veces.
        const negro = Math.min(state.negro || 0, apuesta);
        state.negro = (state.negro || 0) - negro;
        return liquidarMano(userId, guildId, apuesta, "empate", {
            descripcion: () => `Blackjack split: mano ${n} empató`,
            detalle: { tipo: "empate_split", ...detalle },
            negro,
        });
    }
    return liquidarMano(userId, guildId, apuesta, "pierde", {
        descripcion: () => `Blackjack split: mano ${n} perdió`,
        detalle: { tipo: "derrota_split", ...detalle },
    });
}

/** Descuenta lo que cuesta doblar o separar. Devuelve { exito, negro } o, si no hay saldo, { exito, mensaje }. */
function cobrarExtraBJ(userId, guildId, apuesta) {
    const resultado = descontarExtra(userId, apuesta, guildId);
    if (!resultado.exito) return resultado;
    activeGames.sumarApuesta(userId, "blackjack", apuesta, resultado.negro);
    return { exito: true, negro: resultado.negro };
}

module.exports = {
    liquidarMano,
    cobrarNatural,
    cobrarPasada,
    cobrarAbandono,
    cobrarRendicion,
    cobrarSeguro,
    liquidarSeguro: procesarSeguro,
    liquidarManoSplit,
    cobrarExtraBJ,
};
