// Ranking de apostadores (F-AP-03): beneficio, % de acierto y mejor racha de cada uno, con lo que ya se guarda de cada
// apuesta (su premio: 0 si se perdió). Lo enseña /perfil → 🏆 Rankings → ⚽ Apostadores; el de una semana
// (beneficioEntre), la clasificación semanal con premios (F-EC-03).
//
// El beneficio es el mismo que el de 📊 Stats (partidos y quinielas ya resueltos, ver misJugadas.estadisticas); el
// acierto y la racha, solo de las apuestas a partidos (una quiniela no se gana o se pierde entera).
const db = require("../../core/db");
const { estadisticas, estadisticasVacias, estadisticasDeTodos } = require("./misJugadas");
const { filtrar, dentro } = require("../miembrosPresentes");

/** Apuestas resueltas (partidos y quinielas) que hacen falta para salir en el ranking. */
const MIN_RESUELTAS = 5;

/** Cuántas apuestas a partidos ganó seguidas como mucho, por orden de partido. */
function mejorRacha(userId) {
    const filas = db
        .prepare(
            `SELECT a.premio FROM apuestas_usuario a JOIN apuestas_partidos p ON p.match_id = a.match_id
             WHERE a.user_id = ? AND p.estado = 'finalizado' AND a.premio IS NOT NULL
             ORDER BY p.start_time, a.id`,
        )
        .all(userId);
    let mejor = 0;
    let actual = 0;
    for (const f of filas) {
        actual = f.premio > 0 ? actual + 1 : 0;
        mejor = Math.max(mejor, actual);
    }
    return mejor;
}

/** Las cifras de un apostador a partir de sus estadísticas (estadisticas), sin la racha. */
function calcular(userId, { partidos: p, quinielas: q }) {
    const decididas = p.ganadas + p.perdidas;
    return {
        userId,
        beneficio: p.ganado - p.apostado + (q.ganado - q.apostado),
        resueltas: decididas + (q.total - q.pendientes),
        ganadas: p.ganadas,
        perdidas: p.perdidas,
        acierto: decididas ? (p.ganadas / decididas) * 100 : null,
    };
}

/** Las cifras de un apostador: beneficio, apuestas resueltas, acierto (null sin partidos resueltos) y mejor racha. */
function cifras(userId) {
    return { ...calcular(userId, estadisticas(userId)), racha: mejorRacha(userId) };
}

/** Quienes tienen alguna apuesta (a partidos o quinielas). */
function idsApostadores() {
    return db
        .prepare("SELECT user_id FROM apuestas_usuario UNION SELECT user_id FROM quiniela_apuestas")
        .all()
        .map((r) => r.user_id)
        .filter(Boolean);
}

/**
 * Reconstruye apuestas_resumen: las cifras de cada apostador, sacadas de estadisticasDeTodos. Lo que cambia lo resuelto
 * (y por tanto el ranking) solo ocurre en la liquidación, que la llama al terminar (orquesta.js). Con una sola consulta
 * de estadísticas por todos, no una por apostador.
 */
function reconstruirResumen() {
    const porUsuario = estadisticasDeTodos();
    const insertar = db.prepare("INSERT INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES (?, ?, ?, ?, ?)");
    db.transaction(() => {
        db.prepare("DELETE FROM apuestas_resumen").run();
        for (const id of idsApostadores()) {
            const c = calcular(id, porUsuario.get(id) ?? estadisticasVacias());
            insertar.run(id, c.beneficio, c.resueltas, c.ganadas, c.perdidas);
        }
    })();
}

/** Si el resumen está vacío (primera vez, o una BD sin liquidar), se reconstruye antes de leerlo. */
function asegurarResumen() {
    if (!db.prepare("SELECT 1 FROM apuestas_resumen LIMIT 1").get()) reconstruirResumen();
}

/**
 * Los mejores apostadores por beneficio (a igualdad, más acierto, y luego por id), de quienes tienen al menos `minimo`
 * apuestas resueltas. Se lee de apuestas_resumen, así que cuesta lo mismo con 50 que con 50.000 apostadores; la racha
 * solo se calcula para los que se devuelven, porque no influye en el orden. Antes, una consulta por apostador: 1,4 s.
 * @returns {{ userId: string, beneficio: number, resueltas: number, ganadas: number, perdidas: number, acierto: number|null, racha: number }[]}
 */
function ranking({ limite = 10, minimo = MIN_RESUELTAS, presentes = null, soloIds = false } = {}) {
    asegurarResumen();
    const sql = `SELECT user_id AS userId, beneficio, resueltas, ganadas, perdidas FROM apuestas_resumen
             WHERE resueltas >= ?
             ORDER BY beneficio DESC,
                CASE WHEN ganadas + perdidas > 0 THEN ganadas * 1.0 / (ganadas + perdidas) ELSE -1 END DESC,
                user_id ASC`;
    const filas = presentes
        ? filtrar(db.prepare(sql).all(minimo), presentes).slice(0, limite)
        : db.prepare(`${sql} LIMIT ?`).all(minimo, limite);
    if (soloIds) return filas.map((f) => ({ userId: f.userId }));
    return filas.map((f) => {
        const decididas = f.ganadas + f.perdidas;
        return {
            ...f,
            acierto: decididas ? (f.ganadas / decididas) * 100 : null,
            racha: mejorRacha(f.userId),
        };
    });
}

/** El puesto de alguien en el ranking de apostadores, si llega al mínimo de resueltas, o null (#693). */
function posicion(userId, { minimo = MIN_RESUELTAS, presentes = null } = {}) {
    asegurarResumen();
    const uid = String(userId);
    if (!dentro(presentes, uid)) return null;
    const aciertoSql = "CASE WHEN ganadas + perdidas > 0 THEN ganadas * 1.0 / (ganadas + perdidas) ELSE -1 END";
    if (presentes) {
        const filas = filtrar(
            db
                .prepare(
                    `SELECT user_id AS userId, beneficio, resueltas, ganadas, perdidas, ${aciertoSql} AS _acierto
                     FROM apuestas_resumen WHERE resueltas >= ?
                     ORDER BY beneficio DESC, ${aciertoSql} DESC, user_id ASC`,
                )
                .all(minimo),
            presentes,
        );
        const i = filas.findIndex((f) => String(f.userId) === uid);
        if (i < 0) return null;
        const { _acierto, ...mio } = filas[i];
        const decididas = mio.ganadas + mio.perdidas;
        return {
            ...mio,
            acierto: decididas ? (mio.ganadas / decididas) * 100 : null,
            racha: mejorRacha(mio.userId),
            puesto: i + 1,
        };
    }
    const mio = db
        .prepare(
            `SELECT user_id AS userId, beneficio, resueltas, ganadas, perdidas FROM apuestas_resumen
             WHERE user_id = ? AND resueltas >= ?`,
        )
        .get(uid, minimo);
    if (!mio) return null;
    const miAcierto = db.prepare(`SELECT ${aciertoSql} AS a FROM apuestas_resumen WHERE user_id = ?`).get(uid).a;
    const delante = db
        .prepare(
            `SELECT COUNT(*) AS n FROM apuestas_resumen
             WHERE resueltas >= ?
               AND (beneficio > ?
                 OR (beneficio = ? AND (${aciertoSql}) > ?)
                 OR (beneficio = ? AND (${aciertoSql}) = ? AND user_id < ?))`,
        )
        .get(minimo, mio.beneficio, mio.beneficio, miAcierto, mio.beneficio, miAcierto, uid).n;
    const decididas = mio.ganadas + mio.perdidas;
    return {
        ...mio,
        acierto: decididas ? (mio.ganadas / decididas) * 100 : null,
        racha: mejorRacha(mio.userId),
        puesto: delante + 1,
    };
}

const formatoDia = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
const diaDe = (fecha) => formatoDia.format(new Date(fecha));

/**
 * El beneficio de cada uno en lo resuelto entre dos días (AAAA-MM-DD, hora de Madrid, ambos incluidos): partidos por el día
 * del partido y quinielas por el día en que se cerraron (las devueltas cuentan como recuperadas). De más a menos; solo
 * quien tiene algo resuelto esos días. Lo usan la clasificación semanal (F-EC-03) para el mejor apostador y el resumen semanal
 * por DM (#361), que además enseña lo apostado y lo cobrado.
 * @returns {{ userId: string, beneficio: number, resueltas: number, apostado: number, cobrado: number }[]}
 */
function beneficioEntre(desde, hasta) {
    // Un día de margen en SQL (las fechas son texto ISO en UTC) y el día exacto, en hora de Madrid.
    const margenDesde = new Date(Date.parse(`${desde}T00:00:00Z`) - 86400 * 1000).toISOString();
    const margenHasta = new Date(Date.parse(`${hasta}T00:00:00Z`) + 2 * 86400 * 1000).toISOString();
    const enRango = (f) => diaDe(f.fecha) >= desde && diaDe(f.fecha) <= hasta;
    const partidos = db
        .prepare(
            `SELECT a.user_id, a.cantidad, a.premio, p.start_time AS fecha FROM apuestas_usuario a JOIN apuestas_partidos p ON p.match_id = a.match_id
             WHERE p.estado = 'finalizado' AND a.premio IS NOT NULL AND p.start_time >= ? AND p.start_time < ?`,
        )
        .all(margenDesde, margenHasta)
        .filter(enRango);
    const quinielas = db
        .prepare(
            `SELECT qa.user_id, qa.cantidad, qa.premio, q.cerrada_en AS fecha,
                (q.estado = 'caducada' OR NOT EXISTS (SELECT 1 FROM quiniela_apuestas x WHERE x.quiniela_id = q.id AND x.premio > 0)) AS devuelta
             FROM quiniela_apuestas qa JOIN quinielas q ON q.id = qa.quiniela_id
             WHERE q.estado != 'abierta' AND q.cerrada_en >= ? AND q.cerrada_en < ?`,
        )
        .all(margenDesde, margenHasta)
        .filter(enRango);
    const porUsuario = new Map();
    const sumar = (userId, apostado, cobrado) => {
        const u = porUsuario.get(userId) || { userId, beneficio: 0, resueltas: 0, apostado: 0, cobrado: 0 };
        u.beneficio += cobrado - apostado;
        u.apostado += apostado;
        u.cobrado += cobrado;
        u.resueltas++;
        porUsuario.set(userId, u);
    };
    for (const a of partidos) sumar(a.user_id, a.cantidad, a.premio);
    for (const q of quinielas) sumar(q.user_id, q.cantidad, q.devuelta ? q.cantidad : q.premio);
    return [...porUsuario.values()].sort((a, b) => b.beneficio - a.beneficio || b.resueltas - a.resueltas);
}

module.exports = { MIN_RESUELTAS, cifras, ranking, posicion, beneficioEntre, reconstruirResumen };
