const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { pantallaAdmin, boton, fila, filaBotones } = require("../pantallaAdmin");
const { PAGINAS_CONFIG, SELECTOR_IR, OPCIONES_CONFIG, entradasConfig, buildConfigHome } = require("./configVista");
const { CAMPOS_JUEGO, JUEGOS_POR_CAMPO } = require("./casinoJuegos");
const { fmtNumero } = require("../../core/formato");
const { buildDuendePanel, mostrarDuende, responderAlOrigenDuende } = require("./duendeVista");
const { buildCriptoPanel, mostrarCripto } = require("./criptoVista");
const { buildCasinoPanel, mostrarCasino } = require("./casinoVista");
const { buildTiendaPanel, mostrarTienda } = require("./tiendaVista");
const { buildAclPanel, mostrarAcl } = require("./aclVista");
const { buildLogrosPanel, mostrarLogros } = require("./logrosVista");

function navRow() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_cfg_home").setLabel("⚙️ Config Global").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_home").setLabel("◀ Panel principal").setStyle(ButtonStyle.Secondary),
    );
}
const hora = (h) => `${String(h).padStart(2, "0")}:00`;

const filaEventoXp = (xp) =>
    fila({
        titulo: "⚡ Happy hour de XP",
        resumen: xp.activo
            ? [
                  `Cada día de ${hora(xp.desde)} a ${hora(xp.hasta)}: XP **×${fmtNumero(xp.mult)}**${xp.enMarcha ? " · 🟢 **en marcha**" : ""}`,
                  "Encima del multiplicador global y antes del bonus de racha.",
              ]
            : ["Desactivada"],
        boton: boton("paneladmin_cfg_eventos_xp", "✏️ Editar", ButtonStyle.Primary),
    });

const filaEventoCasino = (casino) =>
    fila({
        titulo: "🎰 Fin de semana del casino",
        resumen: casino.activo
            ? [
                  `Sábado y domingo: premio neto de cada victoria al **${fmtNumero(casino.pct)} %**${casino.enMarcha ? " · 🟢 **en marcha**" : ""}`,
                  "Encima del RTP de cada juego (blackjack, tragaperras, ruleta, adivinar y rasca y gana).",
              ]
            : ["Desactivado"],
        boton: boton("paneladmin_cfg_eventos_casino", "✏️ Editar", ButtonStyle.Primary),
    });

/** 🎉 Eventos temporales en V2: happy hour de XP y fin de semana del casino, y si están en marcha ahora. */
function buildEventosPanel(guildId, { gremio = "", aviso = "" } = {}) {
    const { xp, casino } = require("../../systems/eventos").estado(guildId);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🎉 Eventos temporales",
        tituloDibujo: "EVENTOS TEMPORALES",
        detalle: "Happy hour de XP y fin de semana del casino",
        gremio,
        bloques: [
            aviso,
            "Durante un rato, los multiplicadores suben solos (hora de Madrid). La gente lo ve en /perfil (la happy hour) y en " +
                "/casino → 🎰 Casino (el fin de semana).",
        ].filter(Boolean),
        elementos: [filaEventoXp(xp), filaEventoCasino(casino)],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

module.exports = {
    CAMPOS_JUEGO,
    JUEGOS_POR_CAMPO,
    navRow,
    PAGINAS_CONFIG,
    SELECTOR_IR,
    OPCIONES_CONFIG,
    entradasConfig,
    buildConfigHome,
    hora,
    buildDuendePanel,
    mostrarDuende,
    responderAlOrigenDuende,
    buildCriptoPanel,
    mostrarCripto,
    buildCasinoPanel,
    mostrarCasino,
    buildTiendaPanel,
    mostrarTienda,
    buildAclPanel,
    mostrarAcl,
    buildLogrosPanel,
    mostrarLogros,
    buildEventosPanel,
};
