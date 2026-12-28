// ⚙️ Voz favorita por persona y servidor (#698): tabla `voz_favorita` (migración 116). Solo se guarda una voz del
// catálogo de Edge; una que ya no esté en VOCES_EDGE se ignora y se usa la del servidor.
const db = require("../core/db");
const { VOCES_EDGE } = require("../services/edgeTts");

const vozValida = (voz) => (VOCES_EDGE.some((v) => v.id === voz) ? voz : null);

/** La voz guardada de alguien en un servidor, o null si no tiene o ya no existe en el catálogo. */
function guardada(guildId, userId) {
    if (!guildId || !userId) return null;
    const fila = db.prepare("SELECT voz FROM voz_favorita WHERE guildId = ? AND userId = ?").get(String(guildId), String(userId));
    return vozValida(fila?.voz);
}

/** Guarda la voz si es del catálogo; devuelve la voz guardada o null si no vale. */
function guardar(guildId, userId, voz) {
    const v = vozValida(voz);
    if (!v || !guildId || !userId) return null;
    db.prepare(
        `INSERT INTO voz_favorita (guildId, userId, voz, actualizado) VALUES (?, ?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET voz = excluded.voz, actualizado = excluded.actualizado`,
    ).run(String(guildId), String(userId), v, Date.now());
    return v;
}

/** Quita la voz guardada; devuelve si había una fila. */
function quitar(guildId, userId) {
    if (!guildId || !userId) return false;
    return db.prepare("DELETE FROM voz_favorita WHERE guildId = ? AND userId = ?").run(String(guildId), String(userId)).changes > 0;
}

module.exports = { guardada, guardar, quitar };
