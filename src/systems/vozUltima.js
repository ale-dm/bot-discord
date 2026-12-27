// 🔁 Última lectura hecha desde /voz (#663): en memoria, con texto, voz y efecto, para poder repetirla sin volver a escribirla.
const vozEfectos = require("./vozEfectos");

const CADUCIDAD_MS = 10 * 60 * 1000;

const ultimas = new Map(); // guildId -> { texto, voz, efecto, sonido, guardada }

const copiarVoz = (voz) => (voz && typeof voz === "object" ? { ...voz } : voz);
const copiarSonido = (sonido) => (sonido?.id ? { id: sonido.id, nombre: String(sonido.nombre ?? "") } : null);

/** Guarda la última lectura del servidor con el momento actual. */
function guardar(guildId, { texto, voz, efecto, sonido } = {}, ahora = Date.now()) {
    const id = String(guildId);
    if (!texto) {
        ultimas.delete(id);
        return;
    }
    ultimas.set(id, {
        texto: String(texto),
        voz: copiarVoz(voz),
        efecto: vozEfectos.normalizar(efecto),
        sonido: copiarSonido(sonido),
        guardada: ahora,
    });
}

/** La última lectura si no ha caducado; si caducó, se olvida y devuelve null. */
function obtener(guildId, ahora = Date.now()) {
    const id = String(guildId);
    const ultima = ultimas.get(id);
    if (!ultima) return null;
    if (ahora - ultima.guardada >= CADUCIDAD_MS) {
        ultimas.delete(id);
        return null;
    }
    return {
        texto: ultima.texto,
        voz: copiarVoz(ultima.voz),
        ...(ultima.efecto && { efecto: ultima.efecto }),
        ...(ultima.sonido && { sonido: { ...ultima.sonido } }),
    };
}

/** Solo para tests: un reinicio del bot también empieza con la memoria vacía. */
function _reiniciar() {
    ultimas.clear();
}

module.exports = { CADUCIDAD_MS, guardar, obtener, _reiniciar };
