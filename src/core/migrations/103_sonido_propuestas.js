// ➕ Sonidos propuestos por quien no es admin (#637): esperan aquí, fuera del panel, hasta que un admin decide.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_propuestas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            nombre TEXT NOT NULL,
            archivo TEXT NOT NULL,
            creado_en INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sonido_propuestas_guild ON sonido_propuestas (guildId, creado_en);
    `);
}

module.exports = { up };
