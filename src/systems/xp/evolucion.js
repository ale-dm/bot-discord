// 📈 Evolución de la XP de los últimos 30 días de una persona (#685), a partir de xp_diaria (hora de Madrid).
// Si el servidor empezó a guardar xp_diaria dentro de la ventana, se dice cuántos días hay y desde cuándo.
const db = require("../../core/db");
const { sumarDias } = require("../../core/zonaMadrid");
const { madridDateStr } = require("./rachas");

const DIAS_MOSTRADOS = 30;
const BARRAS = "▁▂▃▄▅▆▇█";

/** El primer día con XP guardada en el servidor, o null si todavía no hay. */
function primerDia(guildId) {
    return db.prepare("SELECT MIN(dia) AS d FROM xp_diaria WHERE guildId = ? AND xp > 0").get(String(guildId))?.d || null;
}

/** Una barra de texto por valor, escaladas entre el mínimo (0) y el máximo de la serie. */
function barras(valores) {
    const max = Math.max(0, ...valores);
    return valores.map((v) => BARRAS[max > 0 ? Math.round((Math.max(0, v) / max) * (BARRAS.length - 1)) : 0]).join("");
}

/** Los días entre dos «AAAA-MM-DD», ambos incluidos. */
function diasEntre(desde, hasta) {
    return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000) + 1;
}

/**
 * { barras, valores, inicio, fin, total, media, diasConDatos, totalDias, parcial, desde, primerDia, sinDatos }.
 * `parcial` es true cuando el historial del servidor empieza dentro de la ventana (aún no hay 30 días de datos).
 */
function evolucionXp(guildId, userId, { ahora = Date.now(), dias = DIAS_MOSTRADOS } = {}) {
    const fin = madridDateStr(new Date(ahora));
    const inicio = sumarDias(fin, -(dias - 1));
    const filas = db
        .prepare("SELECT dia, xp FROM xp_diaria WHERE guildId = ? AND userId = ? AND dia BETWEEN ? AND ?")
        .all(String(guildId), String(userId), inicio, fin);
    const porDia = new Map(filas.map((f) => [f.dia, Number(f.xp) || 0]));
    const valores = Array.from({ length: dias }, (_, i) => porDia.get(sumarDias(inicio, i)) || 0);

    const primero = primerDia(guildId);
    let diasConDatos = primero ? dias : 0;
    let parcial = false;
    let desde = null;
    if (primero && primero > inicio && primero <= fin) {
        diasConDatos = Math.max(0, Math.min(dias, diasEntre(primero, fin)));
        parcial = diasConDatos < dias;
        desde = parcial ? primero : null;
    } else if (primero && primero > fin) {
        diasConDatos = 0;
    }

    const total = valores.reduce((a, b) => a + b, 0);
    const divisor = parcial && diasConDatos > 0 ? diasConDatos : dias;
    return {
        barras: barras(valores),
        valores,
        inicio,
        fin,
        total,
        media: Math.round(total / divisor),
        diasConDatos,
        totalDias: dias,
        parcial,
        desde,
        primerDia: primero,
        sinDatos: !primero,
    };
}

module.exports = { DIAS_MOSTRADOS, BARRAS, primerDia, barras, evolucionXp };
