// 🏆 Foto semanal de todos los puestos de los rankings de /perfil (#694): cada semana (lunes, hora de Madrid, como la
// clasificación semanal) se guarda una sola vez el orden de todos los rankings con flechas. La foto se calcula por
// trozos, cediendo el evento, y solo pide la lista de miembros en bloque si hace falta (nunca por persona). Si el bot
// estaba apagado el lunes, la toma al arrancar esa misma semana; si estuvo apagado toda la semana, esa semana queda sin
// foto y a la siguiente no se inventan cambios (no hay foto anterior).
const db = require("../core/db");
const { createLogger } = require("../core/logger");
const { momentoMadrid, lunesDe, sumarDias, fechaMadridAMs } = require("../core/zonaMadrid");
const { asegurar } = require("./miembrosPresentes");
const xp = require("./xpSystem");
const dinero = require("./dinero");
const patrimonioNeto = require("./patrimonioNeto");
const mercado = require("./cripto/mercado");
const achievements = require("./achievementsSystem");
const rankingApuestas = require("./apuestas/ranking");
const casinoRepo = require("../repositorios/casino");

const log = createLogger("RankingFotos");

const HORA = 10;
const TODOS = 1000000000;
const CLAVES = ["nivel", "vozMes", "vozTotal", "riqueza", "casino", "logros", "ttcl", "apuestas", "rachas", "mes", "patrimonio"];
const MENSUALES = new Set(["mes", "vozMes"]);

const ceder = () => new Promise((resolve) => setImmediate(resolve));
const aMs = (ahora) => (ahora instanceof Date ? ahora.getTime() : Number(ahora));

/** El lunes de la semana de `ahora` en hora de Madrid (AAAA-MM-DD). */
const semanaDe = (ahora = Date.now()) => lunesDe(momentoMadrid(ahora).dia);

/** La lista ordenada de ids de un ranking, con las mismas reglas y filtros que la pantalla. */
function listaDe(guildId, clave, ahora, presentes) {
    switch (clave) {
        case "nivel":
            return xp.getTop(guildId, TODOS, 0, presentes).map((r) => String(r.userId));
        case "vozMes":
            return xp.getTopVozMes(guildId, TODOS, ahora, presentes).map((r) => String(r.userId));
        case "vozTotal":
            return xp.getTopVoz(guildId, TODOS, presentes).map((r) => String(r.userId));
        case "riqueza":
            return dinero.masRicos(TODOS, presentes, { incluirOcultos: false }).map((r) => String(r.userId));
        case "patrimonio":
            return patrimonioNeto.ranking(TODOS, presentes).map((r) => String(r.userId));
        case "casino":
            return casinoRepo.ranking(TODOS, presentes).map((r) => String(r.userId));
        case "logros":
            return achievements.getRankingCompleto(guildId, presentes).map((r) => String(r.userId));
        case "ttcl":
            return mercado.topTenedoresTtcl(TODOS, presentes).map((r) => String(r.userId));
        case "apuestas":
            return rankingApuestas.ranking({ limite: TODOS, presentes, soloIds: true }).map((r) => String(r.userId));
        case "rachas":
            return xp.getTopRachas(guildId, TODOS, presentes).map((r) => String(r.userId));
        case "mes":
            return xp.getTopXpMes(guildId, TODOS, ahora, presentes).map((r) => String(r.userId));
        default:
            return [];
    }
}

function yaGuardada(guildId, semana) {
    return Boolean(db.prepare("SELECT 1 FROM ranking_fotos WHERE guildId = ? AND semana = ? LIMIT 1").get(String(guildId), semana));
}

/** Calcula y guarda la foto de todas las claves de un servidor para `semana` si no estaba ya. */
async function guardarFoto(guild, { ahora = Date.now(), semana, presentes } = {}) {
    const instante = aMs(ahora);
    const claveSemana = semana || semanaDe(instante);
    const guildId = String(guild.id);
    if (yaGuardada(guildId, claveSemana)) return false;
    const enLista = presentes === undefined ? await asegurar(guild) : presentes;
    const ordenes = [];
    for (const clave of CLAVES) {
        ordenes.push([clave, listaDe(guildId, clave, instante, enLista)]);
        await ceder();
    }
    if (yaGuardada(guildId, claveSemana)) return false;
    const insertar = db.prepare("INSERT OR IGNORE INTO ranking_fotos (guildId, semana, ranking, orden, creada) VALUES (?, ?, ?, ?, ?)");
    db.transaction(() => {
        for (const [clave, orden] of ordenes) insertar.run(guildId, claveSemana, clave, JSON.stringify(orden), instante);
    })();
    return true;
}

/** ¿Toca ya la foto de esta semana? Desde el lunes a las 10:00 (hora de Madrid), también si es un día posterior. */
function toca(ahora = Date.now()) {
    const instante = aMs(ahora);
    const lunes = semanaDe(instante);
    const [a, m, d] = lunes.split("-");
    const inicio = fechaMadridAMs(`${d}/${m}/${a} ${HORA}:00`);
    return inicio !== null && instante >= inicio;
}

let enCurso = null;

/** Cron (cada hora de los lunes) y arranque: guarda la foto de esta semana si falta y ya ha pasado la hora. */
function guardarSiToca(client, ahora = Date.now()) {
    if (!enCurso) enCurso = guardarTodos(client, ahora).finally(() => (enCurso = null));
    return enCurso;
}

async function guardarTodos(client, ahora) {
    const instante = aMs(ahora);
    if (!toca(instante)) return 0;
    const semana = semanaDe(instante);
    let guardadas = 0;
    for (const guild of client.guilds.cache.values()) {
        try {
            if (await guardarFoto(guild, { ahora: instante, semana })) guardadas++;
        } catch (e) {
            log.warn(`No se pudo guardar la foto semanal de los rankings en ${guild.name || guild.id}: ${e.message}`);
        }
        await ceder();
    }
    if (guardadas) log.info(`Foto semanal de rankings guardada en ${guardadas} servidor${guardadas === 1 ? "" : "es"} (${semana})`);
    return guardadas;
}

/**
 * Contexto para pintar los cambios de una pantalla de rankings: compara con la foto de la semana pasada.
 * `cambio(clave, userId, posicion)` devuelve { tipo: "sube"|"baja"|"igual", n } o { tipo: "nuevo" }, o null si no
 * hay foto anterior (o es un ranking del mes y la foto anterior cae en otro mes).
 */
function contextoCambios(guildId, ahora = Date.now(), presentes = null) {
    const instante = aMs(ahora);
    const gid = String(guildId);
    const hoy = momentoMadrid(instante).dia;
    const semana = sumarDias(lunesDe(hoy), -7);
    let fotos = null;
    const listas = new Map();
    const cargar = () => {
        if (fotos) return fotos;
        fotos = new Map();
        const filas = db.prepare("SELECT ranking, orden FROM ranking_fotos WHERE guildId = ? AND semana = ?").all(gid, semana);
        for (const fila of filas) {
            let orden = [];
            try {
                orden = JSON.parse(fila.orden);
            } catch {
                orden = [];
            }
            fotos.set(fila.ranking, new Map((Array.isArray(orden) ? orden : []).map((id, i) => [String(id), i + 1])));
        }
        return fotos;
    };
    const mapa = (clave) => {
        if (MENSUALES.has(clave) && semana.slice(0, 7) !== hoy.slice(0, 7)) return null;
        return cargar().get(clave) || null;
    };
    function cambio(clave, userId, posicion) {
        const foto = mapa(clave);
        if (!foto || userId === null || userId === undefined || !posicion) return null;
        const anterior = foto.get(String(userId));
        if (anterior === undefined) return { tipo: "nuevo" };
        const diferencia = anterior - posicion;
        if (diferencia > 0) return { tipo: "sube", n: diferencia };
        if (diferencia < 0) return { tipo: "baja", n: -diferencia };
        return { tipo: "igual" };
    }
    /** Posición en la lista completa actual (mismo orden, filtros y desempate que la foto). */
    function posicionActual(clave, userId) {
        if (userId === null || userId === undefined) return null;
        if (!listas.has(clave)) listas.set(clave, listaDe(gid, clave, instante, presentes));
        const i = listas.get(clave).indexOf(String(userId));
        return i >= 0 ? i + 1 : null;
    }
    /** Cambio de «Tu puesto» comparando la posición ordinal actual con la de la foto (no el puesto compartido). */
    function cambioPuesto(clave, userId) {
        if (!mapa(clave)) return null;
        const actual = posicionActual(clave, userId);
        if (!actual) return null;
        return cambio(clave, userId, actual);
    }
    return { semana, cambio, cambioPuesto };
}

module.exports = { HORA, CLAVES, semanaDe, toca, listaDe, guardarFoto, guardarSiToca, contextoCambios };
