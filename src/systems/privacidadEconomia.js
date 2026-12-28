// 🙈 Ocultar la economía en el perfil ajeno (#377/#997): quien lo activa no deja ver a los demás su dinero (efectivo, banco,
// casino, cartera, objetos y movimientos) ni en 👤 Perfil ni en 💰 Economía, y tampoco sale ante los demás en los rankings de
// dinero (💰 Riqueza, 🏦 Patrimonio neto y quién tiene más $TTCL en 🏆 Rankings y /cripto, más quién gana más con TTCL). Él
// siempre lo ve todo y ve su puesto marcado como oculto. No cambian el premio semanal «El más rico» ni el ranking del casino.
const db = require("../core/db");

const oculta = (userId) => Boolean(db.prepare("SELECT 1 FROM economia_privada WHERE userId = ?").get(String(userId)));

/** IDs que ocultan su economía, para filtrar los rankings sin consultar uno a uno. */
function ocultos() {
    return new Set(
        db
            .prepare("SELECT userId FROM economia_privada")
            .all()
            .map((r) => String(r.userId)),
    );
}

function fijar(userId, valor) {
    if (valor) db.prepare("INSERT OR IGNORE INTO economia_privada (userId) VALUES (?)").run(String(userId));
    else db.prepare("DELETE FROM economia_privada WHERE userId = ?").run(String(userId));
}

/** ¿Debe ver `viewerId` la economía de `targetId`? Sí si es la suya o no la ha ocultado. */
const puedeVer = (viewerId, targetId) => String(viewerId) === String(targetId) || !oculta(targetId);

module.exports = { oculta, ocultos, fijar, puedeVer };
