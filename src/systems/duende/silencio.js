// 🔇 Silencio temporal del Duende en un canal (#668): en memoria, por canal y con plazo.
// Cualquiera que escriba en el canal puede callarlo o despertarlo; un reinicio del bot lo levanta.
const { createLogger } = require("../../core/logger");

const log = createLogger("Duende").child("Silencio");

const DURACION_DEFECTO_MIN = 10;
const DURACION_MIN = 1;
const DURACION_MAX = 60;
const MAX_ENTRADAS = 5000; // tope duro para que la memoria no crezca sin límite

const silenciados = new Map(); // channelId -> hasta (ms)

/** Borra los silencios caducados y, si hiciera falta, los más viejos hasta el tope. */
function limpiar(ahora = Date.now()) {
    for (const [canalId, hasta] of silenciados) {
        if (hasta <= ahora) silenciados.delete(canalId);
    }
    while (silenciados.size > MAX_ENTRADAS) {
        silenciados.delete(silenciados.keys().next().value);
    }
}

// Que los caducados no se queden para siempre si el canal no vuelve a tener actividad.
const temporizador = setInterval(() => limpiar(), 60 * 1000);
temporizador.unref?.();

function normalizarMinutos(valor) {
    if (valor === null || valor === undefined || valor === "") return DURACION_DEFECTO_MIN;
    const n = Number(valor);
    if (!Number.isFinite(n)) return DURACION_DEFECTO_MIN;
    return Math.min(DURACION_MAX, Math.max(DURACION_MIN, Math.round(n)));
}

/** Calla al Duende en un canal durante `minutos` (1-60; por defecto 10). Volver a llamarlo sustituye el plazo. */
function silenciar(canalId, minutos = null, ahora = Date.now()) {
    limpiar(ahora);
    const duracion = normalizarMinutos(minutos);
    const hasta = ahora + duracion * 60 * 1000;
    const clave = String(canalId);
    silenciados.delete(clave);
    silenciados.set(clave, hasta);
    while (silenciados.size > MAX_ENTRADAS) silenciados.delete(silenciados.keys().next().value);
    log.info(`Duende callado en ${clave} ${duracion} min (hasta ${new Date(hasta).toISOString()})`);
    return { hasta, minutos: duracion };
}

/** ¿Está callado el Duende en este canal ahora? Los silencios caducados se limpian solos. */
function estaSilenciado(canalId, ahora = Date.now()) {
    limpiar(ahora);
    return silenciados.has(String(canalId));
}

/** Levanta el silencio del canal antes de tiempo. @returns {boolean} si estaba callado */
function levantar(canalId, ahora = Date.now()) {
    limpiar(ahora);
    return silenciados.delete(String(canalId));
}

/** Texto corto de confirmación al callarlo, con la hora hasta la que dura (formato relativo de Discord). */
function textoCallado(hasta) {
    return `🔇 Vale, me callo en este canal hasta <t:${Math.floor(hasta / 1000)}:R>.`;
}

const TEXTO_HABLAR = "🔊 Vale, vuelvo a hablar.";

function normalizarTexto(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

const RE_ORDEN_CALLAR =
    /^(?:(?:por favor|please)[\s,]+)?(?:callate(?:\s+la\s+boca)?|calla|callaos|callad|callese|callense|silenciate|haz\s+silencio|(?:puedes|podrias)\s+callar(?:te)?)\b/;
const RE_ORDEN_HABLAR =
    /^(?:(?:por favor|please)[\s,]+)?(?:ya\s+puedes\s+hablar|puedes\s+hablar(?:\s+ya)?|vuelve\s+a\s+hablar|habla\s+(?:ya|otra\s+vez)|ponte\s+a\s+hablar|levanta(?:r)?\s+el\s+silencio|termina\s+el\s+silencio)\b/;

const PALABRAS_RELLENO = new Set([
    "ya",
    "un",
    "una",
    "poco",
    "rato",
    "momento",
    "por",
    "favor",
    "porfa",
    "please",
    "hombre",
    "tio",
    "pesado",
    "de",
    "vez",
    "durante",
    "unos",
    "unas",
    "ahora",
    "mismo",
    "venga",
    "va",
    "minuto",
    "minutos",
    "min",
    "mins",
    "m",
]);

function restoEsRelleno(texto) {
    return texto
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
        .every((t) => /^\d{1,3}$/.test(t) || PALABRAS_RELLENO.has(t));
}

function minutosDelTexto(norm) {
    const m = norm.match(/\b(\d{1,3})\s*(?:minutos?|mins?|m)\b/);
    return m ? Number(m[1]) : null;
}

function quitarVocativo(norm) {
    return norm
        .replace(/<@[!&]?\d+>/g, " ")
        .replace(/\bduende\b/g, " ")
        .replace(/^[\s,.;:!¡?¿"'`*_~-]+/, "")
        .replace(/[\s,.:;!¡?¿"'`*_~-]+$/, "");
}

/**
 * Detecta una orden de silencio en el texto sin IA. Solo cuenta si va dirigida al Duende (mención o «duende») y empieza
 * por el imperativo, para no confundir preguntas ni frases que solo mencionan la palabra.
 * @returns {{accion: "callar", minutos: number|null} | {accion: "hablar"} | null}
 */
function interpretarOrden(texto, { mencionado = false } = {}) {
    const norm = normalizarTexto(texto).trim();
    if (!norm) return null;
    if (!mencionado && !/\bduende\b/.test(norm)) return null;
    const resto = quitarVocativo(norm);
    if (!resto) return null;

    const callar = resto.match(RE_ORDEN_CALLAR);
    if (callar && restoEsRelleno(resto.slice(callar[0].length))) {
        return { accion: "callar", minutos: minutosDelTexto(norm) };
    }
    const hablar = resto.match(RE_ORDEN_HABLAR);
    if (hablar && restoEsRelleno(resto.slice(hablar[0].length))) {
        return { accion: "hablar" };
    }
    return null;
}

/** Cuántos canales callados hay en memoria ahora (los caducados se limpian al consultar). */
const tamanoSilenciados = () => silenciados.size;

module.exports = {
    DURACION_DEFECTO_MIN,
    DURACION_MIN,
    DURACION_MAX,
    MAX_ENTRADAS,
    silenciar,
    estaSilenciado,
    levantar,
    limpiar,
    interpretarOrden,
    textoCallado,
    TEXTO_HABLAR,
    tamanoSilenciados,
};
