// 🎰 Config Global → Casino (#1356): pantalla V2 por filas de ajustes, cada una con su botón (límites, RTP, topes y
// cooldowns por juego) y vuelta a Config Global y al panel. Se conservan los mismos ids, formularios, permisos y
// auditoría; los valores con decimales se enseñan tal cual están guardados.
const { ButtonStyle } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const { JUEGOS_CASINO } = require("../../systems/guildSettings/definicion");
const { NOMBRES_JUEGO } = require("./casinoJuegos");
const { pantallaAdmin, responderPantallaAdmin, boton, fila, filaBotones } = require("../pantallaAdmin");

const DESCRIPCION =
    "Configura apuesta mínima/máxima, cooldown global, límites diarios y RTP por juego, y un tope de apuesta y un " +
    "cooldown propios para cada juego.\n\n_El RTP escala el **premio neto** de cada victoria (100% = sin cambios, " +
    "50% = la mitad de premio, 150% = 1.5x premio). Nunca afecta la probabilidad de ganar ni la apuesta devuelta en " +
    "un empate._";

const gremioDe = (interaction) => interaction.guild?.name || "";

function filaLimites(c) {
    return fila({
        titulo: "💰 Límites y frecuencia",
        resumen: [
            `Apuesta: **${c.min_bet} – ${c.max_bet}**`,
            `Cooldown global: **${c.global_cooldown_sec}s** · Límite diario: **${c.daily_limit || "∞"}**`,
        ],
        boton: boton("paneladmin_cfg_casino_limits", "✏️ Editar", ButtonStyle.Primary),
    });
}

function filaRtp(c) {
    return fila({
        titulo: "🎲 RTP",
        resumen: [
            `Blackjack **${c.rtp_blackjack} %** · Tragaperras **${c.rtp_tragaperras} %**`,
            `Ruleta **${c.rtp_ruleta} %** · Adivinar **${c.rtp_adivinar} %**`,
            `Rasca y gana **${c.rtp_rasca} %**`,
        ],
        boton: boton("paneladmin_cfg_casino_rtp", "✏️ Editar", ButtonStyle.Secondary),
    });
}

/** Una línea por juego con su valor propio, o «general»/«global» cuando no lo tiene (#460, #461). */
function lineasPorJuego(c, campo, vacio) {
    return JUEGOS_CASINO.map((juego) => {
        const valor = Number(c[`${campo}_${juego}`] || 0);
        const textoValor = valor > 0 ? `${valor}${campo === "cooldown_sec" ? "s" : ""}` : vacio;
        return `${NOMBRES_JUEGO[juego]}: **${textoValor}**`;
    });
}

function filaTopes(c) {
    return fila({
        titulo: "🎯 Tope de apuesta por juego",
        resumen: lineasPorJuego(c, "max_bet", "general"),
        boton: boton("paneladmin_cfg_casino_topes", "✏️ Editar", ButtonStyle.Secondary),
    });
}

function filaEsperas(c) {
    return fila({
        titulo: "⏱️ Cooldown por juego",
        resumen: lineasPorJuego(c, "cooldown_sec", "global"),
        boton: boton("paneladmin_cfg_casino_esperas", "✏️ Editar", ButtonStyle.Secondary),
    });
}

/** Pantalla V2 de 🎰 Casino: una fila por apartado con su botón y el detalle por juego. */
function buildCasinoPanel(guildId, { gremio = "", aviso = "" } = {}) {
    const c = guildSettings.getSettings(guildId).casino;
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🎰 Casino",
        tituloDibujo: "CASINO",
        detalle: "Límites, RTP y reglas por juego",
        gremio,
        bloques: [aviso, DESCRIPCION].filter(Boolean),
        elementos: [filaLimites(c), filaRtp(c), filaTopes(c), filaEsperas(c)],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Abre la pantalla del Casino editando el panel, con su cabecera dibujada. */
async function mostrarCasino(interaction) {
    await responderPantallaAdmin(interaction, () => buildCasinoPanel(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

module.exports = { buildCasinoPanel, mostrarCasino };
