// 🎚️ Efectos para el siguiente sonido de una persona (#761, #656): estado en memoria por servidor y persona, con
// caducidad. No se guarda en BD y solo lo consume el lanzamiento que de verdad empieza a sonar.
const DURACION_MS = 10 * 60 * 1000;

const EFECTOS = {
    reves: { etiqueta: "al revés", opcion: "↩️ Al revés" },
    lento: { etiqueta: "cámara lenta", opcion: "🐌 Cámara lenta" },
    agudo: { etiqueta: "voz aguda", opcion: "🐿️ Voz aguda" },
    grave: { etiqueta: "voz grave", opcion: "🐻 Voz grave" },
};
const SIN_EFECTO = { etiqueta: "", opcion: "🚫 Sin efecto" };

const estados = new Map(); // `${guildId}:${userId}` -> { efecto, expira }
const clave = (guildId, userId) => `${String(guildId)}:${String(userId)}`;

/** El nombre visible del efecto («al revés»…), o vacío si no hay efecto. */
const etiqueta = (efecto) => EFECTOS[efecto]?.etiqueta ?? SIN_EFECTO.etiqueta;
const opcion = (efecto) => EFECTOS[efecto]?.opcion ?? SIN_EFECTO.opcion;
const esEfecto = (efecto) => Object.hasOwn(EFECTOS, efecto);

/** Elige el efecto para el siguiente sonido de esa persona, o lo quita con null/undefined. */
function elegir(guildId, userId, efecto, ahora = Date.now()) {
    const k = clave(guildId, userId);
    if (!efecto) {
        estados.delete(k);
        return null;
    }
    if (!esEfecto(efecto)) return null;
    estados.set(k, { efecto, expira: ahora + DURACION_MS });
    return efecto;
}

/** El efecto activo de esa persona, o null si no tiene o ya caducó. */
function actual(guildId, userId, ahora = Date.now()) {
    const k = clave(guildId, userId);
    const dato = estados.get(k);
    if (!dato) return null;
    if (dato.expira <= ahora) {
        estados.delete(k);
        return null;
    }
    return dato.efecto;
}

/** Consume el efecto al empezar a sonar; si `esperado` ya no es el activo, no toca el nuevo. */
function consumir(guildId, userId, esperado = null, ahora = Date.now()) {
    const k = clave(guildId, userId);
    const efecto = actual(guildId, userId, ahora);
    if (!efecto || (esperado && efecto !== esperado)) return null;
    estados.delete(k);
    return efecto;
}

/** Solo para tests. */
function _reiniciar() {
    estados.clear();
}

module.exports = { DURACION_MS, EFECTOS, SIN_EFECTO, etiqueta, opcion, esEfecto, elegir, actual, consumir, _reiniciar };
