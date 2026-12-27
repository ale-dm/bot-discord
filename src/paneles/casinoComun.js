// Piezas comunes del panel de casino: nombres y emojis de cada juego, su color, el botón de volver, la fila de importes
// y la de "sacar del banco". Las usan la portada, las pantallas de texto y los selectores de la ruleta.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, SeparatorBuilder, SeparatorSpacingSize } = require("discord.js");
const casinoTx = require("../systems/casinoTransactions");
const { botonSacar } = require("./economia");
const dinero = require("../systems/dinero");
const { formatoNumero } = require("../systems/casino/dibujo");

const EMOJI = {
    blackjack: "🃏",
    tragaperras: "🎰",
    slots: "🎰",
    ruleta: "🎡",
    adivinar: "🔮",
    ppt: "✂️",
    rasca: "🎟️",
    doble_o_nada: "🎲",
    apuestas: "⚽",
    quiniela: "📋",
};
const NOMBRE = {
    blackjack: "Blackjack",
    tragaperras: "Tragaperras",
    ruleta: "Ruleta",
    adivinar: "Adivinar",
    ppt: "Piedra, papel o tijera",
    rasca: "Rasca y gana",
    doble_o_nada: "Doble o nada",
};
const MONTOS = [50, 100, 500, 1000, 5000];

// Un color por juego, sacado de la escena ya dibujada de cada uno (#1010).
const COLORES_JUEGO = {
    tragaperras: 0x6a2390,
    blackjack: 0x1b8a55,
    ruleta: 0xc8232c,
    adivinar: 0x23609e,
    ppt: 0x1d7f7a,
    rasca: 0xb0832a,
    doble_o_nada: 0x9c2233,
};
const COLOR_PORTADA = 0x8e44ad;

const colorJuego = (juego) => COLORES_JUEGO[juego] ?? COLOR_PORTADA;

// El 💵 efectivo, con lo que se juega.
function getSaldo(userId) {
    return casinoTx.obtenerSaldo(userId);
}

// «💵 12.480 en efectivo», como en las muestras.
function textoEfectivo(saldo) {
    return `💵 **${formatoNumero(saldo)}** en efectivo`;
}

function separador() {
    return new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
}

// "💵 Sacar del banco" (vuelve a esta pantalla después) si hay algo en el banco.
function filaSacar(userId, volver, ...otros) {
    const fila = new ActionRowBuilder().addComponents(...otros);
    if (dinero.banco(userId) > 0) fila.addComponents(botonSacar(volver));
    return fila;
}

function backBtn() {
    return new ButtonBuilder().setCustomId("casino_home").setLabel("◄ Casino").setStyle(ButtonStyle.Secondary);
}

// Una fila con un botón por importe (desactivados los que no se puede pagar).
function filaMontos(saldo, customId) {
    return new ActionRowBuilder().addComponents(
        ...MONTOS.map((m) =>
            new ButtonBuilder()
                .setCustomId(customId(m))
                .setLabel(formatoNumero(m))
                .setStyle(m <= 100 ? ButtonStyle.Secondary : m <= 500 ? ButtonStyle.Primary : ButtonStyle.Danger)
                .setDisabled(saldo < m),
        ),
    );
}

module.exports = {
    EMOJI,
    NOMBRE,
    MONTOS,
    COLORES_JUEGO,
    COLOR_PORTADA,
    colorJuego,
    getSaldo,
    textoEfectivo,
    separador,
    filaSacar,
    backBtn,
    filaMontos,
};
