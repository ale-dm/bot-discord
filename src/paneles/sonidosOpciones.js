// ⚙️ Opciones de /sonidos, en privado (#829). De momento es un puente mínimo hasta el rediseño del menú: solo reúne lo
// que no toca el panel público (mi entrada, favoritos, escuchar, volumen y las acciones de añadir).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const fila = (...botones) => new ActionRowBuilder().addComponents(...botones);

/** El mensaje privado de ⚙️ Opciones. */
function pantallaOpciones() {
    return {
        content: "⚙️ **Opciones de sonidos**",
        components: [
            fila(
                boton("sonido_entrada", "🚪 Mi entrada", ButtonStyle.Primary),
                boton("sonido_fav_abrir", "⭐ Mis favoritos"),
                boton("sonido_oir", "👂 Escuchar en privado"),
                boton("sonido_ranking", "🏆 Más usados"),
            ),
            fila(boton("sonido_vol_bajar", "🔉 -10 %"), boton("sonido_vol_subir", "🔊 +10 %")),
            fila(
                boton("sonido_decir", "🗣️ Decir"),
                boton("sonido_imp_youtube", "📺 YouTube"),
                boton("sonido_proponer", "📁 Proponer archivo"),
            ),
        ],
    };
}

module.exports = { pantallaOpciones };
