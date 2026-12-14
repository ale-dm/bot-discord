// 📶 Orden del panel de sonidos por uso (#640): la posición de cada sonido y la semana en que se calculó en cada servidor.
function up(db) {
    db.exec(`
        ALTER TABLE sonidos ADD COLUMN orden INTEGER;
        CREATE TABLE IF NOT EXISTS sonido_orden (
            guildId TEXT PRIMARY KEY,
            semana TEXT NOT NULL
        );
    `);
}

module.exports = { up };
