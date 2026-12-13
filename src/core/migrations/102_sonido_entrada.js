// 🚪 Sonido de entrada de cada persona (#636): suena cuando entra al canal de voz en el que está el bot.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_entrada (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            sonidoId INTEGER NOT NULL,
            PRIMARY KEY (guildId, userId)
        );
    `);
}

module.exports = { up };
