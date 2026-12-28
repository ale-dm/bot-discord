// Límites de uso por día y por persona.

const db = require("../../core/db");
const { createLogger } = require("../../core/logger");

const log = createLogger("Ajustes");
function todayKey() {
    return new Date().toISOString().slice(0, 10);
}

function leerFila(guildId, scope, userId) {
    return db
        .prepare("SELECT lastTs, day, dayCount FROM action_limits WHERE guildId = ? AND scope = ? AND userId = ?")
        .get(guildId, scope, userId);
}

function estadoDeFila(row, cooldownSec, dailyLimit, now, today) {
    if (row && cooldownSec > 0) {
        const diff = now - Number(row.lastTs || 0);
        if (diff < cooldownSec * 1000) {
            return { ok: false, reason: "cooldown", retrySeconds: Math.ceil((cooldownSec * 1000 - diff) / 1000) };
        }
    }
    const countToday = row && row.day === today ? Number(row.dayCount || 0) : 0;
    if (dailyLimit > 0 && countToday >= dailyLimit) return { ok: false, reason: "daily" };
    return { ok: true };
}

/** Solo comprueba el límite, sin escribir ni consumir nada. */
function estadoLimite(guildId, scope, userId, options = {}) {
    if (!guildId || !scope || !userId) return { ok: true };
    const row = leerFila(guildId, scope, userId);
    const cooldownSec = Number(options.cooldownSec || 0);
    const dailyLimit = Number(options.dailyLimit || 0);
    return estadoDeFila(row, cooldownSec, dailyLimit, Number(options.now ?? Date.now()), todayKey());
}

function checkAndConsumeLimit(guildId, scope, userId, options = {}) {
    if (!guildId || !scope || !userId) return { ok: true };
    const cooldownSec = Number(options.cooldownSec || 0);
    const dailyLimit = Number(options.dailyLimit || 0);
    const now = Number(options.now ?? Date.now());
    const today = todayKey();
    const row = leerFila(guildId, scope, userId);
    const estado = estadoDeFila(row, cooldownSec, dailyLimit, now, today);
    if (!estado.ok) {
        if (estado.reason === "cooldown") log.info(`Límite ${scope}: ${userId} en cooldown (faltan ${estado.retrySeconds} s)`);
        else if (estado.reason === "daily") log.info(`Límite ${scope}: ${userId} alcanzó el cupo diario (${dailyLimit})`);
        return estado;
    }
    // Con consume: false solo se comprueba el cupo (p. ej. antes de hacer algo que puede fallar).
    if (options.consume === false) return estado;
    // Con marcarTiempo: false se cuenta la jugada en el cupo del día sin tocar la última vez (la que mide el cooldown).
    const countToday = row && row.day === today ? Number(row.dayCount || 0) : 0;
    const nextCount = row && row.day === today ? countToday + 1 : 1;
    const lastTs = options.marcarTiempo === false ? Number(row?.lastTs || 0) : now;
    db.prepare(
        `
        INSERT INTO action_limits (guildId, scope, userId, lastTs, day, dayCount)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(guildId, scope, userId) DO UPDATE SET
            lastTs = excluded.lastTs,
            day = excluded.day,
            dayCount = excluded.dayCount
    `,
    ).run(guildId, scope, userId, lastTs, today, nextCount);
    return { ok: true };
}

module.exports = { todayKey, estadoLimite, checkAndConsumeLimit };
