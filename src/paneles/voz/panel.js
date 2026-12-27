// 🎙️ Panel público de /voz (#965, #969, #970, #971) en Components V2: estado, conectar, decir, cola, sonidos,
// escuchar, conversación y guardia.
const { ButtonStyle } = require("discord.js");
const presencia = require("../../systems/presencia");
const { hasta } = require("../../systems/conectarVoz");
const { hayConversacionActiva } = require("../../services/duende/liveVoz/sesion");
const { liveDesactivado } = require("../../services/duende/liveVoz/constantes");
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

/** El botón de conversación: no sale con la conversación desactivada; si está activa, permite colgarla. */
function botonConversacion(guildId, deps) {
    if ((deps.liveDesactivado || liveDesactivado)()) return null;
    const activa = (deps.hayConversacionActiva || hayConversacionActiva)(guildId);
    return activa ? boton(IDS.conversacion, "📞 Colgar", ButtonStyle.Danger) : boton(IDS.conversacion, "💬 Conversación");
}

/** El payload del panel público: cabecera, estado, conexión, sonidos, escuchar y conversación, y guardia (con sitio para más). */
function pantallaPanel(guildId, deps = {}) {
    const conversacion = botonConversacion(guildId, deps);
    return {
        components: [
            contenedor(
                COLOR_AZUL,
                texto("🎙️ **Voz**\nEscúchame, di algo en voz alta, mira la cola de lecturas, abre los sonidos o ponme de guardia."),
                separador(),
                texto(textoEstado(guildId, deps)),
                fila(
                    boton(IDS.entrar, "🔌 Entrar", ButtonStyle.Primary),
                    boton(IDS.elegir, "📍 Elegir"),
                    boton(`${IDS.mas}30`, "+30 min"),
                    boton(`${IDS.mas}120`, "+2 h"),
                    boton(IDS.salir, "🔌 Salir", ButtonStyle.Danger),
                ),
                fila(
                    boton(IDS.decir, "✍️ Decir", ButtonStyle.Primary),
                    boton(IDS.probar, "🎧 Probar"),
                    boton(IDS.repetir, "🔁 Repetir"),
                    boton(IDS.cola, "📋 Cola"),
                    boton(IDS.sonidos, "🎵 Sonidos"),
                ),
                fila(
                    boton(IDS.escuchar, "👂 Escuchar", ButtonStyle.Primary),
                    boton(IDS.escucharOtro, "👂 Escuchar a…"),
                    ...(conversacion ? [conversacion] : []),
                ),
                fila(boton(IDS.frases, "⭐ Frases"), boton(IDS.guardia, "🛡️ Guardia"), boton(IDS.miVoz, "⚙️ Mi voz")),
            ),
        ],
        flags: FLAG_V2,
        allowedMentions: SIN_MENCIONES,
    };
}

module.exports = { pantallaPanel, textoEstado };
