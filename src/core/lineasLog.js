// Leer los logs ya escritos (logs/<tipo>-log.txt y sus rotados) por fecha: lo usan el 📊 resumen semanal para admins
// (systems/resumenAdmin) y la importación del uso de comandos (systems/usoComandos).
const fs = require("fs");
const path = require("path");
const { getLogStats } = require("./logger");

// Los mismos que usa el logger para rotar (core/logger): más allá del último, lo antiguo se borra.
const LOG_MAX_FILES = Math.max(1, Number(process.env.LOG_MAX_FILES || 5));

/**
 * Las líneas de un log (app o error, con sus rotados) escritas desde `desde` (ms). `principioPerdido`: ya se han borrado
 * rotados (existe el último) y ninguna línea es anterior a `desde`, así que parte de la semana puede faltar.
 */
function lineasDesde(tipo, desde, dir = getLogStats().dir) {
    const lineas = [];
    let hayAnteriores = false;
    let ultimoRotado = false;
    // Del más antiguo al actual, para que salgan en orden.
    for (let n = LOG_MAX_FILES; n >= 0; n--) {
        let texto;
        try {
            texto = fs.readFileSync(path.join(dir, n ? `${tipo}-log.${n}.txt` : `${tipo}-log.txt`), "utf8");
        } catch {
            continue;
        }
        if (n === LOG_MAX_FILES) ultimoRotado = true;
        for (const linea of texto.split("\n")) {
            const ts = Date.parse(linea.slice(0, 24));
            if (!Number.isFinite(ts)) continue; // continuaciones de una traza
            if (ts < desde) hayAnteriores = true;
            else lineas.push(linea);
        }
    }
    return { lineas, principioPerdido: ultimoRotado && !hayAnteriores };
}

module.exports = { lineasDesde };
