// 🚪 Sonido de salida de cada persona (#854): suena cuando sale del canal de voz en el que está el bot.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_salida (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            sonidoId INTEGER NOT NULL,
            PRIMARY KEY (guildId, userId)
        );
    `);
}

module.exports = { up };
