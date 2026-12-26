// 🔄 Repintado del panel /voz (#969): escucha los cambios de presencia y edita los paneles registrados.
const { createLogger } = require("../../core/logger");
const presencia = require("../../systems/presencia");
const registro = require("../../systems/vozPanel");
const { pantallaPanel } = require("./panel");

const log = createLogger("Voz");
const ESPERA_MS = 1000;
const DESAPARECIDO = new Set([10003, 10008]);

let cliente = null;
let dejarEscuchar = null;
const estados = new Map(); // guildId -> { editado, temporizador }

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

function lanzar(id) {
    const estado = estados.get(id);
    if (!estado || !cliente) return;
    estado.editado = Date.now();
    actualizar(cliente, id).catch((e) => log.warn(`No pude actualizar los paneles de voz de ${id}: ${e.message}`));
}

/** Primero pinta ya; las ráfagas dentro del segundo siguiente se agrupan en un único pintado final. */
function programar(guildId) {
    if (!cliente) return;
    const id = String(guildId);
    let estado = estados.get(id);
    if (!estado) {
        estado = { editado: -Infinity, temporizador: null };
        estados.set(id, estado);
    }
    const espera = estado.editado + ESPERA_MS - Date.now();
    if (espera <= 0) {
        if (estado.temporizador) {
            clearTimeout(estado.temporizador);
            estado.temporizador = null;
        }
        lanzar(id);
        return;
    }
    if (estado.temporizador) return;
    estado.temporizador = setTimeout(() => {
        estado.temporizador = null;
        lanzar(id);
    }, espera);
    estado.temporizador.unref?.();
}

/** Se llama al arrancar: escucha cambios de presencia y pinta una vez todos los paneles guardados. */
function conectar(client) {
    if (dejarEscuchar) dejarEscuchar();
    cliente = client;
    dejarEscuchar = presencia.alCambiar((guildId) => programar(guildId));
    actualizarTodos(client).catch((e) => log.warn(`No pude repintar los paneles de voz al arrancar: ${e.message}`));
}

/** Solo para tests. */
function _reiniciar() {
    for (const estado of estados.values()) {
        if (estado.temporizador) clearTimeout(estado.temporizador);
    }
    estados.clear();
    if (dejarEscuchar) dejarEscuchar();
    dejarEscuchar = null;
    cliente = null;
}

module.exports = { conectar, actualizar, actualizarTodos, _reiniciar };
