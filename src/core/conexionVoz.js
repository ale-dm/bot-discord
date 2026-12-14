// 🔊 Toda conexión de voz necesita quien escuche `error` (#633): sin escuchador, un fallo de red de
// @discordjs/voice se convierte en `uncaughtException` y reinicia el bot.
const { createLogger } = require("./logger");

const log = createLogger("Voz");
const vigiladas = new WeakSet();

/** Registra los errores de la conexión (una sola vez por conexión) y la devuelve. */
function conErrorVigilado(conexion) {
    // `on` puede faltar en las conexiones falsas de los tests.
    if (!conexion?.on || vigiladas.has(conexion)) return conexion;
    vigiladas.add(conexion);
    conexion.on("error", (e) => log.warn(`Error en la conexión de voz: ${e.message}`));
    return conexion;
}

module.exports = { conErrorVigilado };
