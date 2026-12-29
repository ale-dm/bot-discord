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

/** Top de un ranking del mes natural, sumando `columna` de una tabla diaria; empates por `userId`. */
function getTopMes(tabla, columna, alias, guildId, limit, ahora, presentes) {
    const sql = `SELECT userId, SUM(${columna}) AS ${alias} FROM ${tabla}
             WHERE guildId = ? AND dia LIKE ? GROUP BY userId HAVING SUM(${columna}) > 0
             ORDER BY ${alias} DESC, userId ASC`;
    const mes = prefijoMes(ahora);
    if (!presentes) return db.prepare(`${sql} LIMIT ?`).all(String(guildId), mes, limit);
    return filtrar(db.prepare(sql).all(String(guildId), mes), presentes).slice(0, limit);
}

/** El puesto y el total del mes de alguien en una tabla diaria, o null si no tiene nada este mes. */
function puestoMes(tabla, columna, alias, guildId, userId, ahora, presentes) {
    if (!dentro(presentes, userId)) return null;
    const mes = prefijoMes(ahora);
    const fila = db
        .prepare(`SELECT COALESCE(SUM(${columna}), 0) AS ${alias} FROM ${tabla} WHERE guildId = ? AND userId = ? AND dia LIKE ?`)
        .get(String(guildId), String(userId), mes);
    if (!fila || fila[alias] <= 0) return null;
    let delante;
    const agrupado = `SELECT userId, SUM(${columna}) AS ${alias} FROM ${tabla} WHERE guildId = ? AND dia LIKE ? GROUP BY userId HAVING SUM(${columna}) > 0`;
    if (presentes) {
        const filas = db.prepare(agrupado).all(String(guildId), mes);
        delante = contarMayores(filas, presentes, alias, fila[alias]);
    } else {
        delante = db.prepare(`SELECT COUNT(*) AS n FROM (${agrupado}) WHERE ${alias} > ?`).get(String(guildId), mes, fila[alias]).n;
    }
    return { puesto: delante + 1, [alias]: fila[alias] };
}

/** 📆 Top de la XP ganada en el mes en curso (#996), sumando `xp_diaria`. */
function getTopXpMes(guildId, limit = 10, ahora = Date.now(), presentes = null) {
    return getTopMes("xp_diaria", "xp", "xp", guildId, limit, ahora, presentes);
}

/** El puesto y la XP del mes de alguien, o null si no ha ganado XP este mes (#996). */
function puestoXpMes(guildId, userId, ahora = Date.now(), presentes = null) {
    return puestoMes("xp_diaria", "xp", "xp", guildId, userId, ahora, presentes);
}

module.exports = { getXpMesActual, getTopXpMes, puestoXpMes, getTopMes, puestoMes };
