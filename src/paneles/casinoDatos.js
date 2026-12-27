// Consultas de las estadísticas del casino que pintan la portada y las pantallas de texto (#1010).
const repo = require("../repositorios/casino");
const { EMOJI } = require("./casinoComun");

// Con `juego`, solo las partidas de ese juego (la tragaperras antiguas se guardaban como "slots").
function filtroJuego(juego) {
    if (!juego) return { sql: "", params: [] };
    return juego === "tragaperras"
        ? { sql: " AND juego IN ('tragaperras', 'slots')", params: [] }
        : { sql: " AND juego = ?", params: [juego] };
}

function getUserStats(userId, juego = null) {
    const f = filtroJuego(juego);
    return repo.resumenJugador(userId, f.sql, f.params) || { total: 0, apostado: 0, ganancia: 0, mejor: 0, wins: 0, losses: 0 };
}

function getFavoriteGame(userId) {
    const row = repo.juegoFavorito(userId);
    if (!row) return null;
    const norm = row.juego === "slots" ? "tragaperras" : row.juego;
    return `${EMOJI[norm] || "🎲"} ${norm.charAt(0).toUpperCase() + norm.slice(1)} (${row.cnt})`;
}

function getLastGames(userId, n = 5) {
    return repo.ultimasPartidas(userId, n);
}

module.exports = { filtroJuego, getUserStats, getFavoriteGame, getLastGames };
