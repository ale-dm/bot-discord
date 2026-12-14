// ⭐ Sonidos del servidor favoritos de cada persona (#641).
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_favoritos (
            userId TEXT NOT NULL,
            sonidoId INTEGER NOT NULL,
            PRIMARY KEY (userId, sonidoId)
        );
    `);
}

module.exports = { up };
