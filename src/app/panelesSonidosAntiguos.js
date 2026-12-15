// 🧹 Temporal (#891): al arrancar retira los paneles clásicos de /sonidos registrados en sonido_paneles, sin publicar
// nada nuevo. Las sentencias viven aquí (no en systems/sonidos/panelesVivos) para poder borrar ese módulo en #892.
// Se quitará cuando se elimine la tabla sonido_paneles.
const db = require("../core/db");
const { createLogger } = require("../core/logger");

const log = createLogger("Sonidos");
const DESAPARECIDO = new Set([10003, 10008, 50001, 50013]); // canal/mensaje inexistente o sin permisos

const filas = () => db.prepare("SELECT canalId, guildId, mensajeId FROM sonido_paneles").all();
const olvidar = (canalId) => db.prepare("DELETE FROM sonido_paneles WHERE canalId = ?").run(String(canalId));

/** Borra los mensajes de los paneles clásicos; solo olvida la fila si se borró o el error es permanente. */
async function retirar(client) {
    let retirados = 0;
    for (const fila of filas()) {
        let olvidarFila = false;
        try {
            const canal = await client.channels.fetch(fila.canalId);
            await canal.messages.delete(fila.mensajeId);
            olvidarFila = true;
            retirados++;
        } catch (e) {
            if (DESAPARECIDO.has(e?.code)) {
                olvidarFila = true;
                log.debug(`Panel clásico de ${fila.canalId} ya no existe: ${e.message}`);
            } else {
                log.debug(`No pude retirar el panel clásico de ${fila.canalId}; se reintentará al arrancar: ${e.message}`);
            }
        }
        if (olvidarFila) olvidar(fila.canalId);
    }
    return retirados;
}

module.exports = { retirar };
