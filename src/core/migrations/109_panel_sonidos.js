// 🆕 Registro del panel nuevo de sonidos en Components V2 (#857): un panel por canal, separado del clásico.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS panel_sonidos (
            canalId TEXT PRIMARY KEY,
            guildId TEXT NOT NULL,
            mensajeId TEXT NOT NULL,
            pagina INTEGER NOT NULL DEFAULT 0,
            categoria TEXT NOT NULL DEFAULT '',
            orden TEXT NOT NULL DEFAULT 'nombre',
            modo TEXT NOT NULL DEFAULT 'normal',
            mi_consulta TEXT NOT NULL DEFAULT '',
            mi_quien TEXT NOT NULL DEFAULT '',
            vuelve_en INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_panel_sonidos_guildId ON panel_sonidos(guildId);
    `);
}

module.exports = { up };
