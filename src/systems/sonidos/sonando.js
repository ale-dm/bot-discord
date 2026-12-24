// 🕘 Lo que suena ahora y lo último que sonó en cada servidor (#857): datos crudos, sin presentación ni Discord.
// El escapado de markdown y la pintura se hacen en quien lo enseña.
const { EventEmitter } = require("events");
const { createLogger } = require("../../core/logger");

const log = createLogger("Sonidos");
const cambios = new EventEmitter();
const sonandoPor = new Map(); // guildId -> Map(turno -> { sonidoId, nombre, quien })
const ultimos = new Map(); // guildId -> { sonidoId, nombre, quien }
const historialPor = new Map(); // guildId -> [{ clave, sonidoId, nombre, quien, cuando }] del más reciente al más antiguo
const HISTORIAL_MAX = 10;
let siguienteClave = 1;

const copia = (dato) => ({ ...dato });
const deGuild = (guildId) => [...(sonandoPor.get(String(guildId))?.values() ?? [])];

/** Avisa del cambio sin dejar que un listener roto tumbe la reproducción. */
function avisar(guildId) {
    try {
        cambios.emit("cambio", String(guildId));
    } catch (e) {
        log.warn(`Un listener de «cambio» de sonidos falló: ${e.message}`);
    }
}

/**
 * Apunta un sonido que ha empezado a sonar.
 * @returns {() => void} hay que llamarla cuando deje de sonar
 */
function anunciar({ guildId, sonidoId, nombre, quien, efecto = null }) {
    const id = String(guildId);
    const turno = Symbol(nombre);
    const dato = { sonidoId, nombre, quien, ...(efecto && { efecto }) };
    const actual = sonandoPor.get(id) || new Map();
    sonandoPor.set(id, actual.set(turno, dato));
    ultimos.set(id, copia(dato));
    const lista = historialPor.get(id) || [];
    lista.unshift({ clave: siguienteClave++, sonidoId: sonidoId ?? null, nombre, quien, cuando: Date.now() });
    if (lista.length > HISTORIAL_MAX) lista.length = HISTORIAL_MAX;
    historialPor.set(id, lista);
    avisar(id);
    return () => {
        if (!actual.delete(turno)) return;
        if (!actual.size) sonandoPor.delete(id);
        avisar(id);
    };
}

/** Los sonidos que suenan ahora mismo en el servidor, como datos crudos. */
function ahora(guildId) {
    return deGuild(guildId).map(copia);
}

/** El último sonido anunciado en el servidor, o null si no se ha anunciado ninguno. */
function ultimo(guildId) {
    const dato = ultimos.get(String(guildId));
    return dato ? copia(dato) : null;
}

/** Los ids de los sonidos que suenan ahora, incluidos los de MyInstants (`mi:<archivo>`). */
function marcados(guildId) {
    return new Set(deGuild(guildId).map((s) => s.sonidoId));
}

/** Los últimos sonidos anunciados por una persona en el servidor, del más reciente al más antiguo (como mucho 10). */
function historial(guildId) {
    return (historialPor.get(String(guildId)) || []).map(copia);
}

/** Solo para tests. */
function _reiniciar() {
    sonandoPor.clear();
    ultimos.clear();
    historialPor.clear();
    siguienteClave = 1;
}

module.exports = { HISTORIAL_MAX, cambios, anunciar, ahora, ultimo, marcados, historial, _reiniciar };
