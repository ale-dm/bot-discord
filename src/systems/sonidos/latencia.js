// ⏱️ Espera de un sonido pulsado (#881): milisegundos desde que se creó la interacción (incluye lo que tarda en llegar)
// hasta que empieza a oírse, y si hubo que entrar al canal. Sin nombres de personas ni datos guardados.
const { createLogger } = require("../../core/logger");

const log = createLogger("Sonidos");

/** Deja una línea info con la espera y si hubo que entrar al canal o ya estaba conectado. */
function registrarEspera(interaction, { entroAlCanal } = {}) {
    const creada = Number(interaction?.createdTimestamp);
    const ms = Number.isFinite(creada) ? Math.max(0, Math.round(Date.now() - creada)) : null;
    const espera = ms === null ? "?" : String(ms);
    const conexion = entroAlCanal ? "entró al canal" : "ya estaba conectado";
    log.info(`Sonido pulsado: ${espera} ms hasta el primer audio (${conexion})`);
}

module.exports = { registrarEspera };
