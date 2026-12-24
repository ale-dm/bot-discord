// 🎲 Modo caos (#754): con el ajuste `sonidos.caos` encendido, el bot suelta un sonido al azar cada 5–15 minutos si ya
// está en un canal de voz (presencia de /conectar o guardia) y hay al menos una persona. Nunca entra al canal por esto,
// elige solo sonidos sin roles restringidos, no suena encima de otro sonido ni gasta efecto, uso, XP o premios, y para
// sus temporizadores si se apaga el ajuste o se acaba la presencia.
const guildSettings = require("../guildSettings");
const presenciaReal = require("../presencia");
const ajustes = require("./ajustes");
const { createLogger } = require("../../core/logger");

const log = createLogger("Sonidos").child("Caos");

const MIN_MS = 5 * 60 * 1000;
const MAX_MS = 15 * 60 * 1000;
const timers = new Map(); // guildId -> { handle }
const versiones = new Map(); // guildId -> número de generación para cancelar disparos en vuelo

let puerto = null;
let dejarEscuchar = null;
let opciones = {};

const ahora = () => (typeof opciones.ahora === "function" ? opciones.ahora() : (opciones.ahora ?? Date.now()));
const azar = () => (typeof opciones.azar === "function" ? opciones.azar() : (opciones.azar ?? Math.random()));
const acotado = (n) => Math.min(1, Math.max(0, Number(n) || 0));

/** Milisegundos hasta el siguiente sonido: entre 5 y 15 minutos según `azar`. */
function intervalo() {
    return Math.round(MIN_MS + acotado(azar()) * (MAX_MS - MIN_MS));
}

/** El ajuste del servidor, apagado por defecto. */
const activado = (guildId) => Boolean(guildSettings.getSettings(guildId)?.sonidos?.caos);

/** Los sonidos del servidor que no tienen roles restringidos. */
function sonidosLibres(guildId) {
    const id = String(guildId);
    const restringidos = ajustes.conRestriccion(id);
    return (puerto?.sonidos?.listar(id) || []).filter((s) => !restringidos.has(s.id));
}

/** Elige uno de los sonidos libres, o null si no hay ninguno. */
function elegirSonido(guildId) {
    const libres = sonidosLibres(guildId);
    if (!libres.length) return null;
    const i = Math.floor(acotado(azar()) * libres.length);
    return libres[Math.min(libres.length - 1, i)];
}

/** ¿Toca tener un temporizador?: ajuste encendido, presencia activa y alguna persona (no bot) en el canal. */
function debeSonar(guildId) {
    if (!puerto?.sonidos || !puerto?.presencia) return false;
    if (!activado(guildId)) return false;
    const p = puerto.presencia.actual(guildId);
    if (!p) return false;
    try {
        return (puerto.presencia.hayPersonas || presenciaReal.hayPersonas)(p);
    } catch {
        return false;
    }
}

/** Cancela el temporizador pendiente de ese servidor y descarta cualquier disparo en vuelo. */
function parar(guildId) {
    const id = String(guildId);
    versiones.set(id, (versiones.get(id) || 0) + 1);
    const entrada = timers.get(id);
    if (!entrada) return;
    timers.delete(id);
    try {
        (opciones.cancelar || ((t) => clearTimeout(t)))(entrada.handle);
    } catch (e) {
        log.warn(`No pude cancelar el temporizador del modo caos de ${id}: ${e.message}`);
    }
}

function programar(guildId) {
    const id = String(guildId);
    parar(id);
    if (!debeSonar(id)) return;
    const version = versiones.get(id) || 0;
    const entrada = { handle: null };
    timers.set(id, entrada);
    const programarTiempo = opciones.programar || ((fn, ms) => setTimeout(fn, ms));
    try {
        entrada.handle = programarTiempo(() => {
            if (timers.get(id) !== entrada) return;
            timers.delete(id);
            void disparar(id, version);
        }, intervalo());
        entrada.handle?.unref?.();
    } catch (e) {
        timers.delete(id);
        log.warn(`No pude programar el modo caos de ${id}: ${e.message}`);
    }
}

/** Pone o quita el temporizador según lo que toque ahora, sin duplicarlo si ya había uno válido. */
function revisar(guildId) {
    const id = String(guildId);
    try {
        if (!debeSonar(id)) {
            parar(id);
            return false;
        }
        if (!timers.has(id)) programar(id);
        return timers.has(id);
    } catch (e) {
        log.warn(`No pude revisar el modo caos de ${id}: ${e.message}`);
        return false;
    }
}

async function disparar(guildId, version) {
    const id = String(guildId);
    try {
        if (versiones.get(id) !== version || !debeSonar(id)) return;
        const p = puerto.presencia.actual(id);
        const sonido = elegirSonido(id);
        if (sonido) {
            const r = await puerto.sonidos.reproducir(id, null, sonido, {
                presencia: p,
                soloSiLibre: true,
                sinContar: true,
                sinEfecto: true,
                ahora: ahora(),
            });
            if (!r?.ok) log.debug(`No sonó el modo caos «${sonido.nombre}» en ${id}: ${r?.motivo ?? "sin motivo"}`);
        }
        if (versiones.get(id) !== version) return;
        if (!debeSonar(id)) return;
        programar(id);
    } catch (e) {
        log.warn(`Error en el modo caos de ${guildId}: ${e.message}`);
        if (versiones.get(id) === version && debeSonar(id)) programar(id);
    }
}

/**
 * Al cambiar el estado de voz de alguien: si entra o sale de la misma gente en el canal del bot, se arma o se para el
 * temporizador. Silenciarse o ensordecerse no cambia de canal y no toca nada.
 */
function alCambiarVoz(antes, despues) {
    try {
        if (!puerto) return false;
        const id = String(despues?.guild?.id || antes?.guild?.id || "");
        if (!id) return false;
        const canalAntes = antes?.channelId ?? null;
        const canalDespues = despues?.channelId ?? null;
        if (canalAntes === canalDespues) return false;
        const p = puerto.presencia.actual(id);
        if (!p) {
            parar(id);
            return false;
        }
        if (canalAntes !== p.canalId && canalDespues !== p.canalId) return false;
        revisar(id);
        return true;
    } catch (e) {
        log.warn(`Error mirando el modo caos en un cambio de voz: ${e.message}`);
        return false;
    }
}

/**
 * Conecta el reproductor y la presencia: { sonidos, presencia } y, para los tests, `ahora`, `azar`, `setTimeout` y
 * `clearTimeout`. Registra el oyente de presencia: conectado (también al mover de canal) rearma; renovado conserva el
 * temporizador si ya había uno; desconectado lo cancela.
 */
function conectar(deps = {}) {
    detenerTodo();
    try {
        dejarEscuchar?.();
    } catch {
        /* ya estaba quitado */
    }
    dejarEscuchar = null;
    puerto = deps;
    opciones = {
        ahora: deps.ahora || (() => Date.now()),
        azar: deps.azar || (() => Math.random()),
        programar: deps.setTimeout || ((fn, ms) => setTimeout(fn, ms)),
        cancelar: deps.clearTimeout || ((t) => clearTimeout(t)),
    };
    if (typeof deps.presencia?.alCambiar === "function") {
        dejarEscuchar = deps.presencia.alCambiar((guildId, cambio) => {
            if (cambio === "desconectado") parar(guildId);
            else if (cambio === "conectado") {
                parar(guildId);
                revisar(guildId);
            } else if (cambio === "renovado") revisar(guildId);
        });
    }
}

function detenerTodo() {
    for (const id of [...timers.keys()]) parar(id);
}

/** Solo para tests: cancela temporizadores y olvida el puerto. */
function _reiniciar() {
    detenerTodo();
    try {
        dejarEscuchar?.();
    } catch {
        /* ya estaba quitado */
    }
    dejarEscuchar = null;
    puerto = null;
    opciones = {};
    timers.clear();
    versiones.clear();
}

module.exports = {
    MIN_MS,
    MAX_MS,
    conectar,
    activado,
    revisar,
    alCambiarVoz,
    parar,
    intervalo,
    _reiniciar,
};
