// 🏆 Foto semanal de los rankings de /perfil (#694): guarda el orden de todos los puestos de cada ranking
// (`orden` es un JSON con los userId en orden) para poder enseñar cuánto sube o baja cada uno desde la semana pasada.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS ranking_fotos (
            guildId TEXT NOT NULL,
            semana TEXT NOT NULL,
            ranking TEXT NOT NULL,
            orden TEXT NOT NULL,
            creada INTEGER NOT NULL,
            PRIMARY KEY (guildId, semana, ranking)
        );
    `);
}

module.exports = { up };
