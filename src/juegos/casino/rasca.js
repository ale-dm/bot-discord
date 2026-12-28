const { EmbedBuilder, MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario } = require("../../systems/casinoTransactions");
const rasca = require("../../systems/casino/rasca");
const casino = require("../../paneles/casino");
const { createLogger } = require("../../core/logger");
const { responderConEscena, diferirInicio } = require("./respuesta");
const dibujo = require("./rascaDibujo");
const { lineaFrase } = require("./frases");

const log = createLogger("Rasca");
const NOMBRE_IMAGEN = "rasca.png";
// Una partida a la vez por jugador: un doble clic no cobra dos cartones ni pisa el mensaje.
const enCurso = new Set();
const EN_CURSO = "⏳ Ya tienes un rasca en curso. Espera a que termine.";

// El cartón en tres filas, para que se lea como un rasca de verdad.
function tablero(carton) {
    const filas = [];
    for (let f = 0; f < rasca.FILAS; f++) {
        filas.push(carton.slice(f * rasca.COLUMNAS, (f + 1) * rasca.COLUMNAS).join(" "));
    }
    return filas.join("\n");
}

function embed(r) {
    const premio = r.resultado
        ? `🎉 **Tres ${r.resultado.simbolo} ${r.resultado.nombre}**: ganas **${r.gananciaTotal.toLocaleString("es")}** 🪙` +
          (r.neto > 0 ? ` (neto +${r.neto.toLocaleString("es")})` : "")
        : "😢 No ha salido ningún trío. Otra vez será.";
    const titulo = r.resultado ? `🎟️ Rasca y gana — ¡${r.resultado.nombre} ×${r.resultado.multiplicador}!` : "🎟️ Rasca y gana — Sin premio";
    const color = !r.resultado ? 0x95a5a6 : r.resultado.multiplicador >= 15 ? 0xf1c40f : 0x2ecc71;

    return new EmbedBuilder()
        .setTitle(titulo)
        .setDescription(
            `**Tu cartón**\n${tablero(r.carton)}\n\n${premio}\n💳 Saldo actual: **${r.saldo.toLocaleString("es")}** monedas` +
                lineaFrase({ juego: "rasca", neto: r.neto }),
        )
        .setColor(color)
        .setFooter({ text: `El Duende Casino • Rasca y gana • Apuesta ${r.apuesta.toLocaleString("es")}` });
}

module.exports = {
    async run(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        const apuesta = interaction.options.getInteger("apuesta");
        if (enCurso.has(userId)) {
            await interaction.reply({ content: EN_CURSO, flags: MessageFlags.Ephemeral });
            return;
        }
        enCurso.add(userId);
        try {
            registrarUsuario(userId, interaction.user.username, interaction.user.tag);

            const partida = rasca.jugar(userId, interaction.guildId, apuesta);
            if (!partida.exito) {
                await interaction.reply({ content: partida.mensaje, flags: MessageFlags.Ephemeral });
                return;
            }

            const vista = {
                carton: partida.carton,
                resultado: partida.resultado,
                apuesta: partida.apuesta,
                gananciaTotal: partida.gananciaTotal,
                neto: partida.neto,
            };
            // Se difiere antes de dibujar para responder dentro de los 3 s de Discord.
            const diferido = await diferirInicio(interaction, { log, etiqueta: "el rasca y gana" });
            await responderConEscena(interaction, diferido ? "editReply" : "reply", {
                payload: {
                    embeds: [embed(partida)],
                    components: [casino.filaFinJuego("rasca", apuesta, { userId })],
                },
                dibujar: async () => dibujo.renderizarEscena(vista),
                nombre: NOMBRE_IMAGEN,
                log,
                etiqueta: "el rasca y gana",
            });
        } finally {
            enCurso.delete(userId);
        }
    },
};
