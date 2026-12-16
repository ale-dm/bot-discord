// 📅 Resumen mensual de actividad (#697): mensajes por persona y día en `xp_diaria` (lo antiguo queda a 0) y registro de
// los resúmenes enviados para no repetirlos (guildId, userId, mes).
const { addColumnIfMissing } = require("./index");

function up(db) {
    addColumnIfMissing(db, "xp_diaria", "mensajes", "INTEGER NOT NULL DEFAULT 0");
    db.exec(`
        CREATE TABLE IF NOT EXISTS resumen_mensual_enviados (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            mes TEXT NOT NULL,
            enviado_en INTEGER NOT NULL,
            PRIMARY KEY (guildId, userId, mes)
        );
    `);
}

module.exports = { up };
