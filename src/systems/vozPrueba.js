// 🎧 Pruebas de frases de /voz (#702): en memoria, diez minutos, solo para su autor y con enfriamiento para no abusar
// del TTS. El audio se manda en privado; la lectura no suena ni entra en la cola hasta que se confirma.
const vozEfectos = require("./vozEfectos");

const CADUCIDAD_MS = 10 * 60 * 1000;
const MAX_PENDIENTES = 30;
const COOLDOWN_MS = 5 * 1000;

const pendientes = new Map(); // token -> { guildId, userId, texto, voz, creada }
const cooldowns = new Map(); // userId -> momento de la última prueba generada
let contador = 0;

const copiarVoz = (voz) => (voz && typeof voz === "object" ? { ...voz } : voz);
const copiarSonido = (sonido) => (sonido?.id ? { id: sonido.id, nombre: String(sonido.nombre ?? "") } : null);

/** Olvida las pruebas caducadas. */
function limpiar(ahora) {
    for (const [token, p] of pendientes) {
        if (ahora - p.creada >= CADUCIDAD_MS) pendientes.delete(token);
    }
}

/** Guarda una prueba en espera y devuelve el token para el customId; si hay muchas, quita la más antigua. */
function preparar(guildId, userId, { texto, voz, efecto, sonido } = {}, ahora = Date.now()) {
    limpiar(ahora);
    while (pendientes.size >= MAX_PENDIENTES) pendientes.delete(pendientes.keys().next().value);
    const token = `${ahora.toString(36)}-${++contador}`;
    pendientes.set(token, {
        guildId: String(guildId),
        userId: String(userId),
        texto: String(texto ?? ""),
        voz: copiarVoz(voz),
        efecto: vozEfectos.normalizar(efecto),
        sonido: copiarSonido(sonido),
        creada: ahora,
    });
    return token;
}

/** La prueba de ese token si es de esa persona y servidor y no ha caducado. */
function obtener(token, { guildId, userId, ahora = Date.now() } = {}) {
    limpiar(ahora);
    const p = pendientes.get(String(token));
    if (!p || p.guildId !== String(guildId) || p.userId !== String(userId)) return null;
    return {
        texto: p.texto,
        voz: copiarVoz(p.voz),
        ...(p.efecto && { efecto: p.efecto }),
        ...(p.sonido && { sonido: { ...p.sonido } }),
    };
}

/** La prueba ya se ha soltado (o se descarta): no se puede volver a usar. */
function consumir(token) {
    pendientes.delete(String(token));
}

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
    pendientes.clear();
    cooldowns.clear();
    contador = 0;
}

module.exports = { CADUCIDAD_MS, MAX_PENDIENTES, COOLDOWN_MS, preparar, obtener, consumir, reservar, liberar, _reiniciar };
