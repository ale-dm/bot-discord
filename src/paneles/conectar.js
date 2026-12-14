// 🔌 Los botones y el aviso de /conectar (#643, #650, #652): la respuesta del comando usa los botones de estancia y
// sonidos; el aviso de salida solo lleva el botón +2 h.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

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

module.exports = { botones, avisoSalida };
