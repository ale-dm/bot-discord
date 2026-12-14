// 💾 Los audios de /sonidos en la copia diaria (#642): data/backups/sonidos-AAAA-MM-DD/, con la misma retención que la BD.
const fs = require("fs");
const path = require("path");
const { createLogger } = require("../core/logger");
const { carpetaRaiz } = require("./sonidos/carpeta");

const log = createLogger("Backups");
const PATRON = /^sonidos-\d{4}-\d{2}-\d{2}$/;

/**
 * Copia la carpeta de sonidos a `dirCopias` (sustituye la de esa fecha) y borra las que sobran. Si falla, no tumba la
 * copia de la BD: queda como error (que avisa a los admins).
 * @returns {boolean} si quedó la copia
 */
function copiarAudios(dirCopias, fecha, conservar) {
    const origen = carpetaRaiz();
    if (!fs.existsSync(origen)) return false;
    const destino = path.join(dirCopias, `sonidos-${fecha}`);
    const tmp = `${destino}.tmp`;
    try {
        fs.rmSync(tmp, { recursive: true, force: true });
        fs.cpSync(origen, tmp, { recursive: true });
        fs.rmSync(destino, { recursive: true, force: true });
        fs.renameSync(tmp, destino);
        const copias = fs
            .readdirSync(dirCopias)
            .filter((f) => PATRON.test(f))
            .sort();
        for (const vieja of copias.slice(0, Math.max(0, copias.length - conservar))) {
            fs.rmSync(path.join(dirCopias, vieja), { recursive: true, force: true });
        }
        return true;
    } catch (e) {
        log.error(`La copia de los sonidos (${path.basename(destino)}) falló:`, e);
        return false;
    }
}

module.exports = { copiarAudios };
