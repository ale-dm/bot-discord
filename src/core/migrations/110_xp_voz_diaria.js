// 🎙️ Segundos en voz por persona y día (hora de Madrid) para dar las horas del mes en /perfil (#686).
// Se empieza a contar al aplicar esta migración; el pasado no se recupera.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS xp_voz_diaria (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            dia TEXT NOT NULL,
            segundos INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (guildId, userId, dia)
        );
        CREATE INDEX IF NOT EXISTS idx_xp_voz_diaria_dia ON xp_voz_diaria(guildId, dia);
    `);
}

module.exports = { up };
