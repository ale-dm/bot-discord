// ⌨️ Uso de comandos: cada slash command que se ejecuta suma uno a su servidor, día (hora de Madrid) y comando en
// `comandos_uso` (y a `fallos` si lanzó un error; los denegados por ACL no cuentan). Lo usa 📊 Estadísticas. La primera vez
// que arranca se importa lo que aún queda en los logs (líneas "[Comando] /x … @ Servidor · N ms" anteriores a este arranque),
// traduciendo el nombre del servidor a su ID; lo de servidores que ya no están se descarta. Sin Discord salvo el cliente.
const db = require("../core/db");
const { momentoMadrid } = require("../core/zonaMadrid");
const { createLogger } = require("../core/logger");
const { lineasDesde } = require("../core/lineasLog");

const log = createLogger("Comandos");
const CLAVE_IMPORTADO = "comandos_uso_importado";

const sumar = (guildId, dia, comando, veces, fallos) =>
    db
        .prepare(
            `INSERT INTO comandos_uso (guildId, dia, comando, veces, fallos) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(guildId, dia, comando) DO UPDATE SET veces = veces + excluded.veces, fallos = fallos + excluded.fallos`,
        )
        .run(String(guildId || ""), dia, comando, veces, fallos);

/** Apunta un uso de `/comando` (falla en silencio: contar no debe romper un comando). */
function registrar(guildId, comando, ok = true, ahora = Date.now()) {
    if (!comando) return;
    try {
        sumar(guildId, momentoMadrid(ahora).dia, String(comando), 1, ok ? 0 : 1);
    } catch (e) {
        log.warn(`No se pudo apuntar el uso de /${comando}:`, e);
    }
}

/** Uso por día del servidor: Map «AAAA-MM-DD» → veces, entre los dos días (incluidos). */
function porDia(guildId, primero, ultimo) {
    return new Map(
        db
            .prepare("SELECT dia, SUM(veces) AS v FROM comandos_uso WHERE guildId = ? AND dia BETWEEN ? AND ? GROUP BY dia")
            .all(String(guildId), primero, ultimo)
            .map((r) => [r.dia, r.v]),
    );
}

/** Los comandos usados entre los dos días, de más a menos: [{ comando, veces, fallos }]. */
function ranking(guildId, primero, ultimo) {
    return db
        .prepare(
            `SELECT comando, SUM(veces) AS veces, SUM(fallos) AS fallos FROM comandos_uso
             WHERE guildId = ? AND dia BETWEEN ? AND ? GROUP BY comando ORDER BY veces DESC, comando`,
        )
        .all(String(guildId), primero, ultimo);
}

const LINEA = /^(\S+) INFO {2}\[Comando\] \/(\S+) .* · \d+ ms$/;
const SERVIDOR = / @ (.+) · \d+ ms$/;

/**
 * Cuenta las líneas de comandos de los logs anteriores a `hasta` (ms): Map «guildId|dia|comando» → veces. `ids`: nombre
 * del servidor → ID. Devuelve también cuántas se descartaron por no conocer el servidor.
 */
function contarLineas(lineas, ids, hasta) {
    const cuenta = new Map();
    let descartadas = 0;
    for (const linea of lineas) {
        const m = LINEA.exec(linea);
        if (!m || linea.includes("denegado por ACL")) continue;
        const ts = Date.parse(m[1]);
        if (!(ts < hasta)) continue;
        const s = SERVIDOR.exec(linea);
        const guildId = s ? ids.get(s[1]) : linea.includes(" (DM) · ") ? "" : undefined;
        if (guildId === undefined) {
            descartadas++;
            continue;
        }
        const clave = `${guildId}|${momentoMadrid(ts).dia}|${m[2]}`;
        cuenta.set(clave, (cuenta.get(clave) || 0) + 1);
    }
    return { cuenta, descartadas };
}

/** Importa los logs una sola vez (se apunta en `config`). Devuelve cuántos usos importó, o null si ya estaba hecho. */
function importarDeLogs(client, { dir, arranque = Date.now() - process.uptime() * 1000 } = {}) {
    if (db.prepare("SELECT 1 FROM config WHERE clave = ?").get(CLAVE_IMPORTADO)) return null;
    const ids = new Map([...client.guilds.cache.values()].map((g) => [g.name, g.id]));
    const { cuenta, descartadas } = contarLineas(lineasDesde("app", 0, dir).lineas, ids, arranque);
    let total = 0;
    db.transaction(() => {
        for (const [clave, veces] of cuenta) {
            const [guildId, dia, comando] = clave.split("|");
            sumar(guildId, dia, comando, veces, 0);
            total += veces;
        }
        db.prepare("INSERT OR REPLACE INTO config (clave, valor) VALUES (?, ?)").run(CLAVE_IMPORTADO, new Date().toISOString());
    })();
    log.info(
        `Uso de comandos: ${total} importados de los logs${descartadas ? ` (${descartadas} de servidores desconocidos, descartados)` : ""}.`,
    );
    return total;
}

module.exports = { registrar, porDia, ranking, contarLineas, importarDeLogs };
