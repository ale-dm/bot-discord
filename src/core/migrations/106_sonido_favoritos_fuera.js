// ⭐ Favoritos personales de sonidos de fuera (MyInstants): solo se guarda el nombre y el archivo, no el audio.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_favoritos_fuera (
            userId TEXT NOT NULL,
            archivo TEXT NOT NULL,
            nombre TEXT NOT NULL,
            creado_en INTEGER NOT NULL,
            PRIMARY KEY (userId, archivo)
        );
    `);
}

module.exports = { up };
