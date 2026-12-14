// ⚡ Sonidos de fuera que se sueltan sin guardarlos en el panel: MyInstants y las vistas previas de YouTube. Con su interruptor
// de servidor, el audio nivelado y cacheado, y los favoritos personales.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../../core/db");
const { createLogger } = require("../../core/logger");
const guildSettings = require("../guildSettings");
const sonidos = require("../sonidos");
const myinstants = require("../../services/myinstants");
const audio = require("../../services/audioNivelado");

const log = createLogger("Sonidos");
const MAX_FAVORITOS = 20;
const MAX_EN_CACHE = 100;
const ultimos = new Map(); // userId -> { archivo, nombre } del último de MyInstants que soltó
let carpeta = null;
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

function carpetaTemporal() {
    carpeta ||= fs.mkdtempSync(path.join(os.tmpdir(), "duende-fuera-"));
    return carpeta;
}

/** El archivo de MyInstants descargado y nivelado, en disco. Se guardan los últimos MAX_EN_CACHE. */
async function preparar(archivo, deps = {}) {
    const url = myinstants.urlDe(archivo);
    if (!url) return { ok: false, motivo: "Ese sonido no vale." };
    const ruta = path.join(carpetaTemporal(), `${archivo}.mp3`);
    if (fs.existsSync(ruta)) return { ok: true, ruta };
    const bajado = await (deps.descargar || sonidos.descargar)({ url });
    if (!bajado.ok) return bajado;
    try {
        fs.writeFileSync(ruta, await (deps.nivelar || audio.nivelar)(bajado.datos));
    } catch (e) {
        log.warn(`No se pudo preparar ${archivo}: ${e.message}`);
        return { ok: false, motivo: "No pude preparar ese sonido." };
    }
    const guardados = fs.readdirSync(carpetaTemporal());
    if (guardados.length > MAX_EN_CACHE) {
        const porFecha = guardados.map((f) => path.join(carpeta, f)).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
        for (const vieja of porFecha.slice(0, guardados.length - MAX_EN_CACHE)) fs.rmSync(vieja, { force: true });
    }
    return { ok: true, ruta };
}

/** Suena en el canal un sonido de MyInstants y queda como el último de esa persona. */
async function soltar(guildId, canal, { archivo, nombre, userId }, deps = {}) {
    const listo = await preparar(archivo, deps);
    if (!listo.ok) return listo;
    ultimos.set(String(userId), { archivo, nombre });
    const voz = { sonidoId: `mi:${archivo}`, ruta: listo.ruta };
    return (deps.reproducirArchivo || sonidos.reproducirArchivo)(guildId, canal, voz, deps);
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

module.exports = { MAX_FAVORITOS, motivoNoPuede, rolesPermitidos, preparar, soltar, soltarDatos, favoritos, guardarUltimo, quitarFavorito };
