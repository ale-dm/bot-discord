// 🔄 Repintado del panel nuevo de sonidos (#858): escucha los cambios y edita el mensaje registrado.
const { MessageFlags } = require("discord.js");
const { createLogger } = require("../core/logger");
const { crearRepintado } = require("../paneles/repintadoComun");
const { cambios } = require("../systems/sonidos/cambios");
const sonando = require("../systems/sonidos/sonando");
const registro = require("./registro");
const { pantallaPanel } = require("./panel");

const log = createLogger("Sonidos");
const DESAPARECIDO = new Set([10003, 10008]);

let myinstants = null;

/** MyInstants registra aquí cómo pintar su vista guardada, sin que repintado lo importe. */
function registrarMyInstants(manejadores) {
    myinstants = manejadores && typeof manejadores.pintar === "function" ? manejadores : null;
}

const olvidarVistaMyInstants = (mensajeId) => {
    if (mensajeId) myinstants?.olvidar?.(mensajeId);
};

/** Repinta un panel registrado con su vista guardada. @returns {Promise<boolean>} */
async function pintarFila(client, guildId, fila) {
    if (!fila || (fila.modo !== "normal" && fila.modo !== "myinstants")) return false;
    if (fila.modo === "myinstants" && !myinstants) return false;
    try {
        const canal = await client.channels.fetch(fila.canalId);
        let payload;
        if (fila.modo === "normal") {
            const vista = { pagina: fila.pagina, categoria: fila.categoria, orden: fila.orden };
            payload = pantallaPanel(guildId, vista);
        } else {
            // Se lee la vista justo antes de editar: si mientras tanto se pidió otra página, pinta esa.
            payload = myinstants.pintar(guildId, fila.mensajeId);
            if (!payload) return false;
        }
        await canal.messages.edit(fila.mensajeId, payload);
        return true;
    } catch (e) {
        if (DESAPARECIDO.has(e.code)) {
            registro.olvidar(fila.canalId);
            olvidarVistaMyInstants(fila.mensajeId);
        } else log.debug(`No pude repintar el panel nuevo de ${fila.canalId}: ${e.message}`);
        return false;
    }
}

/** Repinta todos los paneles de un servidor, usando la vista guardada de cada uno. */
async function actualizar(client, guildId) {
    for (const fila of registro.delServidor(guildId)) await pintarFila(client, guildId, fila);
}

/** Repinta el panel normal de un canal concreto (para los PR siguientes). */
async function repintarCanal(client, guildId, canalId) {
    return pintarFila(client, guildId, registro.delCanal(canalId));
}

// Primero pinta ya; las ráfagas dentro del segundo siguiente se agrupan en un único pintado final.
const { programar, fijarCliente, reiniciar } = crearRepintado({
    actualizar,
    log,
    textoError: (id, e) => `No pude actualizar los paneles nuevos de ${id}: ${e.message}`,
});

/** Se llama al arrancar: escucha cambios de lo que suena y de los propios sonidos. */
function conectar(client) {
    fijarCliente(client);
    sonando.cambios.off("cambio", programar);
    sonando.cambios.on("cambio", programar);
    cambios.off("cambio", programar);
    cambios.on("cambio", programar);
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
        olvidarVistaMyInstants(mensaje.id);
        if (previo) {
            olvidarVistaMyInstants(previo);
            if (previo !== mensaje.id) await interaction.channel.messages.delete(previo);
        }
    } catch (e) {
        log.debug(`No pude sustituir el panel nuevo anterior: ${e.message}`);
    }
}

/** Solo para tests. */
function _reiniciar() {
    reiniciar();
}

module.exports = { conectar, actualizar, repintarCanal, registrarMyInstants, publicado, _reiniciar };
