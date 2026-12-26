// 🔊 Panel de sonidos (/sonidos): los sonidos del servidor (un admin los sube, cualquiera los reproduce). Pulsar un botón
// hace que el bot entre al canal de voz de quien lo pulsa, toque el sonido y se salga. Varios pueden sonar a la vez (#743), y
// no se toca una conversación de voz que ya esté en marcha.
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const { AudioPlayerStatus, getVoiceConnection } = require("@discordjs/voice");
const db = require("../core/db");
const { createLogger } = require("../core/logger");
const guildSettings = require("./guildSettings");
const ajustes = require("./sonidos/ajustes");
const { MAX_BYTES, descargar } = require("./sonidos/descarga");
const { carpetaRaiz } = require("./sonidos/carpeta");
const { avisar } = require("./sonidos/cambios");
const { silencioAhora, avisoSilencio } = require("./sonidos/silencio");
const reproduccion = require("./sonidos/reproduccion");
const ttsCola = require("./tts");
const efectos = require("./sonidos/efectos");
const usos = require("./sonidos/usos");

const log = createLogger("Sonidos");
const NOMBRE_MAX = 32;
const EXTENSIONES = [".mp3", ".ogg", ".wav"];
const carpetaDe = (guildId) => path.join(carpetaRaiz(), String(guildId));

/** El nombre limpio (sin espacios de más), o un motivo si no sirve. */
function validarNombre(texto) {
    const t = String(texto ?? "")
        .trim()
        .replace(/\s+/g, " ");
    if (!t) return { ok: false, motivo: "El nombre no puede estar vacío." };
    if (t.length > NOMBRE_MAX) return { ok: false, motivo: `El nombre puede tener como mucho ${NOMBRE_MAX} caracteres.` };
    return { ok: true, nombre: t };
}

const COLUMNAS = "id, guildId, nombre, archivo, categoria, volumen, reproducciones, creado_por, creado_en";
const minusculas = (t) => String(t ?? "").toLocaleLowerCase("es");

/**
 * Los sonidos de un servidor, por nombre. `categoria` deja solo los de esa categoría (SIN_CATEGORIA = los que no tienen) y
 * `texto`, los que lo contienen en el nombre (#323, #325), sin distinguir mayúsculas.
 */
function listar(guildId, { categoria = null, texto = "" } = {}) {
    let lista = db.prepare(`SELECT ${COLUMNAS} FROM sonidos WHERE guildId = ? ORDER BY nombre COLLATE NOCASE`).all(String(guildId));
    if (categoria === ajustes.SIN_CATEGORIA) lista = lista.filter((s) => !s.categoria);
    else if (categoria) lista = lista.filter((s) => s.categoria === categoria);
    const buscado = minusculas(texto).trim();
    return buscado ? lista.filter((s) => minusculas(s.nombre).includes(buscado)) : lista;
}

const obtener = (guildId, id) =>
    db.prepare(`SELECT ${COLUMNAS} FROM sonidos WHERE guildId = ? AND id = ?`).get(String(guildId), Number(id)) || null;
const rutaDe = (sonido) => path.join(carpetaDe(sonido.guildId), sonido.archivo);

/** El formato y el tamaño anunciado del archivo subido: la extensión, o un motivo si no sirve. */
function validarArchivo(archivo) {
    const ext = path.extname(archivo.nombreArchivo || "").toLowerCase();
    if (!EXTENSIONES.includes(ext)) return { ok: false, motivo: `Formato no válido. Vale ${EXTENSIONES.join(", ")}.` };
    if (Number(archivo.tamano || 0) > MAX_BYTES) return { ok: false, motivo: "El archivo pasa de 1 MB." };
    return { ok: true, ext };
}

/** Por qué no cabe un sonido nuevo con ese nombre (nombre repetido), o null. */
function motivoNoCabe(guildId, nombre) {
    const repetido = db.prepare("SELECT 1 FROM sonidos WHERE guildId = ? AND nombre = ? COLLATE NOCASE").get(String(guildId), nombre);
    return repetido ? `Ya hay un sonido que se llama «${nombre}».` : null;
}

/** Escribe un sonido ya validado y descargado (la fila y el fichero). */
function insertar(guildId, { nombre, ext, datos, userId }) {
    const motivo = motivoNoCabe(guildId, nombre);
    if (motivo) return { ok: false, motivo };
    const { lastInsertRowid } = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, ?, ?)")
        .run(String(guildId), nombre, "pendiente", String(userId), Date.now());
    const nombreFichero = `${lastInsertRowid}${ext}`;
    try {
        fs.mkdirSync(carpetaDe(guildId), { recursive: true });
        fs.writeFileSync(path.join(carpetaDe(guildId), nombreFichero), datos);
    } catch (e) {
        db.prepare("DELETE FROM sonidos WHERE id = ?").run(lastInsertRowid);
        log.warn(`No se pudo guardar el sonido ${nombre}: ${e.message}`);
        return { ok: false, motivo: "No pude guardar el archivo." };
    }
    db.prepare("UPDATE sonidos SET archivo = ? WHERE id = ?").run(nombreFichero, lastInsertRowid);
    log.info(`Sonido «${nombre}» añadido en ${guildId} por ${userId}`);
    avisar(guildId);
    return { ok: true, sonido: obtener(guildId, lastInsertRowid) };
}

/**
 * Guarda un sonido nuevo: valida el nombre, el formato, el tamaño, y descarga el fichero.
 * @param {{ nombreArchivo: string, url: string, tamano?: number, fetchFn?: Function }} archivo
 * @returns {Promise<{ ok: boolean, motivo?: string, sonido?: object }>}
 */
async function guardar(guildId, { nombre, archivo, userId }) {
    const n = validarNombre(nombre);
    if (!n.ok) return n;
    const formato = validarArchivo(archivo);
    if (!formato.ok) return formato;
    // Antes de descargar, para no bajar un archivo que no va a caber.
    const motivo = motivoNoCabe(guildId, n.nombre);
    if (motivo) return { ok: false, motivo };
    const descargado = await descargar(archivo);
    if (!descargado.ok) return descargado;
    return insertar(guildId, { nombre: n.nombre, ext: formato.ext, datos: descargado.datos, userId });
}

/** Cambia el nombre de un sonido, con las mismas reglas que al subirlo (sin repetir el de otro sonido del servidor). */
function renombrar(guildId, id, nombre) {
    const n = validarNombre(nombre);
    if (!n.ok) return n;
    const sonido = obtener(guildId, id);
    if (!sonido) return { ok: false, motivo: "Ese sonido ya no existe." };
    if (
        db
            .prepare("SELECT 1 FROM sonidos WHERE guildId = ? AND nombre = ? COLLATE NOCASE AND id != ?")
            .get(String(guildId), n.nombre, sonido.id)
    ) {
        return { ok: false, motivo: `Ya hay un sonido que se llama «${n.nombre}».` };
    }
    db.prepare("UPDATE sonidos SET nombre = ? WHERE id = ?").run(n.nombre, sonido.id);
    log.info(`Sonido «${sonido.nombre}» renombrado a «${n.nombre}» en ${guildId}`);
    avisar(guildId);
    return { ok: true, sonido: obtener(guildId, sonido.id) };
}

/**
 * Sustituye el archivo de un sonido, manteniendo su id y su nombre. Si cambia la extensión, borra el fichero anterior.
 * Ese sonido queda reservado desde antes de descargar hasta después de escribir (#468): no puede empezar en medio, y no
 * se cambia un fichero que está sonando.
 */
async function reemplazarArchivo(guildId, id, archivo) {
    const sonido = obtener(guildId, id);
    if (!sonido) return { ok: false, motivo: "Ese sonido ya no existe." };
    const gid = String(guildId);
    if (reproduccion.sonandoEste(gid, sonido.id)) return { ok: false, motivo: "Ese sonido está sonando ahora. Prueba en un momento." };
    const ext = path.extname(archivo.nombreArchivo || "").toLowerCase();
    if (!EXTENSIONES.includes(ext)) return { ok: false, motivo: `Formato no válido. Vale ${EXTENSIONES.join(", ")}.` };
    if (Number(archivo.tamano || 0) > MAX_BYTES) return { ok: false, motivo: "El archivo pasa de 1 MB." };

    // Desde aquí no hay más await hasta reservar: la comprobación de arriba sigue valiendo.
    reservados.add(sonido.id);
    try {
        const descargado = await descargar(archivo);
        if (!descargado.ok) return descargado;

        const nombreFichero = `${sonido.id}${ext}`;
        try {
            fs.mkdirSync(carpetaDe(guildId), { recursive: true });
            fs.writeFileSync(path.join(carpetaDe(guildId), nombreFichero), descargado.datos);
        } catch (e) {
            log.warn(`No se pudo cambiar el archivo de ${sonido.nombre}: ${e.message}`);
            return { ok: false, motivo: "No pude guardar el archivo." };
        }
        db.prepare("UPDATE sonidos SET archivo = ? WHERE id = ?").run(nombreFichero, sonido.id);
        if (sonido.archivo !== nombreFichero) fs.rmSync(rutaDe(sonido), { force: true });
        log.info(`Archivo de «${sonido.nombre}» cambiado en ${guildId}`);
        return { ok: true, sonido: obtener(guildId, sonido.id) };
    } finally {
        reservados.delete(sonido.id);
    }
}

/** Borra un sonido (la fila y el fichero). */
function borrar(guildId, id) {
    const sonido = obtener(guildId, id);
    if (!sonido) return false;
    db.transaction(() => {
        db.prepare("DELETE FROM sonidos WHERE id = ?").run(sonido.id);
        db.prepare("DELETE FROM sonido_roles WHERE sonidoId = ?").run(sonido.id);
        db.prepare("DELETE FROM sonido_usos WHERE sonidoId = ?").run(sonido.id);
        db.prepare("DELETE FROM sonido_favoritos WHERE sonidoId = ?").run(sonido.id);
        db.prepare("DELETE FROM sonidos_eventos WHERE sonidoId = ?").run(sonido.id);
        db.prepare("DELETE FROM sonido_entrada WHERE sonidoId = ?").run(sonido.id);
        db.prepare("DELETE FROM sonido_salida WHERE sonidoId = ?").run(sonido.id);
    })();
    try {
        fs.rmSync(rutaDe(sonido), { force: true });
    } catch (e) {
        log.warn(`No se pudo borrar el fichero de ${sonido.nombre}: ${e.message}`);
    }
    avisar(guildId);
    return true;
}

function borrarPorNombre(guildId, nombre) {
    const fila = db
        .prepare("SELECT id FROM sonidos WHERE guildId = ? AND nombre = ? COLLATE NOCASE")
        .get(String(guildId), String(nombre).trim());
    return fila ? borrar(guildId, fila.id) : false;
}

const reservados = new Set(); // sonidos cuyo archivo se está cambiando
const presencia = require("./presencia");
const ocupacion = require("./ocupacion");

/** ¿Suena ahora mismo algún sonido en el servidor? (lo mira /conectar para no cortarlo). */
const sonando = (guildId) => reproduccion.haySonidos(guildId);
ocupacion.registrar("sonidos", sonando, ocupacion.REINTENTO_CORTO_MS);

/** El motivo por el que no se puede tocar ahora en el canal (o con la presencia), o null si se puede. `presente`: la presencia de /conectar. */
function motivoNoSePuede(id, canal, presente, deps) {
    if (presente) return null;
    if (!canal) return "Entra en un canal de voz, o pide al bot que se quede con /conectar.";
    const sonandoEn = reproduccion.canalTemporal(id);
    if (sonandoEn) return sonandoEn === canal.id ? null : "Estoy tocando sonidos en otro canal de voz.";
    if (deps.getConnection ? deps.getConnection(id) : getVoiceConnection(id)) return "Estoy en otra conversación de voz en este servidor.";
    const permisos = canal.permissionsFor(canal.guild.members.me);
    if (!permisos || !permisos.has("Connect") || !permisos.has("Speak"))
        return "Me faltan permisos para entrar a ese canal o hablar en él.";
    return null;
}

/** Los ajustes de silencio del servidor, como { apagado, desde, hasta } (`deps.silencio` los sustituye en los tests). */
function silencioDe(id, deps) {
    if (deps.silencio) return deps.silencio;
    const { apagado, silencio_desde: desde, silencio_hasta: hasta } = guildSettings.getSettings(id).sonidos;
    return { apagado, desde, hasta };
}

/**
 * Suena un archivo en el canal: horario de silencio (#330), por la presencia de /conectar o entrando al canal de quien lo pide
 * (`canal`), y con lo que ya esté sonando (#743), salvo con `deps.soloSiLibre`. `sonidoId` identifica la voz: otra con el
 * mismo la sustituye.
 * @returns {Promise<{ ok: boolean, motivo?: string, parado?: boolean }>} se resuelve cuando termina
 */
async function reproducirArchivo(guildId, canal, { sonidoId, ruta, volumen = 1 }, deps = {}) {
    const id = String(guildId);
    const silencio = silencioAhora(silencioDe(id, deps), deps.ahora);
    if (silencio.silencio) return { ok: false, motivo: avisoSilencio(silencio) };
    if (deps.soloSiLibre && sonando(id)) return { ok: false, motivo: "Ya está sonando otro sonido en el servidor. Espera a que acabe." };
    const presente = deps.presencia !== undefined ? deps.presencia : presencia.actual(id);
    const motivo = motivoNoSePuede(id, canal, presente, deps);
    if (motivo) return { ok: false, motivo };
    // El efecto es solo para lo que lanza la propia persona; los sonidos automáticos no lo aplican ni lo gastan.
    const efecto = deps.userId && !deps.sinEfecto ? efectos.actual(id, deps.userId, deps.ahora ?? Date.now()) : null;
    const usuarioEfecto = efecto ? { guildId: id, userId: String(deps.userId) } : null;
    return reproduccion.sumar(id, { canal, presente, sonidoId, ruta, volumen, efecto, usuarioEfecto }, deps);
}

/**
 * Reproduce un sonido del servidor (ver reproducirArchivo) y lo cuenta. `deps` es para los tests.
 * @param {string} guildId
 * @param {object|null} canal el canal de voz de quien pide el sonido, o null
 */
async function reproducir(guildId, canal, sonido, deps = {}) {
    if (reservados.has(sonido.id)) return { ok: false, motivo: "Se está cambiando ese sonido: prueba en un momento." };
    const archivo = { sonidoId: sonido.id, ruta: rutaDe(sonido), volumen: (sonido.volumen ?? 100) / 100 };
    const r = await reproducirArchivo(guildId, canal, archivo, deps);
    if (r.ok && !r.parado && !deps.sinContar) {
        ajustes.contar(sonido.id);
        if (deps.userId) usos.apuntar(sonido.id, deps.userId);
    }
    return r;
}

/** ⏹️ Parar de /sonidos: los sonidos y las lecturas de 🗣️ Decir, también las pendientes; nunca las de /tts. */
function parar(guildId, opciones = {}) {
    const sonidosParados = reproduccion.parar(guildId, opciones);
    const soloDecir = (!opciones.tipo || opciones.tipo === "lectura") && (!opciones.origen || opciones.origen === "decir");
    const decirParado = soloDecir && ttsCola.pararOrigen(guildId, "decir");
    return sonidosParados || decirParado;
}

/** Un reproductor de mentira para los tests (emite "idle" cuando se le pide tocar). */
class ReproductorFalso extends EventEmitter {
    play() {
        setImmediate(() => this.emit(AudioPlayerStatus.Idle));
    }
}

module.exports = {
    sonando,

    validarNombre,
    validarArchivo,
    descargar,
    insertar,
    carpetaDe,
    listar,
    obtener,
    rutaDe,
    guardar,
    renombrar,
    reemplazarArchivo,
    borrar,
    borrarPorNombre,
    reproducir,
    reproducirArchivo,
    parar,
    volumenGeneral: reproduccion.volumenGeneral,
    cambiarVolumenGeneral: reproduccion.cambiarVolumenGeneral,
    PASO_VOLUMEN: reproduccion.PASO_VOLUMEN,
    ReproductorFalso,
};
