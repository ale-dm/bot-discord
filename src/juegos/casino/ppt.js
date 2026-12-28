const { EmbedBuilder, MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario, descontarApuesta, obtenerSaldo } = require("../../systems/casinoTransactions");
const { jugadaDuende, resolverJugada, liquidarJugada } = require("../../systems/casino/ppt");
const casino = require("../../paneles/casino");
const { createLogger } = require("../../core/logger");
const { responderConEscena } = require("./respuesta");
const dibujo = require("./pptDibujo");
const { lineaFrase } = require("./frases");

const log = createLogger("Ppt");
const NOMBRE_IMAGEN = "ppt.png";

const EMOJI = {
    piedra: "🪨",
    papel: "📄",
    tijera: "✂️",
};

// Lo que se ve del resultado: el color, el título y lo que se ganó o se perdió. La frase del Duende solo sale si el
// premio o la pérdida es grande (ver ./frases).
function embedResultado(tipo, { jugadaUsuario, jugadaDelDuende, cantidad, ganancia, saldoActual }) {
    const colorPorTipo = { victoria: 0x2ecc71, derrota: 0xe74c3c, empate: 0xf1c40f };
    const tituloPorTipo = { victoria: "🎉 ¡Ganaste!", derrota: "💀 Perdiste", empate: "🤝 Empate" };
    const neto = tipo === "victoria" ? ganancia - cantidad : tipo === "derrota" ? -cantidad : 0;

    return new EmbedBuilder()
        .setTitle(tituloPorTipo[tipo])
        .setColor(colorPorTipo[tipo])
        .setDescription(
            `${EMOJI[jugadaUsuario]} **Tú:** ${jugadaUsuario}\n` +
                `${EMOJI[jugadaDelDuende]} **El Duende:** ${jugadaDelDuende}\n\n` +
                (tipo === "victoria"
                    ? `💰 Ganaste **${ganancia - cantidad}** monedas.`
                    : tipo === "empate"
                      ? "💰 Recuperas tu apuesta."
                      : `💰 Perdiste **${cantidad}** monedas.`) +
                `\n💳 Saldo actual: **${saldoActual}** monedas` +
                lineaFrase({ juego: "ppt", neto }),
        )
        .setFooter({ text: "El Duende Casino • Piedra, papel o tijera" });
}

module.exports = {
    async run(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        const jugadaUsuario = interaction.options.getString("jugada");
        const cantidad = interaction.options.getInteger("cantidad");

        registrarUsuario(userId, interaction.user.username, interaction.user.tag);

        const resultadoApuesta = descontarApuesta(userId, cantidad, interaction.guildId, "ppt");
        if (!resultadoApuesta.exito) {
            await interaction.reply({ content: resultadoApuesta.mensaje, flags: MessageFlags.Ephemeral });
            return;
        }

        const jugadaDelDuende = jugadaDuende();
        const tipo = resolverJugada(jugadaUsuario, jugadaDelDuende);
        const { exito, ganancia } = liquidarJugada(
            userId,
            interaction.guildId,
            cantidad,
            tipo,
            jugadaUsuario,
            jugadaDelDuende,
            resultadoApuesta.negro,
        );
        if (!exito) {
            await interaction.reply({
                content: "❌ Hubo un error procesando la partida. Contacta a un administrador.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const saldoActual = obtenerSaldo(userId);
        const embed = embedResultado(tipo, { jugadaUsuario, jugadaDelDuende, cantidad, ganancia, saldoActual });

        // Repetir vuelve a pedir la jugada con el mismo importe.
        await responderConEscena(interaction, "reply", {
            payload: { embeds: [embed], components: [casino.filaFinJuego("ppt", cantidad, { userId })] },
            dibujar: () =>
                dibujo.renderizarEscena({
                    modo: "unica",
                    jugadaUsuario,
                    jugadaDuende: jugadaDelDuende,
                    resultado: tipo,
                    tipoMano: tipo,
                    final: true,
                }),
            nombre: NOMBRE_IMAGEN,
            log,
            etiqueta: "la partida de PPT",
        });
    },
};
