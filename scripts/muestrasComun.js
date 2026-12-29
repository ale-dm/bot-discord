// Ayudas comunes de los scripts de muestras (manuales): carpeta de salida fuera del repo, escape HTML, JSON y ficheros.
const path = require("path");

/** La carpeta de salida del script, validada fuera del repositorio; si falta o no vale, sale con error. */
function prepararOutDir(arg, script) {
    const outDir = arg && path.resolve(arg);
    if (!outDir) {
        console.error(`Uso: node scripts/${script} <carpeta-temporal-fuera-del-repo>`);
        process.exit(1);
    }
    const root = path.resolve(__dirname, "..");
    if (outDir === root || outDir.startsWith(root + path.sep)) {
        console.error("La salida tiene que quedar fuera del repositorio.");
        process.exit(1);
    }
    return outDir;
}

const esc = (v) =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const dato = (c) => (c && typeof c.toJSON === "function" ? c.toJSON() : c);
const aJson = (x) => JSON.parse(JSON.stringify(x, (k, v) => dato(v)));
const json = (payload) => aJson(payload || {});

/** Los ficheros adjuntos de un payload: nombre → Buffer. `nombreDe` permite otro nombre (ver imagenesDe). */
function archivosDe(payload, nombreDe = (f) => f?.name) {
    const mapa = new Map();
    for (const f of payload?.files || []) {
        const nombre = nombreDe(f);
        if (nombre && Buffer.isBuffer(f.attachment)) mapa.set(nombre, f.attachment);
    }
    return mapa;
}

/** Los ficheros adjuntos como data URL (para incrustarlos en el HTML). */
function imagenesDe(payload) {
    const mapa = new Map();
    for (const [nombre, datos] of archivosDe(payload, (f) => f.name || f.attachment?.name)) {
        const mime = nombre.toLowerCase().endsWith(".gif") ? "image/gif" : "image/png";
        mapa.set(nombre, `data:${mime};base64,${datos.toString("base64")}`);
    }
    return mapa;
}

module.exports = { prepararOutDir, esc, dato, aJson, json, archivosDe, imagenesDe };
