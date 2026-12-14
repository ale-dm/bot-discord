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

/** False mientras la conexión negocia el cifrado de extremo a extremo (DAVE). */
function cifradoListo(conexion) {
    const dave = conexion?.state?.networking?.state?.dave;
    return !dave || dave.protocolVersion === 0 || Boolean(dave.session?.ready);
}

/**
 * La conexión se da por lista antes de que acabe de negociar el cifrado, y lo que se envía entretanto sale sin cifrar y los
 * demás no lo oyen. Espera a que esté, como mucho `maxMs`, y un poco más para que les llegue el cambio.
 * @returns {Promise<number>} lo que ha esperado (0 si ya estaba)
 */
async function esperarCifrado(conexion, { maxMs = 3000, pasoMs = 50, margenMs = 250 } = {}) {
    if (cifradoListo(conexion)) return 0;
    const desde = Date.now();
    const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
    while (!cifradoListo(conexion) && Date.now() - desde < maxMs) await pausa(pasoMs);
    if (!cifradoListo(conexion)) log.warn(`El cifrado de voz no estaba listo tras ${maxMs} ms: puede que no se oiga.`);
    await pausa(margenMs);
    const esperado = Date.now() - desde;
    log.info(`Cifrado de voz listo tras ${esperado} ms`);
    return esperado;
}

module.exports = { conErrorVigilado, cifradoListo, esperarCifrado };
