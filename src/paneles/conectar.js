// 🔌 Los botones y el aviso de /conectar (#643, #650, #652): la respuesta del comando usa los botones de estancia y
// sonidos; el aviso de salida solo lleva el botón +2 h.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { createLogger } = require("../core/logger");

const log = createLogger("Conectar");

/** Los botones de la respuesta (#652, #643): alargar, salir y abrir el panel de sonidos (que pone /sonidos en el canal). */
function botones({ conectado = true } = {}) {
    const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
    const estancia = conectado
        ? [boton("conectar_mas_30", "+30 min"), boton("conectar_mas_120", "+2 h"), boton("conectar_salir", "🔌 Salir", ButtonStyle.Danger)]
        : [];
    return [new ActionRowBuilder().addComponents(...estancia, boton("sonido_publicar", "🔊 Sonidos", ButtonStyle.Primary))];
}

/** El aviso público de que la estancia está a punto de acabar, con el botón para alargarla 2 horas (#650). */
function avisoSalida({ canalNombre, minutos = 5 }) {
    const boton = new ButtonBuilder().setCustomId("conectar_mas_120").setLabel("+2 h").setStyle(ButtonStyle.Primary);
    return {
        content: `🔌 En **${minutos} ${minutos === 1 ? "minuto" : "minutos"}** me salgo de **${canalNombre}**. Pulsa **+2 h** para que me quede más tiempo.`,
        components: [new ActionRowBuilder().addComponents(boton)],
        allowedMentions: { parse: [] },
    };
}

/** El aviso de salida (#650) se manda al canal donde se pidió /conectar (o se pulsó el botón); si falla, queda en el log. */
function avisarDeSalida(canal) {
    if (!canal?.send) return null;
    return (datos) =>
        canal.send(avisoSalida(datos)).catch((e) => log.warn(`No pude avisar de que me salgo de ${datos.canalNombre}: ${e.message}`));
}

module.exports = { botones, avisoSalida, avisarDeSalida };
