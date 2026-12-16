// ⭐ Vitrina de logros del perfil (#690): hasta 3 logros completados que cada persona elige para enseñar en /perfil.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS perfil_vitrina (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            posicion INTEGER NOT NULL,
            achievementId TEXT NOT NULL,
            PRIMARY KEY (guildId, userId, posicion)
        );
    `);
}

module.exports = { up };
