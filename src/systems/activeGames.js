// Registro persistente de partidas de casino en curso.
// El estado de juego (cartas, rondas...) vive en memoria, pero el dinero ya cobrado
// se apunta aquí: si el bot se reinicia a mitad de partida, al arrancar se devuelve
// lo apostado en vez de perderse sin más.
const db = require("../core/db");
const dinero = require("./dinero");
const { createLogger } = require("../core/logger");

const log = createLogger("Casino");

// Tras este tiempo sin tocar la partida se da por abandonada (el token de una
// interacción de Discord caduca a los 15 min, así que los botones ya no funcionarían).
const ABANDON_MS = 15 * 60 * 1000;

/** `negro`: la parte de la apuesta que se pagó con dinero negro, para devolverla igual. */
function registrar(userId, juego, guildId, apuesta, negro = 0) {
    db.prepare(
        `
        INSERT INTO casino_partidas_activas (userId, juego, guildId, apuesta, creada_en, negro)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(userId, juego) DO UPDATE SET
            guildId = excluded.guildId, apuesta = excluded.apuesta, creada_en = excluded.creada_en, negro = excluded.negro
    `,
    ).run(userId, juego, guildId || null, apuesta, Date.now(), negro);
}

function sumarApuesta(userId, juego, extra, negro = 0) {
    db.prepare("UPDATE casino_partidas_activas SET apuesta = apuesta + ?, negro = negro + ? WHERE userId = ? AND juego = ?").run(
        extra,
        negro,
        userId,
        juego,
    );
}

/** Quita de lo apuntado una parte ya liquidada (p. ej. el seguro del blackjack). */
function restarApuesta(userId, juego, cantidad, negro = 0) {
    db.prepare(
        "UPDATE casino_partidas_activas SET apuesta = MAX(0, apuesta - ?), negro = MAX(0, negro - ?) WHERE userId = ? AND juego = ?",
    ).run(cantidad, negro, userId, juego);
}

function cerrar(userId, juego) {
    db.prepare("DELETE FROM casino_partidas_activas WHERE userId = ? AND juego = ?").run(userId, juego);
}

function estaAbandonada(ultimaAccionTs) {
    return Date.now() - Number(ultimaAccionTs || 0) > ABANDON_MS;
}

/**
 * Devuelve lo apostado en todas las partidas registradas. Pensado para llamarse al
 * arrancar, antes de aceptar interacciones: en ese momento cualquier fila que quede
 * es de una partida cuyo estado en memoria se perdió con el reinicio.
 * @returns {number} partidas reembolsadas
 */
function reembolsarPendientes() {
    const filas = db.prepare("SELECT userId, juego, guildId, apuesta, creada_en, negro FROM casino_partidas_activas").all();
    if (!filas.length) return 0;
    const tx = db.transaction(() => {
        for (const f of filas) {
            dinero.devolver(f.userId, f.apuesta, f.negro);
            dinero.apuntar(f.userId, "casino", `Reembolso: partida de ${f.juego} interrumpida por reinicio`, f.apuesta);
            db.prepare("DELETE FROM casino_partidas_activas WHERE userId = ? AND juego = ?").run(f.userId, f.juego);
        }
    });
    try {
        tx();
        for (const f of filas) log.info(`Reembolsadas ${f.apuesta} monedas a ${f.userId} (partida de ${f.juego} interrumpida)`);
        return filas.length;
    } catch (e) {
        log.error("Error reembolsando partidas interrumpidas:", e);
        return 0;
    }
}

/** Devuelve lo apostado en una partida concreta y la saca del registro (p. ej. si falla la respuesta inicial). */
function reembolsar(userId, juego, motivo = "interrumpida por reinicio") {
    const f = db
        .prepare("SELECT userId, juego, apuesta, negro FROM casino_partidas_activas WHERE userId = ? AND juego = ?")
        .get(userId, juego);
    if (!f) return false;
    const tx = db.transaction(() => {
        dinero.devolver(f.userId, f.apuesta, f.negro);
        dinero.apuntar(f.userId, "casino", `Reembolso: partida de ${f.juego} ${motivo}`, f.apuesta);
        db.prepare("DELETE FROM casino_partidas_activas WHERE userId = ? AND juego = ?").run(f.userId, f.juego);
    });
    try {
        tx();
        log.info(`Reembolsadas ${f.apuesta} monedas a ${f.userId} (partida de ${f.juego} ${motivo})`);
        return true;
    } catch (e) {
        log.error("Error reembolsando partida:", e);
        return false;
    }
}

module.exports = {
    ABANDON_MS,
    registrar,
    sumarApuesta,
    restarApuesta,
    cerrar,
    estaAbandonada,
    reembolsar,
    reembolsarPendientes,
};
