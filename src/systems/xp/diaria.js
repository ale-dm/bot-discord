// La XP final (con multiplicadores y racha) que cada persona ha ganado cada día, en hora de Madrid: lo que mira el tope
// diario (#352) y los logros de XP en un solo día (#383), además de los mensajes para el resumen mensual (#697). Se
// guardan dos meses para poder dar el mes anterior completo y la clasificación semanal (#391).
const db = require("../../core/db");
const { sumarDias } = require("../../core/zonaMadrid");
const estadisticas = require("../estadisticas");
const records = require("./records");

const DIAS_CONSERVADOS = 62;

// Sentencias preparadas una vez: esto se llama en cada mensaje y cada tick de voz.
const preparadas = new Map();
function sentencia(sql) {
    let s = preparadas.get(sql);
    if (!s) {
        s = db.prepare(sql);
        preparadas.set(sql, s);
    }
    return s;
}

/** La XP que lleva ganada alguien en un día («AAAA-MM-DD»). */
function xpDeHoy(guildId, userId, dia) {
    return sentencia("SELECT xp FROM xp_diaria WHERE guildId = ? AND userId = ? AND dia = ?").get(guildId, userId, dia)?.xp ?? 0;
}

/** Suma XP al día y devuelve el total de XP del día. */
function sumar(guildId, userId, dia, xp) {
    sentencia(
        `INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, ?, ?, ?)
         ON CONFLICT(guildId, userId, dia) DO UPDATE SET xp = xp + excluded.xp`,
    ).run(String(guildId), String(userId), dia, xp);
    // 📊 La XP del servidor por día, que no se borra a los dos meses (#538).
    if (xp) estadisticas.contar(guildId, "xp", xp);
    const total = xpDeHoy(guildId, userId, dia);
    if (xp > 0) records.actualizarXp(guildId, userId, dia, total);
    return total;
}

/** Suma mensajes al día en una sola escritura (para el resumen mensual, #697/#907). */
function sumarMensaje(guildId, userId, dia, n = 1) {
    sentencia(
        `INSERT INTO xp_diaria (guildId, userId, dia, mensajes) VALUES (?, ?, ?, ?)
         ON CONFLICT(guildId, userId, dia) DO UPDATE SET mensajes = mensajes + excluded.mensajes`,
    ).run(String(guildId), String(userId), dia, n);
}

/** Borra los días de hace más de dos meses. */
function limpiar(hoy) {
    return sentencia("DELETE FROM xp_diaria WHERE dia < ?").run(sumarDias(hoy, -DIAS_CONSERVADOS)).changes;
}

module.exports = { DIAS_CONSERVADOS, xpDeHoy, sumar, sumarMensaje, limpiar };
