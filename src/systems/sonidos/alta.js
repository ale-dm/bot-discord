// 💾 Alta de un sonido o propuesta: fila en la base, fichero en su carpeta y vuelta atrás si falla el disco.
const fs = require("fs");
const path = require("path");

/**
 * Inserta la fila, escribe el fichero con el nombre `${id}${ext}` y actualiza `archivo`. Si el disco falla,
 * borra la fila y devuelve `{ ok: false, motivo }`.
 */
function altaConArchivo({ carpeta, insertar, actualizar, borrar, ext, datos, log, etiqueta }) {
    const id = insertar();
    const fichero = `${id}${ext}`;
    try {
        fs.mkdirSync(carpeta, { recursive: true });
        fs.writeFileSync(path.join(carpeta, fichero), datos);
    } catch (e) {
        borrar(id);
        log.warn(`No se pudo guardar ${etiqueta}: ${e.message}`);
        return { ok: false, motivo: "No pude guardar el archivo." };
    }
    actualizar(id, fichero);
    return { ok: true, id };
}

module.exports = { altaConArchivo };
