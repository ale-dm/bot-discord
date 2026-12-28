// Mensajes abiertos con /perfil privado:sí (#992): se guardan por id en la tabla config para que lo que se abra desde
// ellos (a cualquier profundidad) siga en privado, también después de reiniciar el bot. Los mensajes públicos o de
// otros paneles efímeros no están aquí y se comportan igual que siempre.
const db = require("../core/db");

const PREFIJO = "perfil_privado:";
const CADUCIDAD_MS = 7 * 24 * 3600 * 1000;

/** Marca un mensaje como abierto desde un perfil privado (y limpia los de hace más de una semana). */
function marcar(mensajeId) {
    if (!mensajeId) return;
    const ahora = Date.now();
    db.prepare("INSERT INTO config (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor").run(
        `${PREFIJO}${mensajeId}`,
        String(ahora),
    );
    db.prepare("DELETE FROM config WHERE clave LIKE ? AND CAST(valor AS INTEGER) < ?").run(`${PREFIJO}%`, ahora - CADUCIDAD_MS);
}

/** Si el mensaje se abrió desde un perfil privado (o desde otro mensaje de ese árbol). */
function esDePerfilPrivado(mensajeId) {
    if (!mensajeId) return false;
    return Boolean(db.prepare("SELECT 1 FROM config WHERE clave = ?").get(`${PREFIJO}${mensajeId}`));
}

module.exports = { PREFIJO, marcar, esDePerfilPrivado };
