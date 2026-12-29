// 🔄 Repintado del panel /voz (#969): escucha los cambios de presencia y edita los paneles registrados.
const { createLogger } = require("../../core/logger");
const { crearRepintado } = require("../repintadoComun");
const presencia = require("../../systems/presencia");
const registro = require("../../systems/vozPanel");
const { pantallaPanel } = require("./panel");

const log = createLogger("Voz");
const DESAPARECIDO = new Set([10003, 10008]);

let dejarEscuchar = null;

/** Repinta un panel registrado con el estado actual de la presencia. @returns {Promise<boolean>} */
async function pintarFila(client, guildId, fila) {
    if (!fila) return false;
    try {
        const canal = await client.channels.fetch(fila.canalId);
        if (!canal) {
            registro.olvidar(fila.canalId);
            return false;
        }
        await canal.messages.edit(fila.mensajeId, pantallaPanel(guildId));
        return true;
    } catch (e) {
        if (DESAPARECIDO.has(e.code)) registro.olvidar(fila.canalId);
        else log.debug(`No pude repintar el panel de voz de ${fila.canalId}: ${e.message}`);
        return false;
    }
}

/** Repinta todos los paneles de un servidor. */
async function actualizar(client, guildId) {
    for (const fila of registro.delServidor(guildId)) await pintarFila(client, guildId, fila);
}

/** Repinta todos los paneles registrados (al arrancar el bot, para no dejar un estado viejo). */
async function actualizarTodos(client) {
    for (const fila of registro.todos()) await pintarFila(client, fila.guildId, fila);
}

// Primero pinta ya; las ráfagas dentro del segundo siguiente se agrupan en un único pintado final.
const { programar, fijarCliente, reiniciar } = crearRepintado({
    actualizar,
    log,
    textoError: (id, e) => `No pude actualizar los paneles de voz de ${id}: ${e.message}`,
});

/** Se llama al arrancar: escucha cambios de presencia y pinta una vez todos los paneles guardados. */
function conectar(client) {
    if (dejarEscuchar) dejarEscuchar();
    fijarCliente(client);
    dejarEscuchar = presencia.alCambiar((guildId) => programar(guildId));
    actualizarTodos(client).catch((e) => log.warn(`No pude repintar los paneles de voz al arrancar: ${e.message}`));
}

/** Solo para tests. */
function _reiniciar() {
    reiniciar();
    if (dejarEscuchar) dejarEscuchar();
    dejarEscuchar = null;
}

module.exports = { conectar, actualizar, actualizarTodos, _reiniciar };
