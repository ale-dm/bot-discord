// 🖼️ Estilo elegido para la tarjeta de 👤 Perfil por servidor y persona (#692): la clave de un rango anterior.
// Sin fila, la tarjeta usa el estilo automático de su rango actual.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS perfil_tarjeta (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            estilo TEXT NOT NULL,
            PRIMARY KEY (guildId, userId)
        );
    `);
}

module.exports = { up };
