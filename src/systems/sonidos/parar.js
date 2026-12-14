// ⏹️ Parar los sonidos (#639): corta el que suena y vacía la cola, sin tocar el resto del audio (/tts, conversación).
const cola = require("./cola");

const turnos = new Map(); // guildId -> { parado, cortar } del sonido que tiene reservado el servidor

/** El turno de un sonido que empieza. Quien lo toca pone en `cortar` cómo pararlo. */
function nuevoTurno(guildId) {
    const turno = { parado: false, cortar: null };
    turnos.set(guildId, turno);
    return turno;
}

const terminar = (guildId) => void turnos.delete(guildId);

/** Vacía la cola (avisando a cada uno) y corta lo que suena. @returns {boolean} si había algo que parar */
function parar(guildId) {
    const id = String(guildId);
    let habia = false;
    for (let e = cola.siguiente(id); e; e = cola.siguiente(id)) {
        habia = true;
        e.resolve({ ok: false, motivo: `Han parado los sonidos antes de que le tocara «${e.sonido.nombre}».` });
    }
    const turno = turnos.get(id);
    if (!turno) return habia;
    turno.parado = true;
    turno.cortar?.();
    return true;
}

module.exports = { nuevoTurno, terminar, parar };
