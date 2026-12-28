// 📆 Ranking de la XP ganada en el mes en curso (#996), a partir de xp_diaria (hora de Madrid). El mes cuenta desde
// el día 1 y solo entra quien ha ganado XP (las filas con solo mensajes no cuentan).
const db = require("../../core/db");
const { madridDateStr } = require("./rachas");
const { primerDia } = require("./evolucion");
const { filtrar, dentro, contarMayores } = require("../miembrosPresentes");

const prefijoMes = (ahora) => `${madridDateStr(new Date(ahora)).slice(0, 7)}-%`;

/** El día de Madrid del mes en curso y desde qué día hay XP guardada en el servidor (#996). */
function getXpMesActual(guildId, ahora = Date.now()) {
    return { dia: madridDateStr(new Date(ahora)), desde: primerDia(guildId) };
}

/** 📆 Top de la XP ganada en el mes en curso (#996), sumando `xp_diaria`. */
function getTopXpMes(guildId, limit = 10, ahora = Date.now(), presentes = null) {
    const sql = `SELECT userId, SUM(xp) AS xp FROM xp_diaria
             WHERE guildId = ? AND dia LIKE ? GROUP BY userId HAVING SUM(xp) > 0
             ORDER BY xp DESC, userId ASC`;
    const mes = prefijoMes(ahora);
    if (!presentes) return db.prepare(`${sql} LIMIT ?`).all(String(guildId), mes, limit);
    return filtrar(db.prepare(sql).all(String(guildId), mes), presentes).slice(0, limit);
}

/** El puesto y la XP del mes de alguien, o null si no ha ganado XP este mes (#996). */
function puestoXpMes(guildId, userId, ahora = Date.now(), presentes = null) {
    if (!dentro(presentes, userId)) return null;
    const mes = prefijoMes(ahora);
    const fila = db
        .prepare("SELECT COALESCE(SUM(xp), 0) AS xp FROM xp_diaria WHERE guildId = ? AND userId = ? AND dia LIKE ?")
        .get(String(guildId), String(userId), mes);
    if (!fila || fila.xp <= 0) return null;
    let delante;
    if (presentes) {
        const filas = db
            .prepare(
                `SELECT userId, SUM(xp) AS xp FROM xp_diaria
                 WHERE guildId = ? AND dia LIKE ? GROUP BY userId HAVING SUM(xp) > 0`,
            )
            .all(String(guildId), mes);
        delante = contarMayores(filas, presentes, "xp", fila.xp);
    } else {
        delante = db
            .prepare(
                `SELECT COUNT(*) AS n FROM (
                    SELECT userId, SUM(xp) AS xp FROM xp_diaria
                    WHERE guildId = ? AND dia LIKE ? GROUP BY userId HAVING SUM(xp) > 0
                 ) WHERE xp > ?`,
            )
            .get(String(guildId), mes, fila.xp).n;
    }
    return { puesto: delante + 1, xp: fila.xp };
}

module.exports = { getXpMesActual, getTopXpMes, puestoXpMes };
