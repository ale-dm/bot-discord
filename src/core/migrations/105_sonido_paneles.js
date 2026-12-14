// 🔊 El panel de sonidos vivo de cada canal (#766): sirve para quitar el anterior y para repintarlo cuando cambian los sonidos.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_paneles (
            canalId TEXT PRIMARY KEY,
            guildId TEXT NOT NULL,
            mensajeId TEXT NOT NULL
        );
    `);
}

module.exports = { up };
