// 🚪 Sonidos por persona de entrada y salida: la fila, la elección, la presencia y el enfriamiento, con la tabla como parámetro.
const db = require("../../core/db");
const sonidos = require("../sonidos");
const presencia = require("../presencia");

// Entre dos eventos de la misma persona, para que salir y volver a entrar no lo repita.
const COOLDOWN_MS = 5 * 60 * 1000;

/** Crea las operaciones de una tabla `sonido_entrada` o `sonido_salida`. */
function crear(tabla) {
    const ultimas = new Map(); // `${guildId}:${userId}` -> ms del último evento que sonó

    /** El sonido de esa persona, o null. */
    const actual = (guildId, userId) => {
        const fila = db.prepare(`SELECT sonidoId FROM ${tabla} WHERE guildId = ? AND userId = ?`).get(String(guildId), String(userId));
        return fila ? sonidos.obtener(guildId, fila.sonidoId) : null;
    };

    const elegir = (guildId, userId, sonidoId) => {
        db.prepare(
            `INSERT INTO ${tabla} (guildId, userId, sonidoId) VALUES (?, ?, ?) ON CONFLICT (guildId, userId) DO UPDATE SET sonidoId = excluded.sonidoId`,
        ).run(String(guildId), String(userId), Number(sonidoId));
    };

    const quitar = (guildId, userId) => {
        db.prepare(`DELETE FROM ${tabla} WHERE guildId = ? AND userId = ?`).run(String(guildId), String(userId));
    };

    /** La presencia del bot si está justo en ese canal, o null. */
    const presenciaEn = (guildId, canalId, deps) => {
        const p = (deps.presencia || presencia.actual)(guildId);
        return p && p.canalId === canalId ? p : null;
    };

    /** Anota el evento si pasa el enfriamiento; false si aún no toca. */
    const pasarCooldown = (guildId, userId, deps) => {
        const clave = `${guildId}:${userId}`;
        const ahora = deps.ahora ?? Date.now();
        if (ahora - (ultimas.get(clave) ?? -COOLDOWN_MS) < COOLDOWN_MS) return false;
        ultimas.set(clave, ahora);
        return true;
    };

    const reiniciar = () => ultimas.clear();

    return { actual, elegir, quitar, presenciaEn, pasarCooldown, reiniciar };
}

module.exports = { COOLDOWN_MS, crear };
