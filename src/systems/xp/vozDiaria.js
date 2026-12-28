// Segundos en voz por persona y día (hora de Madrid), para las horas del mes de /perfil (#686). Se rellena donde se
// suma el acumulado `xp_users.voz_segundos` (systems/xp/actividad). El pasado no se puede recuperar.
const db = require("../../core/db");
const { madridDateStr } = require("./rachas");
const records = require("./records");

/** Los segundos en voz de un día («AAAA-MM-DD»). */
function segundosDeHoy(guildId, userId, dia) {
    return (
        db.prepare("SELECT segundos FROM xp_voz_diaria WHERE guildId = ? AND userId = ? AND dia = ?").get(guildId, String(userId), dia)
            ?.segundos ?? 0
    );
}

/** Suma segundos en voz al día de Madrid de `ahora` y devuelve el total del día. */
function sumarHoy(guildId, userId, segundos, ahora = Date.now()) {
    if (!(segundos > 0)) return segundosDeHoy(guildId, userId, madridDateStr(new Date(ahora)));
    const dia = madridDateStr(new Date(ahora));
    db.prepare(
        `INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, ?, ?)
         ON CONFLICT(guildId, userId, dia) DO UPDATE SET segundos = segundos + excluded.segundos`,
    ).run(guildId, String(userId), dia, Math.floor(segundos));
    const total = segundosDeHoy(guildId, userId, dia);
    records.actualizarVoz(guildId, userId, dia, total);
    return total;
}

/** Los segundos en voz de alguien en el mes de un día («AAAA-MM-DD», hora de Madrid). */
function segundosDelMes(guildId, userId, dia) {
    return db
        .prepare("SELECT COALESCE(SUM(segundos), 0) AS s FROM xp_voz_diaria WHERE guildId = ? AND userId = ? AND dia LIKE ?")
        .get(guildId, String(userId), `${dia.slice(0, 7)}-%`).s;
}

/** El primer día con datos de voz del servidor, o null si no hay. */
function primerDia(guildId) {
    return db.prepare("SELECT MIN(dia) AS d FROM xp_voz_diaria WHERE guildId = ?").get(String(guildId))?.d || null;
}

/** Los segundos del mes en curso de alguien, el día de Madrid y desde qué día el servidor tiene datos (#686). */
function resumenMes(guildId, userId, ahora = Date.now()) {
    const dia = madridDateStr(new Date(ahora));
    return { dia, segundosDelMes: segundosDelMes(guildId, userId, dia), desde: primerDia(guildId) };
}

module.exports = { segundosDeHoy, sumarHoy, segundosDelMes, primerDia, resumenMes };
