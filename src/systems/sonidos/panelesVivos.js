// 🗂️ Qué mensaje es el panel de sonidos de cada canal (#766).
const db = require("../../core/db");

const olvidar = (canalId) => db.prepare("DELETE FROM sonido_paneles WHERE canalId = ?").run(String(canalId));
const todos = () => db.prepare("SELECT canalId, guildId, mensajeId FROM sonido_paneles").all();
const delServidor = (guildId) => db.prepare("SELECT canalId, mensajeId FROM sonido_paneles WHERE guildId = ?").all(String(guildId));
const delCanal = (canalId) =>
    db.prepare("SELECT canalId, guildId, mensajeId FROM sonido_paneles WHERE canalId = ?").get(String(canalId)) ?? null;

/** Apunta el panel del canal. @returns {string|undefined} el mensaje que era el panel hasta ahora */
function sustituir(guildId, canalId, mensajeId) {
    const previo = db.prepare("SELECT mensajeId FROM sonido_paneles WHERE canalId = ?").get(String(canalId))?.mensajeId;
    db.prepare("INSERT OR REPLACE INTO sonido_paneles (canalId, guildId, mensajeId) VALUES (?, ?, ?)").run(
        String(canalId),
        String(guildId),
        String(mensajeId),
    );
    return previo;
}

module.exports = { olvidar, todos, delServidor, delCanal, sustituir };
