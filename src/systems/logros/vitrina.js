// ⭐ Vitrina de logros del perfil (#690): hasta 3 logros completados para enseñar en /perfil. Solo se guardan logros
// conseguidos; al mostrarla a otra persona se aplican las mismas reglas de privacidad de Plex que en el resto del perfil.
const db = require("../../core/db");
const achievements = require("../achievementsSystem");
const plexTrofeos = require("../plexTrofeos");
const { createLogger } = require("../../core/logger");

const log = createLogger("Vitrina");
const MAX = 3;

/** Los ids elegidos para la vitrina, en orden. */
function obtener(guildId, userId) {
    return db
        .prepare("SELECT achievementId FROM perfil_vitrina WHERE guildId = ? AND userId = ? ORDER BY posicion ASC")
        .all(String(guildId), String(userId))
        .map((r) => r.achievementId);
}

/** Los logros que esa persona ya ha conseguido y puede enseñar (incluidos los de Plex que tenga). */
function elegibles(guildId, userId) {
    const opciones = plexTrofeos.opcionesPerfil(guildId, userId, true);
    return achievements.listUserAchievements(guildId, userId, opciones).filter((a) => a.completed);
}

/** Guarda la vitrina (0 a 3 ids de logros completados). Devolver `ok: false` no toca lo que ya hubiera. */
function fijar(guildId, userId, ids) {
    const lista = [...new Set((Array.isArray(ids) ? ids : []).map(String).filter(Boolean))];
    if (lista.length > MAX) return { ok: false, msg: `Puedes enseñar como mucho ${MAX} logros en la vitrina.` };
    const validos = new Set(elegibles(guildId, userId).map((a) => a.id));
    if (lista.some((id) => !validos.has(id))) return { ok: false, msg: "Solo puedes enseñar logros que ya hayas conseguido." };
    db.transaction(() => {
        db.prepare("DELETE FROM perfil_vitrina WHERE guildId = ? AND userId = ?").run(String(guildId), String(userId));
        const insertar = db.prepare("INSERT INTO perfil_vitrina (guildId, userId, posicion, achievementId) VALUES (?, ?, ?, ?)");
        lista.forEach((id, i) => insertar.run(String(guildId), String(userId), i, id));
    })();
    log.info(`${userId} eligió ${lista.length} logros para su vitrina en ${guildId}`);
    return { ok: true, ids: lista };
}

/** Los logros visibles de la vitrina de `targetId` para quien mira (`propio` = es su propio perfil). */
function visibles(guildId, targetId, propio = false) {
    const ids = obtener(guildId, targetId);
    if (!ids.length) return [];
    const opciones = plexTrofeos.opcionesPerfil(guildId, targetId, propio);
    const porId = new Map(
        achievements
            .listUserAchievements(guildId, targetId, opciones)
            .filter((a) => a.completed)
            .map((a) => [a.id, a]),
    );
    return ids.map((id) => porId.get(id)).filter(Boolean);
}

module.exports = { MAX, obtener, elegibles, fijar, visibles };
