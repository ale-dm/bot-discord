// 📊 Quién usa cada sonido (#647): veces que cada persona lo ha pedido. Hasta ahora solo se guardaba el total del sonido.
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS sonido_usos (
            sonidoId INTEGER NOT NULL,
            userId TEXT NOT NULL,
            veces INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (sonidoId, userId)
        );
    `);
}

module.exports = { up };
