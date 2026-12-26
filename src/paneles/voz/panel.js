// 🎙️ Panel público de /voz (#965, #969, #970) en Components V2: estado, conectar, decir, cola, sonidos y guardia.
const { ButtonStyle } = require("discord.js");
const presencia = require("../../systems/presencia");
const { hasta } = require("../../systems/conectarVoz");
const { FLAG_V2, SIN_MENCIONES, contenedor, texto, separador, fila, boton } = require("../../panelSonidos/v2");
const { COLOR_AZUL, IDS } = require("./constantes");
const { limpio } = require("./comun");

/** La línea de estado: dónde está el bot y hasta cuándo, de guardia o fuera de voz. */
function textoEstado(guildId, deps = {}) {
    const p = (deps.presencia || presencia).actual(guildId);
    if (!p) return "🔌 Ahora mismo no estoy en ningún canal.";
    const nombre = limpio(p.canalNombre ?? p.canalId ?? "un canal");
    if (p.guardia) return `🛡️ Estoy de guardia en **${nombre}**.`;
    return `🔌 Estoy en **${nombre}** hasta ${hasta(p.expira)}.`;
}

/** El payload del panel público: cabecera, estado, conexión, sonidos y guardia (con sitio para más acciones). */
function pantallaPanel(guildId, deps = {}) {
    return {
        components: [
            contenedor(
                COLOR_AZUL,
                texto("🎙️ **Voz**\nDi algo en voz alta, mira la cola de lecturas, abre los sonidos o ponme de guardia."),
                separador(),
                texto(textoEstado(guildId, deps)),
                fila(
                    boton(IDS.entrar, "🔌 Entrar", ButtonStyle.Primary),
                    boton(IDS.elegir, "📍 Elegir"),
                    boton(`${IDS.mas}30`, "+30 min"),
                    boton(`${IDS.mas}120`, "+2 h"),
                    boton(IDS.salir, "🔌 Salir", ButtonStyle.Danger),
                ),
                fila(boton(IDS.decir, "✍️ Decir", ButtonStyle.Primary), boton(IDS.cola, "📋 Cola"), boton(IDS.sonidos, "🎵 Sonidos")),
                fila(boton(IDS.guardia, "🛡️ Guardia")),
            ),
        ],
        flags: FLAG_V2,
        allowedMentions: SIN_MENCIONES,
    };
}

module.exports = { pantallaPanel, textoEstado };
