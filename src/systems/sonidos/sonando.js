// 🕘 Lo que suena ahora y lo último que sonó en cada servidor (#857): datos crudos, sin presentación ni Discord.
// El escapado de markdown y la pintura se hacen en quien lo enseña.
const { EventEmitter } = require("events");
const { createLogger } = require("../../core/logger");

const log = createLogger("Sonidos");
const cambios = new EventEmitter();
const sonandoPor = new Map(); // guildId -> Map(turno -> { sonidoId, nombre, quien })
const ultimos = new Map(); // guildId -> { sonidoId, nombre, quien }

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
function anunciar({ guildId, sonidoId, nombre, quien }) {
    const id = String(guildId);
    const turno = Symbol(nombre);
    const dato = { sonidoId, nombre, quien };
    const actual = sonandoPor.get(id) || new Map();
    sonandoPor.set(id, actual.set(turno, dato));
    ultimos.set(id, copia(dato));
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

/** Solo para tests. */
function _reiniciar() {
    sonandoPor.clear();
    ultimos.clear();
}

module.exports = { cambios, anunciar, ahora, ultimo, marcados, _reiniciar };
