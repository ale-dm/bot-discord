// ⚙️ Voz favorita por persona y servidor (#698): una fila por persona en cada servidor.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS voz_favorita (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            voz TEXT NOT NULL,
            actualizado INTEGER NOT NULL,
            PRIMARY KEY (guildId, userId)
        );
    `);
}

module.exports = { up };
