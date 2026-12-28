// 🖼️ Estilo elegido para la tarjeta de 👤 Perfil (#692), por servidor y persona. Guarda solo la clave del estilo;
// la validación de si el rango está alcanzado la hace la capa del panel, que conoce los títulos del servidor.
const db = require("../core/db");

function leer(guildId, userId) {
    const fila = db.prepare("SELECT estilo FROM perfil_tarjeta WHERE guildId = ? AND userId = ?").get(String(guildId), String(userId));
    return fila ? fila.estilo : null;
}

function guardar(guildId, userId, estilo) {
    db.prepare(
        `INSERT INTO perfil_tarjeta (guildId, userId, estilo) VALUES (?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET estilo = excluded.estilo`,
    ).run(String(guildId), String(userId), String(estilo));
    return estilo;
}

function borrar(guildId, userId) {
    db.prepare("DELETE FROM perfil_tarjeta WHERE guildId = ? AND userId = ?").run(String(guildId), String(userId));
}

module.exports = { leer, guardar, borrar };
