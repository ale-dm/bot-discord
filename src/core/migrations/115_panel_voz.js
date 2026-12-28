// 🗂️ Registro del panel /voz (#965): un panel por canal, en tabla propia y sin tocar panel_sonidos.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS panel_voz (
            canalId TEXT PRIMARY KEY,
            guildId TEXT NOT NULL,
            mensajeId TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_panel_voz_guildId ON panel_voz(guildId);
    `);
}

module.exports = { up };
