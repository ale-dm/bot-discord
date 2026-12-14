// ⭐ Los favoritos de una persona (#641): los sonidos de este servidor que ha elegido, y los de MyInstants, que la siguen a
// cualquier servidor. `valor` identifica cada uno: «s:<id>» o «m:<archivo>».
const db = require("../../core/db");
const directo = require("./directo");
const ventajas = require("../ventajas");

const MAX_DEL_SERVIDOR = 40;

const delServidor = (guildId, userId) =>
    db
        .prepare(
            "SELECT s.id, s.nombre FROM sonido_favoritos f JOIN sonidos s ON s.id = f.sonidoId WHERE s.guildId = ? AND f.userId = ? ORDER BY s.nombre COLLATE NOCASE",
        )
        .all(String(guildId), String(userId));

/** Todos, primero los del servidor: [{ tipo: "s"|"m", id?, archivo?, nombre, valor }]. */
function listar(guildId, userId) {
    return [
        ...delServidor(guildId, userId).map((s) => ({ tipo: "s", id: s.id, nombre: s.nombre, valor: `s:${s.id}` })),
        ...directo.favoritos(userId).map((f) => ({ tipo: "m", archivo: f.archivo, nombre: f.nombre, valor: `m:${f.archivo}` })),
    ];
}

/** Añade sonidos del servidor. @returns {number} cuántos han entrado (hasta MAX_DEL_SERVIDOR en total) */
function anadir(guildId, userId, ids) {
    const poner = db.prepare(
        "INSERT OR IGNORE INTO sonido_favoritos (userId, sonidoId) SELECT ?, id FROM sonidos WHERE guildId = ? AND id = ?",
    );
    let quedan = ventajas.valor(guildId, userId, "favoritos", MAX_DEL_SERVIDOR) - delServidor(guildId, userId).length;
    let puestos = 0;
    for (const id of ids) {
        if (quedan <= 0) break;
        const { changes } = poner.run(String(userId), String(guildId), Number(id));
        puestos += changes;
        quedan -= changes;
    }
    return puestos;
}

function quitar(userId, valor) {
    const [tipo, ...resto] = String(valor).split(":");
    const clave = resto.join(":");
    if (tipo === "m") return directo.quitarFavorito(userId, clave);
    return db.prepare("DELETE FROM sonido_favoritos WHERE userId = ? AND sonidoId = ?").run(String(userId), Number(clave)).changes > 0;
}

module.exports = { MAX_DEL_SERVIDOR, listar, anadir, quitar };
