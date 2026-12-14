// 📶 El panel de sonidos ordena por uso (#640). El orden se calcula una vez por semana (con la primera vez que se pinta el
// panel a partir del lunes), para que los botones no cambien de sitio a cada rato. Lo subido después va al final.
const db = require("../../core/db");
const { momentoMadrid, lunesDe } = require("../../core/zonaMadrid");

/** Recalcula las posiciones del servidor si el cálculo es de otra semana. */
function actualizar(guildId, ahora = Date.now()) {
    const id = String(guildId);
    const semana = lunesDe(momentoMadrid(ahora).dia);
    if (db.prepare("SELECT semana FROM sonido_orden WHERE guildId = ?").get(id)?.semana === semana) return;
    const sonidos = db.prepare("SELECT id FROM sonidos WHERE guildId = ? ORDER BY reproducciones DESC, nombre COLLATE NOCASE").all(id);
    if (!sonidos.length) return;
    const colocar = db.prepare("UPDATE sonidos SET orden = ? WHERE id = ?");
    db.transaction(() => {
        sonidos.forEach((s, posicion) => colocar.run(posicion, s.id));
        db.prepare("INSERT OR REPLACE INTO sonido_orden (guildId, semana) VALUES (?, ?)").run(id, semana);
    })();
}

/** La lista (filas de `sonidos`) en el orden del panel. */
function ordenar(guildId, lista, ahora = Date.now()) {
    actualizar(guildId, ahora);
    const posiciones = new Map(
        db
            .prepare("SELECT id, orden FROM sonidos WHERE guildId = ?")
            .all(String(guildId))
            .map((s) => [s.id, s.orden]),
    );
    const de = (s) => posiciones.get(s.id) ?? Number.MAX_SAFE_INTEGER;
    return [...lista].sort((a, b) => de(a) - de(b) || a.id - b.id);
}

module.exports = { actualizar, ordenar };
