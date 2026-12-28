const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario, descontarApuesta } = require("../../systems/casinoTransactions");
const {
    crearBaraja,
    getValorNumerico,
    aciertaColor,
    aciertaMayorMenor,
    aciertaDentroFuera,
    acumuladoAlEntrarRonda,
    registrarPerdida,
    registrarAbandono,
    cobrarPalo,
    cobrarRetiro,
} = require("../../systems/casino/adivinar");
const activeGames = require("../../systems/activeGames");
const { hayPartidaEnCurso } = require("./partidaEnCurso");
const casino = require("../../paneles/casino");
const { createLogger } = require("../../core/logger");
const { encolar } = require("./cola");
const { responderConEscena, responderInicio } = require("./respuesta");
const { avisoPrivado } = require("../../discord/respuestas");
const dibujoAdivinar = require("./adivinarDibujo");
const { embedInicio, embedPerdida, embedRonda2, embedRonda3, embedRonda4, embedPalo, embedRetiro } = require("./adivinarVista");

const log = createLogger("Adivinar");
const NOMBRE_IMAGEN = "adivinar.png";
const PROPIA = "⛔ Solo quien abrió esta partida puede interactuar.";

// Estado temporal en memoria (puedes migrar a DB si lo prefieres)
const partidas = new Map();

function terminarPartida(userId) {
    partidas.delete(userId);
    activeGames.cerrar(userId, "adivinar");
}

// Partida sin tocar más de 15 min: los botones ya han caducado, se liquida como perdida.
function abandonarPartida(userId, partida) {
    log.info(
        `Partida de ${userId} abandonada en la ronda ${partida.ronda} (>15 min sin tocar): se liquida como perdida (${partida.apuesta} monedas)`,
    );
    registrarAbandono(userId, partida);
    terminarPartida(userId);
}

function limpiarAbandonadas() {
    for (const [userId, partida] of partidas) {
        if (activeGames.estaAbandonada(partida.ultimaAccion)) abandonarPartida(userId, partida);
    }
}

// La primera respuesta no llegó a Discord: la partida desaparece y se devuelve la apuesta una sola vez.
function cancelarInicio(userId, partida) {
    if (partidas.get(userId) !== partida) return false;
    partidas.delete(userId);
    activeGames.reembolsar(userId, "adivinar", "cuya respuesta falló al empezar");
    return true;
}

function respuestaInicio(partida) {
    const embed = embedInicio(partida.apuesta);
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("adivinar_color_rojo").setLabel("🔴 Rojo").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("adivinar_color_negro").setLabel("⚫ Negro").setStyle(ButtonStyle.Primary),
    );
    return { embeds: [embed], components: [row] };
}

// Con apuesta empieza directamente; sin ella, el selector de importes del casino.
async function iniciarPartida(interaction) {
    const userId = interaction.user.id;
    const apuesta = interaction.options.getInteger("apuesta");
    if (!apuesta) {
        await interaction.reply(casino.buildPickApuesta(userId, "adivinar"));
        return;
    }

    const previa = partidas.get(userId);
    if (await hayPartidaEnCurso(interaction, previa, "Adivinar", () => abandonarPartida(userId, previa))) return;

    registrarUsuario(userId, interaction.user.username, interaction.user.tag);
    const resultado = descontarApuesta(userId, apuesta, interaction.guildId, "adivinar");
    if (!resultado.exito) {
        await interaction.reply({ content: resultado.mensaje, flags: MessageFlags.Ephemeral });
        return;
    }

    const baraja = crearBaraja();
    const carta1 = baraja.pop();
    const partida = {
        ronda: 1,
        apuesta,
        acumulado: apuesta,
        baraja,
        cartas: [carta1],
        guildId: interaction.guildId,
        ultimaAccion: Date.now(),
    };
    partidas.set(userId, partida);
    activeGames.registrar(userId, "adivinar", interaction.guildId, apuesta, resultado.negro);

    const inicio = await responderInicio(interaction, { log, etiqueta: "adivinar" }, (metodo) =>
        responder(interaction, metodo, respuestaInicio(partida), vistaJugando(partida)),
    );
    if (inicio.ok) return;
    const devuelto = cancelarInicio(userId, partida);
    if (!inicio.diferido) return;
    const aviso = devuelto ? "❌ No se pudo mostrar la partida; se ha devuelto la apuesta." : "❌ No se pudo mostrar la partida.";
    await avisoPrivado(interaction, aviso, { diferido: true, metodo: "deferReply", log });
}

async function atenderBoton(interaction) {
    const userId = interaction.user.id;

    // Botones de la pantalla antigua de confirmar (mensajes de antes del cambio).
    if (interaction.customId === "adivinar_confirmar_apuesta" || interaction.customId === "adivinar_cancelar") {
        await interaction.update({ ...casino.buildPickApuesta(userId, "adivinar"), content: "" });
        return;
    }

    const partida = partidas.get(userId);
    if (!partida) {
        await interaction.reply({
            content: "No tienes una partida activa. Empieza una desde el casino.",
            flags: MessageFlags.Ephemeral,
        });
        return;
    }
    partida.ultimaAccion = Date.now();

    // Cada ronda tiene sus botones: se atiende el primero que encaja con el botón y la ronda en curso.
    const accion = ACCIONES_RONDA.find(([encaja]) => encaja(interaction.customId, partida));
    if (accion) await accion[1](interaction, partida);
}

function vistaJugando(partida) {
    return {
        estado: "jugando",
        ronda: partida.ronda,
        cartas: partida.cartas,
        reveladas: partida.ronda - 1,
        aciertos: partida.ronda - 1,
        apuesta: partida.apuesta,
    };
}

async function responder(interaction, metodo, payload, vista) {
    return responderConEscena(interaction, metodo, {
        payload,
        dibujar: vista ? () => dibujoAdivinar.renderizarEscena(vista) : null,
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: "adivinar",
    });
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["adivinar_"], method: "handleButton", acl: "casino" }],

    async run(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        return encolar(userId, () => iniciarPartida(interaction));
    },

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        const dueno = interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id;
        if (dueno && dueno !== userId) {
            await interaction.reply({ content: PROPIA, flags: MessageFlags.Ephemeral });
            return;
        }
        return encolar(userId, () => atenderBoton(interaction));
    },

    limpiarAbandonadas,

    __test: { partidas },
};

// Partida perdida en una ronda: se registra la pérdida y se enseña la carta que tocaba.
async function perderPartida(interaction, partida, ronda, carta) {
    registrarPerdida(interaction.user.id, partida, ronda);
    terminarPartida(interaction.user.id);
    const embed = embedPerdida(carta, partida.apuesta);
    await responder(
        interaction,
        "update",
        {
            embeds: [embed],
            components: [casino.filaFinJuego("adivinar", partida.apuesta, { userId: interaction.user.id })],
        },
        {
            estado: "perdido",
            ronda,
            cartas: partida.cartas,
            reveladas: partida.cartas.length,
            apuesta: partida.apuesta,
        },
    );
}

// Ronda 1: Color
async function rondaColor(interaction, partida) {
    const eleccion = interaction.customId.replace("adivinar_color_", "");
    const carta = partida.cartas[0];

    if (!aciertaColor(eleccion, carta)) {
        // Antes se apuntaba con resultado 0 (como un empate) y 0 en el historial: las
        // estadísticas y rankings del casino no veían estas derrotas.
        await perderPartida(interaction, partida, 1, carta);
        return;
    }

    partida.ronda = 2;
    partida.acumulado = acumuladoAlEntrarRonda(2, partida.apuesta, partida.acumulado);
    const carta2 = partida.baraja.pop();
    partida.cartas.push(carta2);

    const embed = embedRonda2(partida, carta);
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("adivinar_mayor").setLabel("🔼 Mayor").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("adivinar_menor").setLabel("🔽 Menor").setStyle(ButtonStyle.Danger),
    );

    await responder(interaction, "update", { embeds: [embed], components: [row] }, vistaJugando(partida));
}

// Ronda 2: Mayor o Menor
async function rondaMayorMenor(interaction, partida) {
    const carta1 = partida.cartas[0];
    const carta2 = partida.cartas[1];
    const eleccion = interaction.customId.replace("adivinar_", "");
    const acierto = aciertaMayorMenor(eleccion, getValorNumerico(carta1.valor), getValorNumerico(carta2.valor));

    if (!acierto) {
        // Antes se apuntaba con resultado 0 (como un empate) y 0 en el historial: las
        // estadísticas y rankings del casino no veían estas derrotas.
        await perderPartida(interaction, partida, 2, carta2);
        return;
    }

    partida.ronda = 3;
    partida.acumulado = acumuladoAlEntrarRonda(3, partida.apuesta, partida.acumulado);
    const carta3 = partida.baraja.pop();
    partida.cartas.push(carta3);

    const embed = embedRonda3(partida, carta1, carta2);
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("adivinar_dentro").setLabel("🟩 Dentro").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("adivinar_fuera").setLabel("🟥 Fuera").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("adivinar_retirarse_3").setLabel("💸 Retirarse").setStyle(ButtonStyle.Secondary),
    );

    await responder(interaction, "update", { embeds: [embed], components: [row] }, vistaJugando(partida));
}

// Ronda 3: Dentro o Fuera
async function rondaDentroFuera(interaction, partida) {
    const [carta1, carta2, carta3] = partida.cartas;
    const eleccion = interaction.customId.replace("adivinar_", "");
    const acierto = aciertaDentroFuera(
        eleccion,
        getValorNumerico(carta1.valor),
        getValorNumerico(carta2.valor),
        getValorNumerico(carta3.valor),
    );

    if (!acierto) {
        // Antes se apuntaba con resultado 0 (como un empate) y 0 en el historial: las
        // estadísticas y rankings del casino no veían estas derrotas.
        await perderPartida(interaction, partida, 3, carta3);
        return;
    }

    partida.ronda = 4;
    partida.acumulado = acumuladoAlEntrarRonda(4, partida.apuesta, partida.acumulado);
    const carta4 = partida.baraja.pop();
    partida.cartas.push(carta4);

    const embed = embedRonda4(partida, carta1, carta2, carta3);
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("adivinar_palo_♠").setLabel("♠ Espadas").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("adivinar_palo_♣").setLabel("♣ Tréboles").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("adivinar_palo_♥").setLabel("♥ Corazones").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("adivinar_palo_♦").setLabel("♦ Diamantes").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("adivinar_retirarse_4").setLabel("💸 Retirarse").setStyle(ButtonStyle.Secondary),
    );

    await responder(interaction, "update", { embeds: [embed], components: [row] }, vistaJugando(partida));
}

// Ronda 4: Palo. Acertar paga ×20 (con el RTP del servidor); fallar pierde la apuesta.
async function rondaPalo(interaction, partida) {
    const paloElegido = interaction.customId.replace("adivinar_palo_", "");
    const carta4 = partida.cartas[3];
    const acierta = carta4.palo === paloElegido;
    const userId = interaction.user.id;

    if (!cobrarPalo(userId, interaction.guildId, partida, paloElegido, acierta)) {
        await interaction.update({
            content: "❌ Error procesando el resultado. Contacta un administrador.",
            embeds: [],
            components: [],
        });
        return;
    }

    terminarPartida(userId);
    await responder(
        interaction,
        "update",
        {
            embeds: [embedPalo(acierta, carta4, partida.acumulado, partida.apuesta)],
            components: [casino.filaFinJuego("adivinar", partida.apuesta, { userId: interaction.user.id })],
        },
        acierta
            ? {
                  estado: "ganado",
                  ronda: 4,
                  cartas: partida.cartas,
                  reveladas: partida.cartas.length,
                  apuesta: partida.apuesta,
                  premio: partida.acumulado,
              }
            : {
                  estado: "perdido",
                  ronda: 4,
                  cartas: partida.cartas,
                  reveladas: partida.cartas.length,
                  apuesta: partida.apuesta,
              },
    );
}

// Botones de cada ronda, en orden: el primero que encaja con el botón y la ronda en curso se atiende (ver handleButton).
const ACCIONES_RONDA = [
    [(id, p) => id.startsWith("adivinar_color_") && p.ronda === 1, rondaColor],
    [(id, p) => (id === "adivinar_mayor" || id === "adivinar_menor") && p.ronda === 2, rondaMayorMenor],
    [(id, p) => id === "adivinar_retirarse_3" && p.ronda === 3, (interaction, partida) => handleRetiro(interaction, partida, 3)],
    [(id, p) => (id === "adivinar_dentro" || id === "adivinar_fuera") && p.ronda === 3, rondaDentroFuera],
    [(id, p) => id === "adivinar_retirarse_4" && p.ronda === 4, (interaction, partida) => handleRetiro(interaction, partida, 4)],
    [(id, p) => id.startsWith("adivinar_palo_") && p.ronda === 4, rondaPalo],
];

// Handler para retirarse en cualquier ronda (solo permitido a partir de ronda 3)
async function handleRetiro(interaction, partida, ronda) {
    if (ronda < 3) {
        await interaction.reply({ content: "Solo puedes retirarse a partir de la ronda 3.", flags: MessageFlags.Ephemeral });
        return;
    }

    const { exito, ganancia } = cobrarRetiro(interaction.user.id, interaction.guildId, partida, ronda);
    if (!exito) {
        await interaction.reply({ content: "❌ Error procesando el retiro. Contacta un administrador.", flags: MessageFlags.Ephemeral });
        return;
    }

    terminarPartida(interaction.user.id);

    const embed = embedRetiro(ronda, ganancia);
    await responder(
        interaction,
        "update",
        {
            embeds: [embed],
            components: [casino.filaFinJuego("adivinar", partida.apuesta, { userId: interaction.user.id })],
        },
        {
            estado: "retirado",
            ronda,
            cartas: partida.cartas,
            reveladas: ronda - 1,
            aciertos: ronda - 1,
            apuesta: partida.apuesta,
            ganancia,
        },
    );
}
