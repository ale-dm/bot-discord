// 📅 Resumen mensual de actividad por DM (#697): el día 1, desde las 10:00 (hora de Madrid), cada persona que tuvo
// actividad el mes anterior recibe un mensaje privado con sus mensajes, XP, voz y logros del mes. Es privado y se
// puede apagar en /avisos. Se manda una sola vez por persona y mes (resumen_mensual_enviados, migración 111).
const db = require("../core/db");
const { momentoMadrid, fechaMadridAMs, sumarDias } = require("../core/zonaMadrid");
const { fmtNumero } = require("../core/formato");

const HORA = 10;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** El mes anterior al de `ahora` (hora de Madrid): { mes: "2026-09", inicio, fin, etiqueta }. */
function mesAnterior(ahora = Date.now()) {
    const { anio, mes } = momentoMadrid(ahora);
    const py = mes === 1 ? anio - 1 : anio;
    const pm = mes === 1 ? 12 : mes - 1;
    const clave = `${py}-${String(pm).padStart(2, "0")}`;
    const ultimo = new Date(Date.UTC(py, pm, 0)).getUTCDate();
    return {
        mes: clave,
        inicio: `${clave}-01`,
        fin: `${clave}-${String(ultimo).padStart(2, "0")}`,
        etiqueta: `${MESES[pm - 1]} de ${py}`,
    };
}

/** Si toca enviar el resumen (día 1 desde las 10:00 de Madrid), devuelve el mes anterior; si no, null. */
function mesSiToca(ahora = Date.now()) {
    const m = momentoMadrid(ahora);
    if (m.dia.slice(8, 10) !== "01" || m.hora < HORA) return null;
    return mesAnterior(ahora);
}

const aMs = (dia) => fechaMadridAMs(`${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)} 00:00`);

function rangoMs(mes) {
    return { inicioMs: aMs(mes.inicio), finMs: aMs(sumarDias(mes.fin, 1)) };
}

/** El primer día del mes con datos que cuentan para el resumen (mensajes, XP o voz), o null si no hay. */
function primerDia(guildId, mes) {
    const gid = String(guildId);
    const r = db
        .prepare(
            `SELECT MIN(dia) AS d FROM (
                SELECT dia FROM xp_diaria WHERE guildId = ? AND dia BETWEEN ? AND ? AND (xp > 0 OR mensajes > 0)
                UNION ALL
                SELECT dia FROM xp_voz_diaria WHERE guildId = ? AND dia BETWEEN ? AND ? AND segundos > 0
             )`,
        )
        .get(gid, mes.inicio, mes.fin, gid, mes.inicio, mes.fin);
    return r?.d || null;
}

/** Lo que hizo una persona en el servidor durante `mes`: mensajes, XP, segundos de voz y logros completados. */
function resumen(guildId, userId, mes) {
    const gid = String(guildId);
    const uid = String(userId);
    const fila = db
        .prepare(
            `SELECT COALESCE(SUM(xp), 0) AS xp, COALESCE(SUM(mensajes), 0) AS mensajes
             FROM xp_diaria WHERE guildId = ? AND userId = ? AND dia BETWEEN ? AND ?`,
        )
        .get(gid, uid, mes.inicio, mes.fin);
    const voz = db
        .prepare(
            `SELECT COALESCE(SUM(segundos), 0) AS s FROM xp_voz_diaria
             WHERE guildId = ? AND userId = ? AND dia BETWEEN ? AND ?`,
        )
        .get(gid, uid, mes.inicio, mes.fin);
    const { inicioMs, finMs } = rangoMs(mes);
    const logros = db
        .prepare(
            `SELECT COUNT(*) AS n FROM achievements_progress
             WHERE guildId = ? AND userId = ? AND completedAt IS NOT NULL AND completedAt >= ? AND completedAt < ?`,
        )
        .get(gid, uid, inicioMs, finMs).n;
    return {
        mes: mes.mes,
        etiqueta: mes.etiqueta,
        mensajes: fila.mensajes,
        xp: fila.xp,
        vozSegundos: voz.s,
        logros,
        desde: primerDia(guildId, mes),
    };
}

/** Quiénes tuvieron alguna actividad en ese mes en el servidor (para no mandar resúmenes vacíos). */
function candidatos(guildId, mes) {
    const gid = String(guildId);
    const { inicioMs, finMs } = rangoMs(mes);
    const filas = db
        .prepare(
            `SELECT userId FROM xp_diaria
             WHERE guildId = ? AND dia BETWEEN ? AND ? AND (mensajes > 0 OR xp > 0)
             UNION
             SELECT userId FROM xp_voz_diaria
             WHERE guildId = ? AND dia BETWEEN ? AND ? AND segundos > 0
             UNION
             SELECT userId FROM achievements_progress
             WHERE guildId = ? AND completedAt IS NOT NULL AND completedAt >= ? AND completedAt < ?`,
        )
        .all(gid, mes.inicio, mes.fin, gid, mes.inicio, mes.fin, gid, inicioMs, finMs);
    return [...new Set(filas.map((f) => String(f.userId)))];
}

function yaEnviado(guildId, userId, mes) {
    return Boolean(
        db
            .prepare("SELECT 1 FROM resumen_mensual_enviados WHERE guildId = ? AND userId = ? AND mes = ?")
            .get(String(guildId), String(userId), mes.mes),
    );
}

/** Anota el envío; false si ya estaba anotado (no se repite). */
function marcarEnviado(guildId, userId, mes, ahora = Date.now()) {
    return (
        db
            .prepare("INSERT OR IGNORE INTO resumen_mensual_enviados (guildId, userId, mes, enviado_en) VALUES (?, ?, ?, ?)")
            .run(String(guildId), String(userId), mes.mes, ahora).changes === 1
    );
}

/** El texto del DM privado con el resumen de una persona. */
function mensaje(r) {
    const horas = (r.vozSegundos / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const parcial = r.desde && r.desde.slice(0, 7) === r.mes && r.desde.slice(8, 10) !== "01";
    const aviso = parcial ? `\n📅 Los datos se cuentan desde el ${r.desde.slice(8, 10)}/${r.desde.slice(5, 7)}.` : "";
    return (
        `📅 **Tu resumen de actividad · ${r.etiqueta}**\n\n` +
        `💬 Mensajes: **${fmtNumero(r.mensajes)}**\n` +
        `✨ XP ganada: **${fmtNumero(r.xp)}**\n` +
        `🎙️ Voz: **${horas} h**\n` +
        `🏅 Logros conseguidos: **${fmtNumero(r.logros)}**${aviso}\n\n` +
        "Es un resumen privado; puedes apagarlo en /avisos."
    );
}

module.exports = { HORA, mesAnterior, mesSiToca, primerDia, resumen, candidatos, yaEnviado, marcarEnviado, mensaje };
