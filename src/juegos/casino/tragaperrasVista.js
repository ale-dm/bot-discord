// Lo que se ve de una partida de tragaperras: textos, embeds y botones. El flujo está en juegos/casino/tragaperras,
// las reglas en systems/casino/tragaperras y la escena dibujada en juegos/casino/tragaperrasDibujo.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const casino = require("../../paneles/casino");
const { SIMBOLOS, TIRADAS_AUTO } = require("../../systems/casino/tragaperras");
const { lineaFrase } = require("./frases");

const COLOR_GIRO = 0x5865f2;
const COLOR_PANEL = 0x6a2390;
const COLORES = { jackpot: 0xf1c40f, triple: 0x2ecc71, doble: 0x3498db, recupera: 0x95a5a6, perdida: 0xe74c3c };
const PROPIA = "⛔ Solo quien usó el comando puede interactuar.";

function crearBotonesResultado(apuesta, disabled = false, userId = null) {
    return casino.filaFinJuego("tragaperras", apuesta, { desactivada: disabled, userId });
}

// 🔁 El desplegable de la serie automática: las mismas tiradas con la apuesta del resultado.
function crearSelectorAuto(apuesta, disabled = false) {
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(`tragaperras_auto_${apuesta}`)
            .setPlaceholder(`🔁 Tirada automática (${apuesta} monedas por tirada)`)
            .setDisabled(disabled)
            .addOptions(
                TIRADAS_AUTO.map((n) => ({ label: `🔁 Auto x${n}`, value: String(n), description: `${n} tiradas seguidas de ${apuesta}` })),
            ),
    );
}

const filaParar = () =>
    new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("tragaperras_parar").setLabel("⏹️ Parar").setStyle(ButtonStyle.Danger),
    );

const signo = (n) => `${n >= 0 ? "+" : "-"}${Math.abs(n).toLocaleString("es")}`;

/** «\n\n🏆 Bote: 14.350 monedas…» para el selector de importes. */
function lineaBote(bote) {
    return `\n\n🎰 **Bote:** ${Number(bote).toLocaleString("es")} monedas\nTres 7 se llevan el bote`;
}

/** Mientras gira: solo la apuesta. Ni resultado, ni premio, ni saldo, ni bote. */
function payloadGiro(apuesta) {
    const embed = new EmbedBuilder()
        .setTitle("🎰 Tragaperras — Girando...")
        .setDescription(`**Tu apuesta:** ${apuesta.toLocaleString("es")} 🪙\nGirando los carretes...`)
        .setColor(COLOR_GIRO);
    return { embeds: [embed], components: [] };
}

// Color, título y banner según el tipo de premio. Un doble que no da ganancia es "recuperas la apuesta".
function estiloResultado(resultado, resultadoNeto) {
    if (resultado.tipo === "jackpot") {
        return {
            color: COLORES.jackpot,
            titulo: "🎰 ¡¡¡JACKPOT!!! 🎰",
            banner: `\n🎉🎊🎉🎊🎉🎊🎉🎊🎉\n**¡¡¡GANASTE EL JACKPOT!!!**\n🎉🎊🎉🎊🎉🎊🎉🎊🎉\n\n`,
        };
    }
    if (resultado.tipo === "triple") {
        return { color: COLORES.triple, titulo: "🎊 ¡TRIPLE!", banner: `\n✨ **¡COMBINACIÓN PERFECTA!** ✨\n\n` };
    }
    if (resultado.tipo === "doble" && resultadoNeto > 0) {
        return { color: COLORES.doble, titulo: "🎉 ¡DOBLE!", banner: "" };
    }
    if (resultado.tipo === "doble") {
        return { color: COLORES.recupera, titulo: "🔁 RECUPERAS APUESTA", banner: "" };
    }
    return { color: COLORES.perdida, titulo: "😢 SIN PREMIO", banner: "" };
}

function textoPie(tipo, resultadoNeto) {
    if (tipo === "jackpot") return "¡FELICIDADES! ¡Ganaste el JACKPOT! 🎉";
    if (tipo === "triple") return "¡Excelente! ¡Sigue así! 🌟";
    if (tipo === "doble") return resultadoNeto > 0 ? "¡Bien! ¡Sigue probando! 💪" : "Al menos recuperaste la apuesta 👌";
    return "¡Prueba de nuevo!";
}

function crearEmbedResultado(carretes, resultado, apuesta, jackpot, usuario, saldoFinal) {
    const resultadoNeto = resultado.ganancia - apuesta;
    const { color, titulo, banner } = estiloResultado(resultado, resultadoNeto);
    const gananciaTexto = resultadoNeto >= 0 ? `+${resultadoNeto.toLocaleString("es")}` : `-${apuesta}`;
    const gananciaIcon = resultadoNeto >= 0 ? "✅" : "❌";
    const nombres = carretes.map((s) => SIMBOLOS[s]?.nombre || s).join(" · ");
    let descripcion =
        banner +
        `**${nombres}**\n${resultado.mensaje}\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━\n` +
        `💵 **Apuesta:** ${apuesta.toLocaleString("es")} monedas\n` +
        `${gananciaIcon} **Resultado:** ${gananciaTexto} monedas`;
    descripcion += resultado.multiplicador !== "JACKPOT" ? ` **(${resultado.multiplicador})**\n` : "\n";
    descripcion += `💰 **Saldo:** ${saldoFinal.toLocaleString("es")} monedas\n` + `━━━━━━━━━━━━━━━━━━━━━\n\n`;
    descripcion +=
        resultado.tipo !== "jackpot"
            ? `🏆 Jackpot: **${jackpot.toLocaleString("es")}** monedas`
            : `🏆 Jackpot reiniciado: **${jackpot.toLocaleString("es")}** monedas`;
    descripcion += lineaFrase({ juego: "tragaperras", neto: resultadoNeto, jackpot: resultado.tipo === "jackpot" });
    return new EmbedBuilder()
        .setTitle(titulo)
        .setDescription(descripcion)
        .setColor(color)
        .setAuthor({ name: `Jugador: ${usuario}` })
        .setFooter({ text: textoPie(resultado.tipo, resultadoNeto) })
        .setTimestamp();
}

function payloadResultado({ carretes, resultado, apuesta, jackpot, usuario, saldoFinal, userId }) {
    return {
        embeds: [crearEmbedResultado(carretes, resultado, apuesta, jackpot, usuario, saldoFinal)],
        components: [crearBotonesResultado(apuesta, false, userId), crearSelectorAuto(apuesta)],
    };
}

/** Lo que necesita la escena dibujada del resultado. */
function vistaResultado({ carretes, resultado, apuesta, jackpot }) {
    return {
        carretes,
        tipo: resultado.tipo,
        multiplicador: resultado.multiplicador,
        apuesta,
        neto: resultado.ganancia - apuesta,
        bote: jackpot,
    };
}

// Cómo acabó la serie, en una línea.
function textoFinSerie(r) {
    if (r.jackpot) return "🏆 ¡JACKPOT! La serie se detuvo y el premio ya está en tu efectivo.";
    if (r.parada) return "⏹️ Parada a petición.";
    if (r.motivo) return `⚠️ La serie se cortó: ${r.motivo}`;
    return "✅ Serie completa.";
}

/** El resumen de una serie automática (en curso o terminada): tiradas, lo apostado y ganado, y el neto. */
function crearEmbedSerie(r, usuario, saldo, enCurso) {
    const neto = r.ganado - r.apostado;
    const descripcion =
        `🔁 **Tiradas:** ${r.hechas} de ${r.tiradas} (${r.apuesta.toLocaleString("es")} monedas cada una)\n` +
        `💵 **Apostado:** ${r.apostado.toLocaleString("es")} monedas\n` +
        `💰 **Ganado:** ${r.ganado.toLocaleString("es")} monedas\n` +
        `${neto >= 0 ? "✅" : "❌"} **Neto:** ${signo(neto)} monedas\n` +
        `🎯 **Con premio:** ${r.aciertos} · **Mejor ganancia:** ${r.mejor.toLocaleString("es")}\n` +
        (enCurso ? "" : `\n${textoFinSerie(r)}\n💰 **Saldo:** ${saldo.toLocaleString("es")} monedas`);
    return new EmbedBuilder()
        .setTitle(enCurso ? "🎰 Tirada automática en marcha…" : "🎰 Tirada automática - Resumen")
        .setColor(enCurso ? COLOR_PANEL : neto >= 0 ? 0x2ecc71 : 0xe74c3c)
        .setAuthor({ name: `Jugador: ${usuario}` })
        .setDescription(descripcion + (enCurso ? "" : lineaFrase({ juego: "tragaperras", neto, jackpot: r.jackpot })));
}

function payloadSerie(r, usuario, saldo, enCurso, userId = null) {
    return {
        embeds: [crearEmbedSerie(r, usuario, saldo, enCurso)],
        components: enCurso ? [filaParar()] : [crearBotonesResultado(r.apuesta, false, userId), crearSelectorAuto(r.apuesta)],
    };
}

/** Lo que necesita el resumen dibujado de la serie. */
function vistaResumenSerie(r) {
    return {
        tiradas: r.tiradas,
        hechas: r.hechas,
        apuesta: r.apuesta,
        apostado: r.apostado,
        ganado: r.ganado,
        neto: r.ganado - r.apostado,
        aciertos: r.aciertos,
        mejor: r.mejor,
        jackpot: r.jackpot,
        parada: r.parada,
        motivo: r.motivo,
        bote: r.nuevoJackpot,
    };
}

function crearEmbedAyuda() {
    const simbolosInfo = Object.entries(SIMBOLOS)
        .sort((a, b) => b[1].valor - a[1].valor)
        .map(([, info]) => `**${info.nombre}** → x${info.valor}`)
        .join(" · ");
    return new EmbedBuilder()
        .setTitle("🎰 CÓMO JUGAR A LAS TRAGAPERRAS")
        .setDescription(
            "**¡Gira los carretes y gana premios!**\n\n" +
                "**SÍMBOLOS Y MULTIPLICADORES:**\n" +
                `${simbolosInfo}\n\n` +
                "**TIPOS DE PREMIO:**\n" +
                "🎊 **Triple** → Multiplica tu apuesta por el valor completo\n" +
                "🎉 **Doble** → Gana 1/3 del valor del símbolo (**mínimo x1**)\n" +
                "💰 **JACKPOT** → ¡Tres 7 = Todo el bote acumulado!\n\n" +
                "**BOTE PROGRESIVO:**\n" +
                "• El 10% de cada apuesta se suma al bote\n" +
                "• Todos los jugadores contribuyen\n" +
                "• ¡El premio crece constantemente!\n\n" +
                "**LÍMITES DE APUESTA:**\n" +
                "• Mínimo: 50 monedas\n" +
                "• Máximo: 5,000 monedas",
        )
        .setColor(COLOR_PANEL)
        .setFooter({ text: "¡Buena suerte y juega responsablemente! 🍀" });
}

module.exports = {
    COLOR_GIRO,
    COLOR_PANEL,
    PROPIA,
    crearBotonesResultado,
    crearSelectorAuto,
    filaParar,
    signo,
    lineaBote,
    payloadGiro,
    estiloResultado,
    textoPie,
    crearEmbedResultado,
    payloadResultado,
    vistaResultado,
    textoFinSerie,
    crearEmbedSerie,
    payloadSerie,
    vistaResumenSerie,
    crearEmbedAyuda,
};
