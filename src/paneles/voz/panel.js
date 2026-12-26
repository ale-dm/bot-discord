// 🎙️ Panel público de /voz (#965) en Components V2: decir, cola privada y sonidos.
// Aquí irán las filas de estado/conexión (#969), guardia (#970) y escuchar/conversación (#971) antes de los botones.
const { ButtonStyle } = require("discord.js");
const { FLAG_V2, SIN_MENCIONES, contenedor, texto, separador, fila, boton } = require("../../panelSonidos/v2");
const { COLOR_AZUL, IDS } = require("./constantes");

/** El payload del panel público: cabecera y las tres acciones de esta tarea. */
function pantallaPanel() {
    return {
        components: [
            contenedor(
                COLOR_AZUL,
                texto("🎙️ **Voz**\nDi algo en voz alta, mira la cola de lecturas o abre los sonidos del servidor."),
                separador(),
                fila(boton(IDS.decir, "✍️ Decir", ButtonStyle.Primary), boton(IDS.cola, "📋 Cola"), boton(IDS.sonidos, "🎵 Sonidos")),
            ),
        ],
        flags: FLAG_V2,
        allowedMentions: SIN_MENCIONES,
    };
}

module.exports = { pantallaPanel };
