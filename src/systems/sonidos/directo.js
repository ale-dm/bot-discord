// ⚡ Sonidos de fuera que se sueltan sin guardarlos en el panel: MyInstants y las vistas previas de YouTube. Con su interruptor
// de servidor, el audio nivelado y cacheado, y los favoritos personales.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../../core/db");
const { createLogger } = require("../../core/logger");
const { DATA_DIR } = require("../../core/paths");
const guildSettings = require("../guildSettings");
const sonidos = require("../sonidos");
const myinstants = require("../../services/myinstants");
const audio = require("../../services/audioNivelado");

const log = createLogger("Sonidos");
const MAX_FAVORITOS = 20;
const MAX_EN_CACHE = 100;
const TEMPORAL_VIEJO_MS = 10 * 60 * 1000; // un .tmp con más de esto es de una escritura cortada, no de una en curso
const ultimos = new Map(); // userId -> { archivo, nombre } del último de MyInstants que soltó
let carpeta = null;
let carpetaDeCache = null; // solo los tests la cambian (_usarCache)
let contador = 0;

/** Los roles que pueden soltar sonidos de fuera ([] = cualquiera). */
const rolesPermitidos = (guildId) =>
    String(guildSettings.getSettings(guildId).sonidos.directo_roles || "")
        .split(",")
        .filter(Boolean);

/** El motivo por el que esta persona no puede soltar sonidos de fuera, o null. Los admins siempre pueden. */
function motivoNoPuede(guildId, miembro, { admin = false } = {}) {
    if (admin) return null;
    if (guildSettings.getSettings(guildId).sonidos.directo_apagado) return "Un admin ha desactivado los sonidos de fuera del panel.";
    const roles = rolesPermitidos(guildId);
    if (!roles.length || roles.some((r) => miembro?.roles?.cache?.has?.(r))) return null;
    return `Los sonidos de fuera son solo para ${roles.map((r) => `<@&${r}>`).join(", ")}.`;
}

/** Carpeta temporal de los audios sueltos que no se guardan (la vista previa de YouTube). */
function carpetaTemporal() {
    carpeta ||= fs.mkdtempSync(path.join(os.tmpdir(), "duende-fuera-"));
    return carpeta;
}

/** La caché de MyInstants, en la carpeta de datos (un volumen): sobrevive a los reinicios y a los despliegues (#864). */
function carpetaCache() {
    const dir = carpetaDeCache || path.join(DATA_DIR, "cache", "myinstants");
    fs.mkdirSync(dir, { recursive: true });
    return dir;
}

/** ¿Ya está descargado y nivelado en la caché? Un fichero vacío no cuenta. */
function enCache(archivo) {
    if (!myinstants.urlDe(archivo)) return false;
    try {
        return fs.statSync(path.join(carpetaCache(), `${archivo}.mp3`)).size > 0;
    } catch {
        return false;
    }
}

/** Borra los `*.mp3.tmp` que quedaron de una escritura cortada. Los recientes se respetan: son de una descarga en curso. */
function borrarTemporalesViejos(dir) {
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".mp3.tmp"))) {
        const ruta = path.join(dir, f);
        try {
            if (Date.now() - fs.statSync(ruta).mtimeMs > TEMPORAL_VIEJO_MS) fs.rmSync(ruta, { force: true });
        } catch {
            // otra descarga lo acaba de renombrar o borrar
        }
    }
}

/** Deja en la caché solo los últimos MAX_EN_CACHE audios. */
function recortarCache() {
    const dir = carpetaCache();
    borrarTemporalesViejos(dir);
    const guardados = fs.readdirSync(dir).filter((f) => f.endsWith(".mp3"));
    if (guardados.length <= MAX_EN_CACHE) return;
    const porFecha = guardados.map((f) => path.join(dir, f)).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
    for (const vieja of porFecha.slice(0, guardados.length - MAX_EN_CACHE)) fs.rmSync(vieja, { force: true });
}

/** El archivo de MyInstants descargado y nivelado, en disco. Se guardan los últimos MAX_EN_CACHE. */
async function preparar(archivo, deps = {}) {
    const url = myinstants.urlDe(archivo);
    if (!url) return { ok: false, motivo: "Ese sonido no vale." };
    const ruta = path.join(carpetaCache(), `${archivo}.mp3`);
    if (enCache(archivo)) return { ok: true, ruta };
    const bajado = await (deps.descargar || sonidos.descargar)({ url });
    if (!bajado.ok) return bajado;
    try {
        // Se escribe aparte y se renombra: un corte a mitad no deja un audio a medias que luego se serviría.
        const parcial = `${ruta}.tmp`;
        fs.writeFileSync(parcial, await (deps.nivelar || audio.nivelar)(bajado.datos));
        fs.renameSync(parcial, ruta);
    } catch (e) {
        log.warn(`No se pudo preparar ${archivo}: ${e.message}`);
        return { ok: false, motivo: "No pude preparar ese sonido." };
    }
    recortarCache();
    return { ok: true, ruta };
}

/** Solo para tests: usa otra carpeta de caché (cada fichero de test la suya, porque Jest comparte DATA_DIR) o vuelve a la normal. */
function _usarCache(dir = null) {
    carpetaDeCache = dir;
}

/** Solo para tests: vacía la caché de MyInstants. */
function _limpiarCache() {
    fs.rmSync(carpetaDeCache || path.join(DATA_DIR, "cache", "myinstants"), { recursive: true, force: true });
}

/** Suena en el canal un sonido de MyInstants y queda como el último de esa persona. */
async function soltar(guildId, canal, { archivo, nombre, userId }, deps = {}) {
    const listo = await preparar(archivo, deps);
    if (!listo.ok) return listo;
    ultimos.set(String(userId), { archivo, nombre });
    const voz = { sonidoId: `mi:${archivo}`, ruta: listo.ruta };
    return (deps.reproducirArchivo || sonidos.reproducirArchivo)(guildId, canal, voz, { ...deps, userId });
}

/** Suena un audio que se tiene en memoria (la vista previa de YouTube), sin guardarlo. */
async function soltarDatos(guildId, canal, { clave, datos }, deps = {}) {
    const ruta = path.join(carpetaTemporal(), `suelto-${++contador}.mp3`);
    fs.writeFileSync(ruta, datos);
    try {
        return await (deps.reproducirArchivo || sonidos.reproducirArchivo)(guildId, canal, { sonidoId: clave, ruta }, deps);
    } finally {
        fs.rmSync(ruta, { force: true });
    }
}

const favoritos = (userId) =>
    db.prepare("SELECT archivo, nombre FROM sonido_favoritos_fuera WHERE userId = ? ORDER BY creado_en, nombre").all(String(userId));

/** Apunta en favoritos el último de MyInstants que soltó esa persona. */
function guardarUltimo(userId) {
    const ultimo = ultimos.get(String(userId));
    if (!ultimo) return { ok: false, motivo: "Primero pulsa un sonido de MyInstants." };
    const lista = favoritos(userId);
    if (lista.some((f) => f.archivo === ultimo.archivo)) return { ok: false, motivo: `**${ultimo.nombre}** ya está en tus favoritos.` };
    if (lista.length >= MAX_FAVORITOS) return { ok: false, motivo: `Ya tienes ${MAX_FAVORITOS} favoritos: quita alguno.` };
    db.prepare("INSERT INTO sonido_favoritos_fuera (userId, archivo, nombre, creado_en) VALUES (?, ?, ?, ?)").run(
        String(userId),
        ultimo.archivo,
        ultimo.nombre,
        Date.now(),
    );
    return { ok: true, nombre: ultimo.nombre };
}

const quitarFavorito = (userId, archivo) =>
    db.prepare("DELETE FROM sonido_favoritos_fuera WHERE userId = ? AND archivo = ?").run(String(userId), String(archivo)).changes > 0;

module.exports = {
    MAX_FAVORITOS,
    MAX_EN_CACHE,
    motivoNoPuede,
    rolesPermitidos,
    enCache,
    preparar,
    _usarCache,
    _limpiarCache,
    soltar,
    soltarDatos,
    favoritos,
    guardarUltimo,
    quitarFavorito,
};
