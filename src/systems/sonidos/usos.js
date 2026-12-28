// 📊 Los sonidos por persona (#647). Solo cuenta lo que alguien pide a propósito (no los eventos ni los de entrada).
const db = require("../../core/db");
const { filtrar } = require("../miembrosPresentes");

const apuntar = (sonidoId, userId) =>
    db
        .prepare(
            "INSERT INTO sonido_usos (sonidoId, userId, veces) VALUES (?, ?, 1) ON CONFLICT (sonidoId, userId) DO UPDATE SET veces = veces + 1",
        )
        .run(Number(sonidoId), String(userId));

/** Los que más pone esa persona en el servidor: [{ nombre, veces }]. */
const topDe = (guildId, userId, limite = 5) =>
    db
        .prepare(
            "SELECT s.nombre, u.veces FROM sonido_usos u JOIN sonidos s ON s.id = u.sonidoId WHERE s.guildId = ? AND u.userId = ? ORDER BY u.veces DESC, s.nombre COLLATE NOCASE LIMIT ?",
        )
        .all(String(guildId), String(userId), limite);

/** Quién más lanza sonidos en el servidor: [{ userId, veces }]. */
const quienMas = (guildId, limite = 5, presentes = null) => {
    const sql =
        "SELECT u.userId, SUM(u.veces) AS veces FROM sonido_usos u JOIN sonidos s ON s.id = u.sonidoId WHERE s.guildId = ? GROUP BY u.userId ORDER BY veces DESC";
    if (!presentes) return db.prepare(`${sql} LIMIT ?`).all(String(guildId), limite);
    return filtrar(db.prepare(sql).all(String(guildId)), presentes).slice(0, limite);
};

/** La persona que más ha puesto cada sonido: Map(sonidoId -> userId). */
function favoritoDe(guildId, presentes = null) {
    const filas = filtrar(
        db
            .prepare(
                "SELECT u.sonidoId, u.userId FROM sonido_usos u JOIN sonidos s ON s.id = u.sonidoId WHERE s.guildId = ? ORDER BY u.veces, u.userId",
            )
            .all(String(guildId)),
        presentes,
    );
    // Ordenado de menos a más: la última fila de cada sonido es la que manda.
    return new Map(filas.map((f) => [f.sonidoId, f.userId]));
}

module.exports = { apuntar, topDe, quienMas, favoritoDe };
