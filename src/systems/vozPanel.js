// 🗂️ Registro propio del panel /voz (#965): un panel por canal, en la tabla `panel_voz`.
const db = require("../core/db");

/** Apunta el panel del canal y devuelve el mensaje anterior si lo había. */
function sustituir(guildId, canalId, mensajeId) {
    const id = String(canalId);
    const previo = db.prepare("SELECT mensajeId FROM panel_voz WHERE canalId = ?").get(id)?.mensajeId;
    db.prepare(
        `INSERT INTO panel_voz (guildId, canalId, mensajeId) VALUES (?, ?, ?)
         ON CONFLICT(canalId) DO UPDATE SET guildId = excluded.guildId, mensajeId = excluded.mensajeId`,
    ).run(String(guildId), id, String(mensajeId));
    return previo;
}

const olvidar = (canalId) => db.prepare("DELETE FROM panel_voz WHERE canalId = ?").run(String(canalId));
const delCanal = (canalId) => db.prepare("SELECT * FROM panel_voz WHERE canalId = ?").get(String(canalId)) ?? null;
const delServidor = (guildId) => db.prepare("SELECT * FROM panel_voz WHERE guildId = ?").all(String(guildId));
const porMensaje = (mensajeId) => db.prepare("SELECT * FROM panel_voz WHERE mensajeId = ?").get(String(mensajeId)) ?? null;
const todos = () => db.prepare("SELECT * FROM panel_voz").all();

module.exports = { sustituir, olvidar, delCanal, delServidor, porMensaje, todos };
