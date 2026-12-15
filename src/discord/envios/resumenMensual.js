// Adaptador del resumen mensual de actividad (#697): manda por DM el resumen privado de cada persona con actividad
// el mes anterior. Las reglas y los datos viven en src/systems/resumenMensual.
const resumenMensual = require("../../systems/resumenMensual");
const avisosDm = require("../../systems/avisosDm");
const { createLogger } = require("../../core/logger");

const log = createLogger("ResumenMensual");

/** Cron (cada hora) y arranque: el día 1 desde las 10:00 (Madrid), el resumen del mes anterior por DM. */
async function enviarSiToca(client, ahora = Date.now()) {
    const mes = resumenMensual.mesSiToca(ahora);
    if (!mes) return 0;
    let enviados = 0;
    for (const guild of client.guilds.cache.values()) {
        for (const userId of resumenMensual.candidatos(guild.id, mes)) {
            if (resumenMensual.yaEnviado(guild.id, userId, mes)) continue;
            if (avisosDm.silenciado(userId, "resumen_mensual")) continue;
            if (!resumenMensual.marcarEnviado(guild.id, userId, mes, ahora)) continue;
            const payload = {
                content: resumenMensual.mensaje(resumenMensual.resumen(guild.id, userId, mes)),
                allowedMentions: { parse: [] },
            };
            if (await avisosDm.enviarAviso(client, userId, "resumen_mensual", payload)) enviados++;
        }
    }
    if (enviados) log.info(`Resumen mensual de actividad (${mes.mes}): ${enviados} DMs`);
    return enviados;
}

module.exports = { enviarSiToca };
