// 🔄 Repintado del panel nuevo de sonidos (#858): escucha los cambios y edita el mensaje registrado.
const { MessageFlags } = require("discord.js");
const { createLogger } = require("../core/logger");
const { cambios } = require("../systems/sonidos/cambios");
const sonando = require("../systems/sonidos/sonando");
const registro = require("./registro");
const { pantallaPanel } = require("./panel");

const log = createLogger("Sonidos");
const ESPERA_MS = 1000;
const DESAPARECIDO = new Set([10003, 10008]);

let cliente = null;
const estados = new Map(); // guildId -> { editado, temporizador }

/** Repinta un panel registrado con su vista guardada. @returns {Promise<boolean>} */
async function pintarFila(client, guildId, fila) {
    if (!fila || fila.modo !== "normal") return false;
    try {
        const canal = await client.channels.fetch(fila.canalId);
        const vista = { pagina: fila.pagina, categoria: fila.categoria, orden: fila.orden };
        await canal.messages.edit(fila.mensajeId, pantallaPanel(guildId, vista));
        return true;
    } catch (e) {
        if (DESAPARECIDO.has(e.code)) registro.olvidar(fila.canalId);
        else log.debug(`No pude repintar el panel nuevo de ${fila.canalId}: ${e.message}`);
        return false;
    }
}

/** Repinta todos los paneles normales de un servidor. */
async function actualizar(client, guildId) {
    for (const fila of registro.delServidor(guildId)) {
        if (fila.modo !== "normal") continue;
        await pintarFila(client, guildId, fila);
    }
}

/** Repinta el panel normal de un canal concreto (para los PR siguientes). */
async function repintarCanal(client, guildId, canalId) {
    return pintarFila(client, guildId, registro.delCanal(canalId));
}

function lanzar(id) {
    const estado = estados.get(id);
    if (!estado || !cliente) return;
    estado.editado = Date.now();
    actualizar(cliente, id).catch((e) => log.warn(`No pude actualizar los paneles nuevos de ${id}: ${e.message}`));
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

const alCambiar = (guildId) => programar(guildId);

/** Se llama al arrancar: escucha cambios de lo que suena y de los propios sonidos. */
function conectar(client) {
    cliente = client;
    sonando.cambios.off("cambio", alCambiar);
    sonando.cambios.on("cambio", alCambiar);
    cambios.off("cambio", alCambiar);
    cambios.on("cambio", alCambiar);
}

/** El panel recién publicado sustituye al anterior de su canal en el registro nuevo. */
async function publicado(interaction) {
    try {
        const mensaje = await interaction.fetchReply();
        const efimero =
            typeof mensaje.flags === "number"
                ? (mensaje.flags & MessageFlags.Ephemeral) !== 0
                : mensaje.flags?.has?.(MessageFlags.Ephemeral);
        if (efimero) return;
        const previo = registro.sustituir(interaction.guildId, mensaje.channelId, mensaje.id);
        if (previo && previo !== mensaje.id) await interaction.channel.messages.delete(previo);
    } catch (e) {
        log.debug(`No pude sustituir el panel nuevo anterior: ${e.message}`);
    }
}

/** Solo para tests. */
function _reiniciar() {
    for (const estado of estados.values()) {
        if (estado.temporizador) clearTimeout(estado.temporizador);
    }
    estados.clear();
    cliente = null;
}

module.exports = { conectar, actualizar, repintarCanal, publicado, _reiniciar };
