// Rankings de logros completados por servidor (#693, #991), filtrables por quién sigue en el servidor.
const db = require("../../core/db");
const { filtrar, dentro } = require("../miembrosPresentes");

function getTopUsers(catalog, guildId, limit = 10, presentes = null) {
    if (!catalog.length) return [];
    const ids = catalog.map((a) => a.id);
    const placeholders = ids.map(() => "?").join(",");
    const sql = `SELECT userId, COUNT(*) AS completed,
                 COALESCE(SUM(CASE WHEN claimedAt IS NOT NULL THEN 1 ELSE 0 END), 0) AS claimed
                 FROM achievements_progress
                 WHERE guildId = ? AND completedAt IS NOT NULL AND achievementId IN (${placeholders})
                 GROUP BY userId ORDER BY completed DESC, claimed DESC, userId ASC`;
    const max = Math.max(1, Math.min(25, Number(limit) || 10));
    if (!presentes) return db.prepare(`${sql} LIMIT ?`).all(guildId, ...ids, max);
    return filtrar(db.prepare(sql).all(guildId, ...ids), presentes).slice(0, max);
}

function getTopPosition(catalog, guildId, userId, presentes = null) {
    if (!catalog.length) return null;
    const uid = String(userId);
    if (!dentro(presentes, uid)) return null;
    const ids = catalog.map((a) => a.id);
    const placeholders = ids.map(() => "?").join(",");
    const consulta = (where) => `
        SELECT userId, COUNT(*) AS completed, COALESCE(SUM(CASE WHEN claimedAt IS NOT NULL THEN 1 ELSE 0 END), 0) AS claimed
        FROM achievements_progress
        WHERE guildId = ? AND completedAt IS NOT NULL AND achievementId IN (${placeholders})${where}
        GROUP BY userId`;
    const mio = db.prepare(consulta(" AND userId = ?")).get(guildId, ...ids, uid);
    if (!mio) return null;
    let delante;
    if (presentes) {
        const filas = filtrar(db.prepare(consulta("")).all(guildId, ...ids), presentes);
        delante = filas.filter(
            (f) =>
                f.completed > mio.completed ||
                (f.completed === mio.completed && (f.claimed > mio.claimed || (f.claimed === mio.claimed && String(f.userId) < uid))),
        ).length;
    } else {
        delante = db
            .prepare(
                `SELECT COUNT(*) AS n FROM (${consulta("")}) t
                 WHERE t.completed > ? OR (t.completed = ? AND (t.claimed > ? OR (t.claimed = ? AND t.userId < ?)))`,
            )
            .get(guildId, ...ids, mio.completed, mio.completed, mio.claimed, mio.claimed, uid).n;
    }
    return { puesto: delante + 1, completed: mio.completed, claimed: mio.claimed };
}

/** Todos los que tienen algún logro completado, en el mismo orden que getTopUsers y sin tope de cantidad (#694). */
function getTodos(catalog, guildId, presentes = null) {
    if (!catalog.length) return [];
    const ids = catalog.map((a) => a.id);
    const placeholders = ids.map(() => "?").join(",");
    const sql = `SELECT userId, COUNT(*) AS completed,
                 COALESCE(SUM(CASE WHEN claimedAt IS NOT NULL THEN 1 ELSE 0 END), 0) AS claimed
                 FROM achievements_progress
                 WHERE guildId = ? AND completedAt IS NOT NULL AND achievementId IN (${placeholders})
                 GROUP BY userId ORDER BY completed DESC, claimed DESC, userId ASC`;
    if (!presentes) return db.prepare(sql).all(guildId, ...ids);
    return filtrar(db.prepare(sql).all(guildId, ...ids), presentes);
}

module.exports = { getTopUsers, getTopPosition, getTodos };
