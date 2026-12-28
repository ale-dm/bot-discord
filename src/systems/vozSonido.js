// 💾 Lecturas pendientes de guardar como sonido (#706): en memoria, diez minutos, solo para su autor y con la clave
// en el customId. No guarda ficheros temporales; al confirmar se sintetiza y se pasa por la vía de sonidos.
const vozEfectos = require("./vozEfectos");

const CADUCIDAD_MS = 10 * 60 * 1000;
const MAX_PENDIENTES = 50;

const pendientes = new Map(); // token -> { guildId, userId, texto, voz, creada }
let contador = 0;

const copiarVoz = (voz) => (voz && typeof voz === "object" ? { ...voz } : voz);

/** Olvida las lecturas caducadas. */
function limpiar(ahora) {
    for (const [token, p] of pendientes) {
        if (ahora - p.creada >= CADUCIDAD_MS) pendientes.delete(token);
    }
}

/** Guarda una lectura en espera y devuelve el token para el customId; si hay muchas, quita la más antigua. */
function preparar(guildId, userId, { texto, voz, efecto } = {}, ahora = Date.now()) {
    limpiar(ahora);
    while (pendientes.size >= MAX_PENDIENTES) pendientes.delete(pendientes.keys().next().value);
    const token = `${ahora.toString(36)}-${++contador}`;
    pendientes.set(token, {
        guildId: String(guildId),
        userId: String(userId),
        texto: String(texto ?? ""),
        voz: copiarVoz(voz),
        efecto: vozEfectos.normalizar(efecto),
        creada: ahora,
    });
    return token;
}

/** La lectura de ese token si es de esa persona y servidor y no ha caducado. */
function obtener(token, { guildId, userId, ahora = Date.now() } = {}) {
    const p = pendientes.get(String(token));
    if (!p || p.guildId !== String(guildId) || p.userId !== String(userId) || ahora - p.creada >= CADUCIDAD_MS) return null;
    return { texto: p.texto, voz: copiarVoz(p.voz), ...(p.efecto && { efecto: p.efecto }) };
}

/** La lectura ya se ha guardado o propuesto: no se puede volver a usar. */
function consumir(token) {
    pendientes.delete(String(token));
}

/** Solo para tests: un reinicio del bot empieza con la memoria vacía. */
function _reiniciar() {
    pendientes.clear();
    contador = 0;
}

module.exports = { CADUCIDAD_MS, MAX_PENDIENTES, preparar, obtener, consumir, _reiniciar };
