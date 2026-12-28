// ⭐ Frases guardadas de /voz (#705): una fila por frase, con tope de 10 por persona y servidor.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS voz_frases (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            nombre TEXT NOT NULL,
            texto TEXT NOT NULL,
            creado_en INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_voz_frases_usuario ON voz_frases(guildId, userId);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_voz_frases_nombre ON voz_frases(guildId, userId, nombre COLLATE NOCASE);
    `);
}

module.exports = { up };
