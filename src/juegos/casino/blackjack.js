// /blackjack: cobra y paga, y lleva el flujo de la partida. Las reglas de cada jugada están en systems/blackjack;
// los textos, embeds y botones, en ./blackjackVista; separar, en ./blackjackSplit, y lo común de la mesa, en ./blackjackMesa.
const { EmbedBuilder, MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario, descontarApuesta } = require("../../systems/casinoTransactions");
const activeGames = require("../../systems/activeGames");
const { hayPartidaEnCurso } = require("./partidaEnCurso");
const bj = require("../../systems/blackjack");
const { textoConsejo } = require("../../systems/blackjackEstrategia");
const {
    liquidarMano,
    cobrarPasada,
    cobrarAbandono,
    cobrarRendicion,
    cobrarSeguro,
    liquidarSeguro,
} = require("../../systems/blackjackCobros");
const casino = require("../../paneles/casino");
const { createLogger } = require("../../core/logger");
const {
    COLOR,
    ERROR_RESULTADO,
    cartas,
    filaFin,
    TEXTO_RESULTADO,
    embedAyuda,
    filasJuego,
    embedJugando,
    embedSeguro,
    filaSeguro,
    lineaSaldo,
} = require("./blackjackVista");
const { partidasBJ, terminarPartida, cobrarExtra, responderNatural, encolar } = require("./blackjackMesa");
const { botonSeparar, botonSplit } = require("./blackjackSplit");
const dibujoMesa = require("./blackjackDibujo");
const { responderConMesa } = require("./blackjackRespuesta");
const { responderInicio } = require("./respuesta");
const { avisoPrivado } = require("../../discord/respuestas");
const { lineaFrase } = require("./frases");

const log = createLogger("Blackjack");
const PROPIA = "⛔ Solo quien abrió esta partida puede interactuar.";

// Una partida sin tocar durante más de 15 min ya no se puede seguir jugando (los botones
// de Discord caducan), así que se liquida como perdida, igual que dejar la mesa en un casino.
function abandonarPartida(userId, state) {
    log.info(`Partida de ${userId} abandonada (>15 min sin tocar): se liquida como perdida (${bj.totalApostado(state)} monedas)`);
    cobrarAbandono(userId, state);
    terminarPartida(userId);
}

function limpiarAbandonadas() {
    for (const [userId, state] of Object.entries(partidasBJ)) {
        if (!state.finished && activeGames.estaAbandonada(state.ultimaAccion)) {
            abandonarPartida(userId, state);
        }
    }
}

// La respuesta inicial no llegó a Discord: se devuelve lo cobrado y la partida deja de existir (no se puede jugar gratis).
function cancelarInicio(userId, state) {
    if (partidasBJ[userId] !== state) return false;
    delete partidasBJ[userId];
    activeGames.reembolsar(userId, "blackjack", "cuya respuesta falló al empezar");
    return true;
}

/** La primera pantalla de la mano: seguro, natural o mesa normal. */
function mostrarInicio(interaction, state, metodo, { diferido = false } = {}) {
    // Con un as visible, el seguro se decide antes de mirar si el crupier tiene blackjack.
    if (state.seguroPendiente) {
        return responderConMesa(interaction, metodo, {
            payload: { embeds: [embedSeguro(state)], components: [filaSeguro(state)] },
            vista: dibujoMesa.vistaSeguro(state),
        });
    }
    const natural = bj.naturales(state);
    if (natural) return responderNatural(interaction, state, natural, { metodo, diferido });
    return responderConMesa(interaction, metodo, {
        payload: { embeds: [embedJugando(state)], components: filasJuego(state) },
        vista: dibujoMesa.vistaJugando(state),
    });
}

// --- Dinero ---
const SUFIJO_TIPO = { gana: "victoria", empate: "empate", pierde: "derrota" };
const TEXTO_HISTORIAL = { gana: "ganado", empate: "empatado", pierde: "perdido" };

// Plantarse o doblar: el crupier ya ha jugado; se liquida y se enseña el resultado.
async function responderFinal(interaction, state, { userVal, botVal, resultado }, { accion, titulo }) {
    const userId = interaction.user.id;
    const r = liquidarMano(userId, interaction.guildId, state.apuesta, resultado, {
        descripcion: () => `Blackjack: ${accion} ${TEXTO_HISTORIAL[resultado]}`,
        detalle: {
            tipo: `${SUFIJO_TIPO[resultado]}_${accion === "doblar" ? "doblar" : "stand"}`,
            userHand: state.userHand,
            botHand: state.botHand,
        },
        negro: state.negro,
    });
    if (!r.exito) {
        await interaction.reply({ content: ERROR_RESULTADO, flags: MessageFlags.Ephemeral });
        return;
    }
    terminarPartida(userId);
    const embed = new EmbedBuilder()
        .setTitle(titulo)
        .setDescription(
            `Tus cartas: ${cartas(state.userHand)} (**${userVal}**)\n` +
                `Cartas del crupier: ${cartas(state.botHand)} (**${botVal}**)\n\n` +
                TEXTO_RESULTADO[resultado](r.cobro) +
                lineaSaldo(userId) +
                lineaFrase({ juego: "blackjack", neto: r.cobro - state.apuesta }),
        )
        .setColor(COLOR[resultado]);
    await responderConMesa(interaction, "update", {
        payload: { embeds: [embed], components: [filaFin(state)] },
        vista: dibujoMesa.vistaFinal(state, { userVal, botVal, resultado, accion }),
    });
}

// Doblar: cobra lo extra, pide una carta y se planta.
async function botonDoblar(interaction, state) {
    if (!state.puedeDoblar) {
        await interaction.reply({ content: "No puedes doblar ahora.", flags: MessageFlags.Ephemeral });
        return;
    }
    if (!(await cobrarExtra(interaction, state))) return;
    await responderFinal(interaction, state, bj.doblar(state), { accion: "doblar", titulo: "🃏 Blackjack - Resultado (Doblar)" });
}

// Pedir carta: si se pasa, se pierde la apuesta en el acto.
async function botonPedir(interaction, state, userId) {
    const { valor, pasado } = bj.pedir(state);
    if (!pasado) {
        await responderConMesa(interaction, "update", {
            payload: { embeds: [embedJugando(state, valor)], components: filasJuego({}) },
            vista: dibujoMesa.vistaJugando(state, { valor }),
        });
        return;
    }
    if (!cobrarPasada(userId, state)) {
        await interaction.reply({ content: ERROR_RESULTADO, flags: MessageFlags.Ephemeral });
        return;
    }
    terminarPartida(userId);
    const embed = new EmbedBuilder()
        .setTitle("🃏 Blackjack - ¡Te pasaste!")
        .setDescription(
            `Tus cartas: ${cartas(state.userHand)} (**${valor}**)\n` +
                `Perdiste la apuesta de ${state.apuesta} monedas.` +
                lineaSaldo(userId) +
                lineaFrase({ juego: "blackjack", neto: -state.apuesta }),
        )
        .setColor(COLOR.pierde);
    await responderConMesa(interaction, "update", {
        payload: { embeds: [embed], components: [filaFin(state)] },
        vista: dibujoMesa.vistaPasada(state, valor),
    });
}

// Seguro (#333): con un as visible, antes de mirar si el crupier tiene blackjack. Si lo tiene, paga 2 a 1 y la mano se liquida como
// siempre; si no, se pierde y la partida sigue.
async function botonSeguro(interaction, state, userId, acepta) {
    if (!state.seguroPendiente) {
        await interaction.reply({ content: "No hay ningún seguro que decidir.", flags: MessageFlags.Ephemeral });
        return;
    }
    const seguro = acepta ? bj.costeSeguro(state) : 0;
    let cobroSeguro = null;
    if (acepta) {
        cobroSeguro = cobrarSeguro(userId, interaction.guildId, state);
        if (!cobroSeguro.exito) {
            await interaction.reply({ content: cobroSeguro.mensaje, flags: MessageFlags.Ephemeral });
            return;
        }
    }
    state.seguroPendiente = false;
    const natural = bj.naturales(state);
    let nota = "";
    let centro = null;
    if (seguro) {
        const { exito, neto } = liquidarSeguro(userId, interaction.guildId, seguro, Boolean(natural));
        // Ya liquidado: deja de ser dinero en juego de la mano (si no, un reinicio lo devolvería).
        if (exito && cobroSeguro) {
            activeGames.restarApuesta(userId, "blackjack", seguro, cobroSeguro.negro || 0);
            state.negro = Math.max(0, (state.negro || 0) - (cobroSeguro.negro || 0));
        }
        nota = natural
            ? `El crupier tiene blackjack: el seguro paga 2 a 1 (+${neto}).`
            : `El crupier no tiene blackjack: pierdes el seguro (${neto}).`;
        if (!natural) centro = `SEGURO PERDIDO · ${neto}`;
    }
    if (natural) {
        await responderNatural(interaction, state, natural, { editar: true, nota });
        return;
    }
    await responderConMesa(interaction, "update", {
        payload: { embeds: [embedJugando(state, undefined, nota)], components: filasJuego(state) },
        vista: dibujoMesa.vistaJugando(state, { centro, tonoCentro: centro ? "neutro" : undefined }),
    });
}

// Rendirse (#337): solo en la primera decisión; se recupera la mitad de la apuesta y el crupier no juega.
async function botonRendirse(interaction, state, userId) {
    const devuelto = bj.rendirse(state);
    if (devuelto === null) {
        await interaction.reply({
            content: "Ya no puedes rendirte: solo vale en la primera decisión de la mano.",
            flags: MessageFlags.Ephemeral,
        });
        return;
    }
    // Si el cobro falla, la partida termina igual: si no, el jugador queda bloqueado con una mano en memoria.
    const cobrado = cobrarRendicion(userId, state, devuelto);
    terminarPartida(userId);
    if (!cobrado) {
        await interaction.reply({ content: ERROR_RESULTADO, flags: MessageFlags.Ephemeral });
        return;
    }
    const embed = new EmbedBuilder()
        .setTitle("🏳️ Blackjack - Te rindes")
        .setDescription(
            `Tus cartas: ${cartas(state.userHand)}\nCartas del crupier: ${cartas(state.botHand)}\n\n` +
                `Recuperas la mitad de la apuesta: \`${devuelto}\` de ${state.apuesta} monedas.` +
                lineaSaldo(userId) +
                lineaFrase({ juego: "blackjack", neto: devuelto - state.apuesta }),
        )
        .setColor(COLOR.empate);
    await responderConMesa(interaction, "update", {
        payload: { embeds: [embed], components: [filaFin(state)] },
        vista: dibujoMesa.vistaRendirse(state),
    });
}

async function iniciarPartida(interaction) {
    const userId = interaction.user.id;
    const apuesta = interaction.options.getInteger("apuesta");
    // Sin apuesta, el selector de importes del casino (como desde el panel).
    if (!apuesta) {
        await interaction.reply(casino.buildPickApuesta(userId, "blackjack"));
        return;
    }
    const previa = partidasBJ[userId];
    if (
        await hayPartidaEnCurso(interaction, previa && !previa.finished ? previa : null, "Blackjack", () =>
            abandonarPartida(userId, previa),
        )
    )
        return;

    registrarUsuario(userId, interaction.user.username, interaction.user.tag);

    // Validar y descontar apuesta de forma segura
    const resultado = descontarApuesta(userId, apuesta, interaction.guildId, "blackjack");
    if (!resultado.exito) {
        await interaction.reply({ content: resultado.mensaje, flags: MessageFlags.Ephemeral });
        return;
    }
    activeGames.registrar(userId, "blackjack", interaction.guildId, apuesta, resultado.negro);

    const state = bj.nuevaPartida({ apuesta, guildId: interaction.guildId, saldoRestante: resultado.saldoRestante });
    state.apuestaBase = apuesta;
    state.negro = resultado.negro || 0; // lo pagado con dinero negro, para devolverlo igual
    state.userId = userId;
    partidasBJ[userId] = state;

    // Se difiere antes de dibujar para responder dentro de los 3 s de Discord aunque el dibujo tarde.
    const inicio = await responderInicio(interaction, { log, etiqueta: "blackjack" }, (metodo, info) =>
        mostrarInicio(interaction, state, metodo, info),
    );
    if (inicio.ok) return;
    const devuelto = cancelarInicio(userId, state);
    if (!inicio.diferido) return;
    const aviso = devuelto ? "❌ No se pudo mostrar la partida; se ha devuelto la apuesta." : "❌ No se pudo mostrar la partida.";
    await avisoPrivado(interaction, aviso, { diferido: true, metodo: "deferReply", log });
}

async function atenderBoton(interaction) {
    const userId = interaction.user.id;
    const id = interaction.customId;
    const state = partidasBJ[userId];
    if (!state) {
        if (id === "bj_help") await interaction.reply({ embeds: [embedAyuda()], flags: MessageFlags.Ephemeral });
        return;
    }
    if (state.finished) {
        await interaction.reply({ content: "Esta partida ya terminó.", flags: MessageFlags.Ephemeral });
        return;
    }
    state.ultimaAccion = Date.now();

    if (id === "bj_help") {
        await interaction.reply({ embeds: [embedAyuda()], flags: MessageFlags.Ephemeral });
        return;
    }
    if (id === "bj_tip") {
        await interaction.reply({ content: textoConsejo(state), flags: MessageFlags.Ephemeral });
        return;
    }
    if (id === "bj_insure" || id === "bj_noinsure") return botonSeguro(interaction, state, userId, id === "bj_insure");
    if (state.seguroPendiente) {
        await interaction.reply({ content: "Decide primero si quieres el seguro.", flags: MessageFlags.Ephemeral });
        return;
    }
    if (id === "bj_surrender") return botonRendirse(interaction, state, userId);
    if (id === "bj_double") return botonDoblar(interaction, state);
    if (id === "bj_split") return botonSeparar(interaction, state, userId);
    if (id === "bj_hit") return botonPedir(interaction, state, userId);
    if (id === "bj_stand") {
        return responderFinal(interaction, state, bj.plantarse(state), { accion: "plantarse", titulo: "🃏 Blackjack - Resultado" });
    }
    if (id === "bj_hit_split" || id === "bj_stand_split") return botonSplit(interaction, state, userId, id);
}

/** Mensaje de un botón sobre una partida que es de otra persona (si el mensaje lleva su dueño). */
function duenoDelMensaje(interaction) {
    return interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id || null;
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["bj_"], method: "handleButton", acl: "casino" }],

    async run(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        return encolar(userId, () => iniciarPartida(interaction));
    },

    // Handler para botones
    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        const dueno = duenoDelMensaje(interaction);
        if (dueno && dueno !== userId) {
            await interaction.reply({ content: PROPIA, flags: MessageFlags.Ephemeral });
            return;
        }
        return encolar(userId, () => atenderBoton(interaction));
    },

    limpiarAbandonadas,
};
