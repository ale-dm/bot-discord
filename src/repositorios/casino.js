// SQL de las estadísticas del casino que pintan el panel 🎰 Casino y el blackjack. Las reglas de cada juego están en
// systems/casino y systems/casinoTransactions; aquí solo las consultas, tal cual (#473). `sql` y `params` son el filtro por juego
// que arma el panel (nunca texto escrito por quien juega).
const db = require("../core/db");
const { filtrar, dentro, contarMayores } = require("../systems/miembrosPresentes");

const resumenJugador = (userId, sql, params) =>
    db
        .prepare(
            `
        SELECT COUNT(*)                                              AS total,
               COALESCE(SUM(apuesta),   0)                           AS apostado,
               COALESCE(SUM(resultado), 0)                           AS ganancia,
               COALESCE(MAX(resultado), 0)                           AS mejor,
               COUNT(CASE WHEN resultado > 0 THEN 1 END)             AS wins,
               COUNT(CASE WHEN resultado < 0 THEN 1 END)             AS losses
        FROM casino WHERE userId = ?${sql}
    `,
        )
        .get(userId, ...params);

const juegoFavorito = (userId) =>
    db.prepare("SELECT juego, COUNT(*) AS cnt FROM casino WHERE userId = ? GROUP BY juego ORDER BY cnt DESC LIMIT 1").get(userId);

const ultimasPartidas = (userId, n) =>
    db.prepare("SELECT juego, resultado, apuesta FROM casino WHERE userId = ? ORDER BY fecha DESC LIMIT ?").all(userId, n);

const porJuego = (userId, sql, params) =>
    db
        .prepare(
            `
        SELECT juego, COUNT(*) AS p, SUM(resultado) AS g,
               COUNT(CASE WHEN resultado > 0 THEN 1 END) AS w
        FROM casino WHERE userId = ?${sql} GROUP BY juego ORDER BY p DESC
    `,
        )
        .all(userId, ...params);

const historialReciente = (userId) =>
    db
        .prepare(
            `
        SELECT juego, fecha, apuesta, resultado FROM casino
        WHERE userId = ? ORDER BY fecha DESC LIMIT 15
    `,
        )
        .all(userId);

const ranking = (limite = 10, presentes = null) => {
    const sql = `
        SELECT c.userId AS _userId, u.nombre, COUNT(c.id) AS partidas, SUM(c.resultado) AS gananciaTotal,
               COUNT(CASE WHEN c.resultado > 0 THEN 1 END) AS victorias
        FROM casino c
        JOIN usuarios u ON c.userId = u.id
        GROUP BY c.userId, u.nombre HAVING partidas >= 5
        ORDER BY gananciaTotal DESC`;
    if (!presentes) return db.prepare(sql.replace("c.userId AS _userId, ", "") + " LIMIT ?").all(limite);
    return filtrar(db.prepare(sql).all(), presentes, "_userId")
        .slice(0, limite)
        .map(({ _userId, ...fila }) => fila);
};

/** El puesto de alguien en el ranking del casino si llega al mínimo de partidas, o null (#693). */
const puestoRanking = (userId, presentes = null) => {
    if (!dentro(presentes, userId)) return null;
    const mio = db
        .prepare(
            `SELECT COUNT(c.id) AS partidas, SUM(c.resultado) AS gananciaTotal,
                    COUNT(CASE WHEN c.resultado > 0 THEN 1 END) AS victorias
             FROM casino c WHERE c.userId = ? GROUP BY c.userId HAVING partidas >= 5`,
        )
        .get(String(userId));
    if (!mio) return null;
    const delante = presentes
        ? contarMayores(
              db.prepare("SELECT userId, SUM(resultado) AS total FROM casino GROUP BY userId HAVING COUNT(id) >= 5").all(),
              presentes,
              "total",
              mio.gananciaTotal,
          )
        : db
              .prepare(
                  `SELECT COUNT(*) AS n FROM (
                      SELECT SUM(resultado) AS total FROM casino GROUP BY userId HAVING COUNT(id) >= 5
                   ) WHERE total > ?`,
              )
              .get(mio.gananciaTotal).n;
    return { ...mio, puesto: delante + 1 };
};

const estadisticasBlackjack = (userId) =>
    db
        .prepare(
            `
        SELECT
            COUNT(*) as partidas,
            SUM(CASE WHEN resultado > 0 THEN 1 ELSE 0 END) as victorias,
            SUM(CASE WHEN resultado = 0 THEN 1 ELSE 0 END) as empates,
            SUM(resultado) as gananciaTotal,
            MAX(resultado) as mejorGanancia
        FROM casino
        WHERE userId = ? AND juego = 'blackjack'
    `,
        )
        .get(userId);

module.exports = {
    resumenJugador,
    juegoFavorito,
    ultimasPartidas,
    porJuego,
    historialReciente,
    ranking,
    puestoRanking,
    estadisticasBlackjack,
};

/** Lo ganado y lo perdido en total por alguien en el casino (para las herramientas del Duende). */
const totalesCasino = (userId) =>
    db
        .prepare(
            `SELECT COALESCE(SUM(CASE WHEN resultado > 0 THEN resultado ELSE 0 END), 0) AS ganado,
                        COALESCE(SUM(CASE WHEN resultado < 0 THEN -resultado ELSE 0 END), 0) AS perdido
                 FROM casino WHERE userId = ?`,
        )
        .get(userId);

module.exports.totalesCasino = totalesCasino;

/** Mapa userId → nombre de la tabla `usuarios` para las escenas de las salas (sin nombre si no lo tiene). */
const nombresDe = (ids) => {
    const lista = [...new Set((Array.isArray(ids) ? ids : []).map(String))];
    if (!lista.length) return new Map();
    const marcas = lista.map(() => "?").join(", ");
    const filas = db.prepare(`SELECT id, nombre FROM usuarios WHERE id IN (${marcas})`).all(...lista);
    return new Map(filas.filter((f) => f.nombre).map((f) => [String(f.id), String(f.nombre)]));
};

module.exports.nombresDe = nombresDe;
