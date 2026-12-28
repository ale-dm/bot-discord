// ✂️ Piedra, papel o tijera al mejor de tres contra el Duende (#457): botones casino_ppt3_ini_{apuesta}_{jugada} (empieza la serie
// con la primera mano: cobra la apuesta una sola vez) y casino_ppt3_sig_{mano}_{jugada} (las manos siguientes; la mano va en el
// id para que un doble clic no juegue otra, #1048). Se aceptan también los ids antiguos casino_ppt3_sig_{jugada} de mensajes que
// ya estaban en curso. Las reglas y el cobro están en systems/casino/pptSerie; aquí solo se piden las jugadas y se pintan los
// mensajes.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario, descontarApuesta, obtenerSaldo } = require("../../systems/casinoTransactions");
const serie = require("../../systems/casino/pptSerie");
const activeGames = require("../../systems/activeGames");
const casino = require("../../paneles/casino");
const { OPCIONES } = require("../../systems/casino/ppt");
const { createLogger } = require("../../core/logger");
const { encolar } = require("./cola");
const { responderConEscena } = require("./respuesta");
const dibujo = require("./pptDibujo");
const { lineaFrase } = require("./frases");

const log = createLogger("Casino");

const EMOJI = { piedra: "🪨", papel: "📄", tijera: "✂️" };
const TITULO = { victoria: "🎉 ¡Ganaste la serie!", derrota: "💀 Perdiste la serie", empate: "🤝 Serie empatada" };
const COLOR = { victoria: 0x2ecc71, derrota: 0xe74c3c, empate: 0xf1c40f };
const NOMBRE_IMAGEN = "ppt.png";
const privado = (content) => ({ content, flags: MessageFlags.Ephemeral });

const lineasManos = (s) =>
    s.manos.map((m, n) => {
        const icono = m.tipo === "victoria" ? "✅" : m.tipo === "derrota" ? "❌" : "🤝";
        return `${icono} Mano ${n + 1}: ${EMOJI[m.usuario]} ${m.usuario} contra ${EMOJI[m.duende]} ${m.duende}`;
    });

/** La serie a medias: las manos jugadas, el marcador y los botones de la mano siguiente. */
function mensajeEnCurso(s) {
    const { ganadas, perdidas } = serie.marcador(s);
    const embed = new EmbedBuilder()
        .setTitle(`✂️ PPT al mejor de 3 · mano ${s.manos.length + 1}`)
        .setColor(0xf39c12)
        .setDescription(
            `${lineasManos(s).join("\n")}\n\n**Marcador:** tú ${ganadas} – ${perdidas} Duende · apuesta **${s.apuesta.toLocaleString("es")}** 🪙 (fija)\n¿Qué sacas?`,
        )
        .setFooter({ text: "El Duende Casino • Gana quien llegue a 2 manos, o quien lleve más tras la tercera" });
    const mano = s.manos.length + 1;
    const fila = new ActionRowBuilder().addComponents(
        Object.keys(OPCIONES).map((j) =>
            new ButtonBuilder()
                .setCustomId(`casino_ppt3_sig_${mano}_${j}`)
                .setLabel(`${EMOJI[j]} ${j[0].toUpperCase()}${j.slice(1)}`)
                .setStyle(ButtonStyle.Primary),
        ),
    );
    return { embeds: [embed], components: [fila] };
}

/** El resultado final: las manos, lo que se ha cobrado o perdido y la fila de fin de partida. */
function mensajeFinal(s, final, ganancia, saldo) {
    const { ganadas, perdidas } = serie.marcador(s);
    const dinero =
        final === "victoria"
            ? `💰 Ganaste **${(ganancia - s.apuesta).toLocaleString("es")}** monedas.`
            : final === "empate"
              ? "💰 Recuperas tu apuesta."
              : `💰 Perdiste **${s.apuesta.toLocaleString("es")}** monedas.`;
    const embed = new EmbedBuilder()
        .setTitle(TITULO[final])
        .setColor(COLOR[final])
        .setDescription(
            `${lineasManos(s).join("\n")}\n\n**Marcador final:** tú ${ganadas} – ${perdidas} Duende\n${dinero}\n💳 Saldo actual: **${saldo}** monedas` +
                lineaFrase({
                    juego: "ppt",
                    neto: final === "victoria" ? ganancia - s.apuesta : final === "derrota" ? -s.apuesta : 0,
                }),
        )
        .setFooter({ text: "El Duende Casino • Piedra, papel o tijera al mejor de 3" });
    return { embeds: [embed], components: [casino.filaFinJuego("ppt", s.apuesta, { userId: s.userId })] };
}

/** Lo que necesita la escena dibujada de la última mano (o del final de la serie). */
function vistaDeSerie(s, final = null) {
    const ultima = s.manos[s.manos.length - 1] || { usuario: "piedra", duende: "piedra", tipo: "empate" };
    const { ganadas, perdidas } = serie.marcador(s);
    return {
        modo: "serie",
        final: Boolean(final),
        mano: s.manos.length,
        ganadas,
        perdidas,
        jugadaUsuario: ultima.usuario,
        jugadaDuende: ultima.duende,
        tipoMano: ultima.tipo,
        resultado: final || ultima.tipo,
    };
}

/** Juega una mano de la serie de `userId` y devuelve el mensaje y su escena (en curso o final). */
function jugar(userId, jugada) {
    const { serie: s, final } = serie.jugarMano(userId, jugada);
    if (!final) return { payload: mensajeEnCurso(s), vista: vistaDeSerie(s) };
    const { exito, ganancia } = serie.liquidar(userId, final);
    if (!exito) {
        return {
            payload: { content: "❌ Hubo un error procesando la partida. Contacta a un administrador.", embeds: [], components: [] },
            vista: null,
        };
    }
    return { payload: mensajeFinal(s, final, ganancia, obtenerSaldo(userId)), vista: vistaDeSerie(s, final) };
}

async function responder(interaction, metodo, resultado) {
    return responderConEscena(interaction, metodo, {
        payload: resultado.payload,
        dibujar: resultado.vista ? () => dibujo.renderizarEscena(resultado.vista) : null,
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: "la serie de PPT",
    });
}

/** De casino_ppt3_sig_{jugada} (antiguo) o casino_ppt3_sig_{mano}_{jugada} saca la mano (o null) y la jugada. */
function parsearSig(id) {
    const resto = id.slice("casino_ppt3_sig_".length);
    const partes = resto.split("_");
    if (partes.length < 2) return { mano: null, jugada: resto };
    return { mano: parseInt(partes[0], 10), jugada: partes.slice(1).join("_") };
}

async function atenderBoton(interaction) {
    const id = interaction.customId;
    const userId = interaction.user.id;
    if (id.startsWith("casino_ppt3_sig_")) {
        const { mano, jugada } = parsearSig(id);
        const actual = serie.de(userId);
        if (!actual || !OPCIONES[jugada]) {
            // Un botón antiguo (sin mano) sigue respondiendo como antes; uno con mano caducada no toca el mensaje actual.
            if (mano !== null) return interaction.reply(privado("⌛ Esta serie ya no está en curso."));
            return responder(interaction, "update", {
                payload: { content: "⌛ Esta serie ya no está en curso.", embeds: [], components: [] },
                vista: null,
            });
        }
        // La mano que toca es la siguiente a las jugadas: un botón de una mano anterior no juega ni pisa la serie.
        if (mano !== null && mano !== actual.manos.length + 1) {
            return interaction.reply(privado("⌛ Esa mano ya se jugó. Sigue con los botones del mensaje nuevo."));
        }
        // Un botón antiguo (sin mano) vale una sola vez y solo para el mensaje de esta serie (#1061).
        if (mano === null && !serie.reclamarBotonAntiguo(actual, interaction.message?.id ?? null)) {
            return interaction.reply(privado("⌛ Esa mano ya se jugó. Sigue con los botones del mensaje nuevo."));
        }
        return responder(interaction, "update", jugar(userId, jugada));
    }

    // casino_ppt3_ini_{apuesta}_{jugada}: la primera mano; cobra la apuesta una sola vez.
    const [apuestaTxt, jugada] = id.slice("casino_ppt3_ini_".length).split("_");
    const apuesta = parseInt(apuestaTxt, 10);
    if (!OPCIONES[jugada] || !Number.isInteger(apuesta)) return interaction.reply(privado("❌ Esa jugada no es válida."));
    const previa = serie.de(userId);
    if (previa && !activeGames.estaAbandonada(previa.ultimaAccion)) {
        return interaction.reply(privado("✂️ Ya tienes una serie de piedra, papel o tijera en curso. Termínala antes de empezar otra."));
    }
    if (previa) serie.abandonar(userId);

    registrarUsuario(userId, interaction.user.username, interaction.user.tag);
    const cobro = descontarApuesta(userId, apuesta, interaction.guildId, "ppt");
    if (!cobro.exito) return interaction.reply(privado(cobro.mensaje));
    serie.iniciar(userId, interaction.guildId, apuesta, { negro: cobro.negro, mensajeId: interaction.message?.id ?? null });
    log.info(`PPT al mejor de 3 de ${userId}: apuesta ${apuesta}`);
    return responder(interaction, "update", jugar(userId, jugada));
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["casino_ppt3_"], method: "handleButton", acl: "casino" }],
    mensajeEnCurso,
    mensajeFinal,

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        // Solo quien abrió el panel puede jugar su serie.
        const dueno = interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id;
        if (dueno && dueno !== userId) return interaction.reply(privado("⛔ Solo quien usó el comando puede interactuar."));
        return encolar(userId, () => atenderBoton(interaction));
    },
};
