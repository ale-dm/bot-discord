// Los juegos del casino con tope de apuesta y cooldown propios (#460, #461): una sola tabla, en el orden de
// JUEGOS_CASINO, de la que salen el campo del formulario y los nombres corto (panel) y largo (formulario).
const { JUEGOS_CASINO } = require("../../systems/guildSettings/definicion");

const DATOS_JUEGO = {
    blackjack: { campo: "bj", nombre: "Blackjack", corto: "Blackjack" },
    tragaperras: { campo: "slots", nombre: "Tragaperras", corto: "Tragaperras" },
    ruleta: { campo: "ruleta", nombre: "Ruleta", corto: "Ruleta" },
    ppt: { campo: "ppt", nombre: "Piedra, papel o tijera", corto: "PPT" },
    adivinar: { campo: "adivinar", nombre: "Adivinar la carta", corto: "Adivinar" },
};

const JUEGOS = JUEGOS_CASINO.map((juego) => ({
    juego,
    ...(DATOS_JUEGO[juego] || { campo: juego, nombre: juego, corto: juego }),
}));
const CAMPOS_JUEGO = JUEGOS.map((j) => [j.campo, j.juego, j.nombre]);
const JUEGOS_POR_CAMPO = Object.fromEntries(JUEGOS.map((j) => [j.campo, j.juego]));
const NOMBRES_JUEGO = Object.fromEntries(JUEGOS.map((j) => [j.juego, j.corto]));

module.exports = { CAMPOS_JUEGO, JUEGOS_POR_CAMPO, NOMBRES_JUEGO };
