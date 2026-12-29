// Bloqueo personal para apostar: primero la autoexclusión (#463), que no deja jugar a nada del casino, y después el
// límite de pérdidas (#319). Devuelve el motivo ya listo para enseñar (sin el ❌ inicial) o null si puede jugar.
const autoexclusion = require("./casinoAutoexclusion");
const limitePerdidas = require("./limitePerdidas");

const limpiar = (motivo) => (motivo ? String(motivo).replace(/^❌\s*/, "") : null);

/** Motivo por el que está autoexcluido ahora, o null. */
const motivoAutoexclusion = (userId, ahora = Date.now()) => limpiar(autoexclusion.mensajeBloqueo(userId, ahora));

/** Motivo por el que `cantidad` pasaría su límite de pérdidas, o null. */
const motivoLimite = (userId, cantidad, ahora = Date.now()) => limpiar(limitePerdidas.motivoDeBloqueo(userId, cantidad, ahora));

/** Autoexclusión o, si no lo está, límite de pérdidas; en ese orden. */
const motivoBloqueo = (userId, cantidad, ahora = Date.now()) => motivoAutoexclusion(userId, ahora) || motivoLimite(userId, cantidad, ahora);

module.exports = { motivoAutoexclusion, motivoLimite, motivoBloqueo };
