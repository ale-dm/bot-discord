// 💰 Simulacro de los premios de logros, encargos semanales y pase de batalla que quedaron sin cobrar (#961).
// ABRE LA BD EN SOLO LECTURA y no paga ni marca nada: solo calcula lo mismo que pagará el bot al arrancar.
// Uso: DB_PATH=/ruta/banco.db node scripts/premios-pendientes.js   (o --bd /ruta/banco.db)
//      [--json] [--ahora <ms>]
const fs = require("fs");
const os = require("os");
const path = require("path");
const Database = require("better-sqlite3");

const args = process.argv.slice(2);
const opcion = (nombre) => (args.includes(nombre) ? args[args.indexOf(nombre) + 1] : null);
const ruta =
    opcion("--bd") ||
    (process.env.DB_PATH && process.env.DB_PATH !== ":memory:" ? process.env.DB_PATH : path.join(__dirname, "..", "data", "banco.db"));
const rutaAbs = path.resolve(ruta);
if (!fs.existsSync(rutaAbs)) {
    console.error(`✗ No existe la BD: ${rutaAbs}`);
    process.exit(1);
}

let bd;
try {
    bd = new Database(rutaAbs, { readonly: true, fileMustExist: true });
} catch (e) {
    console.error(`✗ No se pudo abrir la BD en solo lectura (${rutaAbs}): ${e.message}`);
    process.exit(1);
}

// El catálogo de logros se carga con el código normal, que abre su propia BD: la de memoria no toca la real.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "duende-premios-"));
process.env.DB_PATH = ":memory:";
process.env.DATA_DIR = tmp;
process.env.LOG_DIR = tmp;
process.env.LOG_LEVEL = "error";
process.env.LOG_CONSOLE_LEVEL = "off";

const { CATALOG } = require("../src/systems/logros/catalogo");
const { planificar, resumenPlan } = require("../src/systems/premios/calculo");

const porId = new Map(CATALOG.map((a) => [a.id, a]));
const trofeos = new Map();
/** El logro del catálogo fijo o, si es un trofeo de Plex, el de la tabla plex_trofeos de la BD leída. */
function logroDe(guildId, id) {
    if (porId.has(id)) return porId.get(id);
    if (!id.startsWith("plext:")) return null;
    const clave = `${guildId}|${id}`;
    if (trofeos.has(clave)) return trofeos.get(clave);
    let fila = null;
    try {
        fila = bd.prepare("SELECT nombre, recompensa FROM plex_trofeos WHERE guildId = ? AND id = ?").get(String(guildId), id.slice(6));
    } catch {
        fila = null;
    }
    const logro = fila ? { id, name: fila.nombre, category: "plex", rewardCoins: Number(fila.recompensa) || 0 } : null;
    trofeos.set(clave, logro);
    return logro;
}

const ahora = opcion("--ahora") ? Number(opcion("--ahora")) : Date.now();
const plan = planificar(bd, { ahora, logroDe });
const r = resumenPlan(plan);
bd.close();

if (args.includes("--json")) {
    console.log(JSON.stringify(r, null, 2));
    process.exit(0);
}

const n = (v) => Number(v || 0).toLocaleString("es-ES");
const linea = (nombre, g) =>
    `${nombre}: ${n(g.pagos)} pagos · ${n(g.personas)} personas${g.niveles !== undefined ? ` · ${n(g.niveles)} niveles` : ""} · ` +
    `${n(g.bruto)} 🪙 brutos · ${n(g.impuestos)} 🪙 de impuestos · ${n(g.neto)} 🪙 netos`;
console.log(`💰 Simulacro de premios pendientes (solo lectura, no se paga ni se escribe nada)`);
console.log(`BD: ${rutaAbs}`);
console.log(
    `Total: ${n(r.bruto)} 🪙 brutos · ${n(r.impuestos)} 🪙 de impuestos · ${n(r.neto)} 🪙 netos · ${n(r.personas)} personas · ${n(r.pagos)} pagos\n`,
);
console.log(linea("Logros", r.desglose.logros));
console.log(linea("Encargos", r.desglose.encargos));
console.log(linea("Pase", r.desglose.pase));
console.log("\n👑 Los que más reciben:");
if (!r.top.length) console.log("  (nadie tiene premios pendientes)");
for (const [i, p] of r.top.entries()) {
    console.log(`  ${i + 1}. ${p.userId}: ${n(p.neto)} 🪙 netos (${n(p.bruto)} brutos, ${n(p.impuestos)} de impuestos, ${p.pagos} pagos)`);
}
console.log("\n🎒 Objetos que se entregarían:");
if (!r.objetos.length) console.log("  (ninguno)");
for (const o of r.objetos) console.log(`  ${o.cantidad} × ${o.nombre} (#${o.id})`);
