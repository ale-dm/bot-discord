// 💰 Pago de los premios que quedaron sin cobrar antes de que se cobraran solos (#961), al arrancar la versión nueva.
// Usa el mismo plan que el simulacro (sistemas/premios/calculo) y cada pago va por su sistema de siempre, en una
// transacción y con la marca de cobrado: si el bot se reinicia a medias, lo ya cobrado no se vuelve a pagar y lo que
// falló sigue sin marcar. Solo entra lo que hoy se podía reclamar: logros completados, encargos de esta semana y
// niveles de la temporada del pase en curso.
const db = require("../../core/db");
const { createLogger } = require("../../core/logger");
const { planificar, resumenPlan } = require("./calculo");

const log = createLogger("Premios");

/** El plan de lo pendiente con el catálogo real de logros (incluidos los trofeos de Plex de cada servidor). */
function planPendiente(ahora = Date.now()) {
    const achievements = require("../achievementsSystem");
    return planificar(db, { ahora, logroDe: (guildId, id) => achievements.getById(id, guildId) });
}

function pagarLogros(entradas) {
    const achievements = require("../achievementsSystem");
    let pagados = 0;
    for (const e of entradas) {
        try {
            if (achievements.claimAchievement(e.guildId, e.userId, e.achievementId).ok) pagados++;
        } catch (err) {
            log.warn(`No se pudo pagar el logro ${e.achievementId} de ${e.userId} en ${e.guildId}: ${err.message}`);
        }
    }
    return pagados;
}

function pagarEncargos(entradas, ahora) {
    const encargos = require("../encargos");
    let pagados = 0;
    for (const e of entradas) {
        try {
            if (encargos.reclamar(e.guildId, e.userId, e.slot, ahora).ok) pagados++;
        } catch (err) {
            log.warn(`No se pudo pagar el encargo ${e.slot} de ${e.userId} en ${e.guildId}: ${err.message}`);
        }
    }
    return pagados;
}

function pagarPase(entradas, ahora) {
    const pase = require("../pase/pase");
    let pagados = 0;
    for (const e of entradas) {
        try {
            if (pase.reclamar(e.guildId, e.userId, ahora).ok) pagados++;
        } catch (err) {
            log.warn(`No se pudo pagar el pase de ${e.userId} en ${e.guildId}: ${err.message}`);
        }
    }
    return pagados;
}

/**
 * Paga una sola vez lo que quedó pendiente de logros, encargos de la semana y niveles del pase.
 * @returns {{ pagados: number, resumen: object }}
 */
function pagarPendientes(ahora = Date.now()) {
    const plan = planPendiente(ahora);
    const resumen = resumenPlan(plan);
    const pagados = pagarLogros(plan.logros) + pagarEncargos(plan.encargos, ahora) + pagarPase(plan.pase, ahora);
    if (resumen.pagos) {
        log.info(
            `Premios atrasados: ${pagados} pagos · ${resumen.personas} personas · ${resumen.bruto} brutos · ${resumen.impuestos} de impuestos · ${resumen.neto} netos (logros ${resumen.desglose.logros.pagos}, encargos ${resumen.desglose.encargos.pagos}, pase ${resumen.desglose.pase.pagos})`,
        );
    }
    return { pagados, resumen };
}

module.exports = { planPendiente, pagarPendientes };
