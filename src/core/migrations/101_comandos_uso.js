// ⌨️ Uso de comandos: cuántas veces se usa cada slash command por servidor y día (hora de Madrid). Hasta ahora solo quedaba
// en los logs, que rotan por tamaño; lo que aún quede en ellos se importa una vez al arrancar (systems/usoComandos).
function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS comandos_uso (
            guildId TEXT NOT NULL,      -- '' en mensajes directos
            dia TEXT NOT NULL,          -- AAAA-MM-DD, hora de Madrid
            comando TEXT NOT NULL,      -- sin la barra ni subcomandos
            veces INTEGER NOT NULL DEFAULT 0,
            fallos INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (guildId, dia, comando)
        );
    `);
}

module.exports = { up };
