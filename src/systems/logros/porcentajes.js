// 📊 Porcentaje de miembros con actividad que tiene cada logro (#689): la base son los que están en xp_users más quien
// tenga algún logro completado, para enseñar lo raro que es cada logro en /perfil → 🏅 Logros.
const db = require("../../core/db");

/** Miembros con actividad en el servidor: los de xp_users y quien tenga algún logro completado. */
function miembrosActivos(guildId) {
    return db
        .prepare(
            `SELECT COUNT(*) AS n FROM (
                SELECT userId FROM xp_users WHERE guildId = ?
                UNION
                SELECT userId FROM achievements_progress WHERE guildId = ? AND completedAt IS NOT NULL
             )`,
        )
        .get(String(guildId), String(guildId)).n;
}

/**
 * % de cada logro: los de categoría Plex usan la base de `plexTrofeos.rarezas` (vinculados a Plex) y el resto, los
 * miembros con actividad del servidor, con mínimo 1 si alguien lo tiene (#689/#907).
 */
function porcentajesLogros(guildId) {
    const total = miembrosActivos(guildId);
    const mapa = new Map();
    if (total) {
        const filas = db
            .prepare(
                `SELECT achievementId, COUNT(DISTINCT userId) AS n FROM achievements_progress
                 WHERE guildId = ? AND completedAt IS NOT NULL GROUP BY achievementId`,
            )
            .all(String(guildId));
        for (const f of filas) mapa.set(f.achievementId, Math.max(1, Math.round((f.n / total) * 100)));
    }
    const plex = require("../plexTrofeos").rarezas(guildId);
    for (const a of require("../achievementsSystem").getCatalog(guildId)) {
        if (a.category !== "plex") continue;
        if (plex.has(a.id)) mapa.set(a.id, plex.get(a.id));
        else mapa.delete(a.id);
    }
    return mapa;
}

module.exports = { miembrosActivos, porcentajesLogros };
