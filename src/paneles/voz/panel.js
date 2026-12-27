// 🎙️ Panel público de /voz (#965, #969, #970, #971, #713) en Components V2: estado, conectar, decir, cola, sonidos,
// una sola conversación (💬 Conversación / 📞 Colgar) y guardia.
const { ButtonStyle } = require("discord.js");
const presencia = require("../../systems/presencia");
const { hasta } = require("../../systems/conectarVoz");
const { hayConversacionActiva } = require("../../systems/conversacionVoz");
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

/** Texto de la cabecera: deja claro si la conversación es gratis por turnos o en directo. */
function textoCabecera(deps) {
    const porTurnos = (deps.liveDesactivado || liveDesactivado)();
    const conversacion = porTurnos
        ? "\n💬 **Conversación** es gratis y por turnos: habla cuando quieras y te contesto por voz."
        : "\n💬 **Conversación** es en directo: habla y te contesto al momento.";
    return `🎙️ **Voz**\nEscúchame, di algo en voz alta, mira la cola de lecturas, abre los sonidos o ponme de guardia.${conversacion}`;
}

/** El botón único de conversación: si hay una activa (gratis o en directo), permite colgarla. */
function botonConversacion(guildId, deps) {
    const activa = (deps.hayConversacionActiva || hayConversacionActiva)(guildId);
    return activa
        ? boton(IDS.conversacion, "📞 Colgar", ButtonStyle.Danger)
        : boton(IDS.conversacion, "💬 Conversación", ButtonStyle.Primary);
}

/** El payload del panel público: cabecera, estado, conexión, sonidos, conversación y guardia (con sitio para más). */
function pantallaPanel(guildId, deps = {}) {
    return {
        components: [
            contenedor(
                COLOR_AZUL,
                texto(textoCabecera(deps)),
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
                    botonConversacion(guildId, deps),
                    boton(IDS.frases, "⭐ Frases"),
                    boton(IDS.guardia, "🛡️ Guardia"),
                    boton(IDS.miVoz, "⚙️ Mi voz"),
                ),
            ),
        ],
        flags: FLAG_V2,
        allowedMentions: SIN_MENCIONES,
    };
}

module.exports = { pantallaPanel, textoEstado };
