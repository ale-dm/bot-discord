// 🥷 Devoluciones al sitio del que salió el dinero: cuánto de cada cobro que se puede devolver se pagó con dinero negro. Lo que
// ya estaba en juego antes de esta migración queda a 0 y se devuelve al efectivo, como hasta ahora.
const { addColumnIfMissing } = require("./index");

const TABLAS = [
    "apuestas_usuario",
    "combinadas",
    "sistemas",
    "quiniela_apuestas",
    "exchange_ordenes",
    "exchange_cruces",
    "bingo_jugadores",
    "casino_partidas_activas",
];

function up(db) {
    for (const tabla of TABLAS) addColumnIfMissing(db, tabla, "negro", "INTEGER NOT NULL DEFAULT 0");
}

module.exports = { up };
