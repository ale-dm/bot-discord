// 🔊 Un panel de sonidos vivo por canal (#766): al publicar uno se quita el anterior, y cuando cambian los sonidos se repinta
// sin que nadie tenga que volver a escribir /sonidos (#648). La vista (página, categoría, orden) se lee del propio mensaje.
const { MessageFlags } = require("discord.js");
const registro = require("../systems/sonidos/panelesVivos");
const { createLogger } = require("../core/logger");
const { cambios } = require("../systems/sonidos/cambios");
const { pantallaSonidos, leerVista } = require("./sonidos");

const log = createLogger("Sonidos");
const ESPERA_MS = 1000; // varios cambios seguidos (una tanda de subidas) se pintan una vez
const DESAPARECIDO = new Set([10003, 10008]); // canal o mensaje que ya no existen
const TITULO_MYINSTANTS = "🔎 MyInstants";
const esMyInstants = (titulo) => String(titulo ?? "").startsWith(TITULO_MYINSTANTS);

const pendientes = new Map(); // guildId -> temporizador

/** El mensaje del panel registrado en un canal, o null si ya no hay o no se puede leer. */
async function mensajeDe(client, canalId) {
    const fila = registro.delCanal(canalId);
    if (!fila) return null;
    try {
        const canal = await client.channels.fetch(fila.canalId);
        return await canal.messages.fetch(fila.mensajeId);
    } catch (e) {
        if (DESAPARECIDO.has(e.code)) registro.olvidar(canalId);
        else log.debug(`No pude leer el panel de ${canalId}: ${e.message}`);
        return null;
    }
}

/** La vista del panel registrado en un canal, o null si ya no existe. */
async function vistaDe(client, canalId) {
    const mensaje = await mensajeDe(client, canalId);
    return mensaje ? leerVista(mensaje.components) : null;
}

/** Si el panel registrado está enseñando MyInstants, no se pisa: quien busca manda hasta que vuelva solo (#830). */
async function esPanelMyInstants(client, canalId) {
    const mensaje = await mensajeDe(client, canalId);
    return esMyInstants(mensaje?.embeds?.[0]?.title);
}

/** Repinta el panel registrado de un canal con la vista pedida. @returns {Promise<boolean>} si se pudo pintar */
async function repintar(client, guildId, canalId, { pagina = 0, categoria = "", orden = "nombre" } = {}) {
    const mensaje = await mensajeDe(client, canalId);
    if (!mensaje || esMyInstants(mensaje.embeds?.[0]?.title)) return false;
    try {
        await mensaje.edit(pantallaSonidos(guildId, pagina, { categoria, orden }));
        return true;
    } catch (e) {
        if (DESAPARECIDO.has(e.code)) registro.olvidar(canalId);
        else log.debug(`No pude repintar el panel de ${canalId}: ${e.message}`);
        return false;
    }
}

/** El panel recién publicado pasa a ser el del canal, y el que hubiera antes se borra. */
async function publicado(interaction) {
    try {
        const mensaje = await interaction.fetchReply();
        if (mensaje.flags?.has?.(MessageFlags.Ephemeral)) return;
        const previo = registro.sustituir(interaction.guildId, mensaje.channelId, mensaje.id);
        if (previo && previo !== mensaje.id) await interaction.channel.messages.delete(previo);
    } catch (e) {
        log.debug(`No pude sustituir el panel anterior: ${e.message}`);
    }
}

/** Repinta los paneles del servidor conservando la vista de cada uno; los que ya no existen se olvidan. */
async function actualizar(client, guildId) {
    for (const { canalId, mensajeId } of registro.delServidor(guildId)) {
        try {
            const canal = await client.channels.fetch(canalId);
            const mensaje = await canal.messages.fetch(mensajeId);
            // Si está enseñando MyInstants no se toca: ↩️ Volver ya lo pintará al día.
            if (esMyInstants(mensaje.embeds?.[0]?.title)) continue;
            const { pagina, ...vista } = leerVista(mensaje.components);
            await mensaje.edit(pantallaSonidos(guildId, pagina, vista));
        } catch (e) {
            if (DESAPARECIDO.has(e.code)) registro.olvidar(canalId);
            else log.debug(`No pude actualizar el panel de ${canalId}: ${e.message}`);
        }
    }
}

/** Al arrancar, un panel que se quedó en MyInstants vuelve al normal con la vista de sus botones (#830). */
async function restaurarMyInstants(client) {
    for (const { canalId, guildId, mensajeId } of registro.todos()) {
        try {
            const canal = await client.channels.fetch(canalId);
            const mensaje = await canal.messages.fetch(mensajeId);
            if (!esMyInstants(mensaje.embeds?.[0]?.title)) continue;
            const { pagina, ...vista } = leerVista(mensaje.components);
            await mensaje.edit(pantallaSonidos(guildId, pagina, vista));
        } catch (e) {
            if (DESAPARECIDO.has(e.code)) registro.olvidar(canalId);
            else log.debug(`No pude restaurar el panel de ${canalId}: ${e.message}`);
        }
    }
}

/** Se llama al arrancar: desde entonces los cambios en los sonidos repintan los paneles. */
function conectar(client) {
    restaurarMyInstants(client).catch((e) => log.warn(`No pude restaurar los paneles de MyInstants: ${e.message}`));
    cambios.on("cambio", (guildId) => {
        if (pendientes.has(guildId)) return;
        const temporizador = setTimeout(() => {
            pendientes.delete(guildId);
            actualizar(client, guildId).catch((e) => log.warn(`No pude actualizar los paneles de ${guildId}: ${e.message}`));
        }, ESPERA_MS);
        temporizador.unref?.();
        pendientes.set(guildId, temporizador);
    });
}

module.exports = { publicado, actualizar, vistaDe, repintar, esPanelMyInstants, restaurarMyInstants, conectar };
