// 🗣️ Diccionario de pronunciación por servidor (#708): pares «se escribe → se pronuncia» para la voz.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS voz_diccionario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guildId TEXT NOT NULL,
            escrito TEXT NOT NULL,
            pronunciado TEXT NOT NULL,
            creado_en INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_voz_diccionario_guild ON voz_diccionario(guildId);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_voz_diccionario_escrito ON voz_diccionario(guildId, escrito COLLATE NOCASE);
    `);
}

module.exports = { up };
