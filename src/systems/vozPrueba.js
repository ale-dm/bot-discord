// 🎧 Pruebas de frases de /voz (#702): en memoria, diez minutos, solo para su autor y con enfriamiento para no abusar
// del TTS. El audio se manda en privado; la lectura no suena ni entra en la cola hasta que se confirma.
const { CADUCIDAD_MS, crear } = require("./vozPendientes");

const MAX_PENDIENTES = 30;
const COOLDOWN_MS = 5 * 1000;

const { preparar, obtener, consumir, _reiniciar: reiniciarPendientes } = crear({ maximo: MAX_PENDIENTES, conSonido: true });
const cooldowns = new Map(); // userId -> momento de la última prueba generada

/** Reserva una generación para esa persona; devuelve cuántos segundos faltan si aún está en enfriamiento. */
function reservar(userId, ahora = Date.now(), cooldownMs = COOLDOWN_MS) {
    const id = String(userId);
    if (cooldowns.has(id)) {
        const falta = cooldownMs - (ahora - cooldowns.get(id));
        if (falta > 0) return { ok: false, faltan: Math.ceil(falta / 1000) };
    }
    cooldowns.set(id, ahora);
    return { ok: true };
}

/** Si la generación falla, se puede volver a intentar sin esperar. */
function liberar(userId) {
    cooldowns.delete(String(userId));
}

/** Solo para tests: un reinicio del bot empieza con la memoria vacía. */
function _reiniciar() {
    reiniciarPendientes();
    cooldowns.clear();
}

module.exports = { CADUCIDAD_MS, MAX_PENDIENTES, COOLDOWN_MS, preparar, obtener, consumir, reservar, liberar, _reiniciar };
