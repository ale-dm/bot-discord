// Consultas de TTCL de una persona (historial, coste medio) y de la cartera de todos (quién tiene más). Solo leen: se re-exportan desde mercado.
const db = require("../../core/db");
const privacidad = require("../privacidadEconomia");
const { filtrar, dentro, contarMayores } = require("../miembrosPresentes");

/** Movimientos de TTCL de alguien, más recientes primero, paginados. */
function historialTtcl(userId, limite, offset) {
    return db
        .prepare(
            "SELECT tipo, cantidad, precio, monedas, comision, timestamp FROM cripto_historial WHERE userId = ? AND cripto = 'TTCL' ORDER BY timestamp DESC, id DESC LIMIT ? OFFSET ?",
        )
        .all(String(userId), limite, offset);
}

function totalHistorialTtcl(userId) {
    return db.prepare("SELECT COUNT(*) AS n FROM cripto_historial WHERE userId = ? AND cripto = 'TTCL'").get(String(userId)).n;
}

/** Coste medio por TTCL de las compras de alguien (lo pagado entre lo comprado). 0 si nunca ha comprado. */
function costeMedioTtcl(userId) {
    const r = db
        .prepare(
            "SELECT COALESCE(SUM(cantidad), 0) AS unidades, COALESCE(SUM(monedas), 0) AS pagado FROM cripto_historial WHERE userId = ? AND cripto = 'TTCL' AND tipo = 'compra'",
        )
        .get(String(userId));
    return r.unidades > 0 ? r.pagado / r.unidades : 0;
}

/** Quien más TTCL tiene en cartera (de entre la gente presente si se dice quiénes están), sin quien oculta su economía. */
function topTenedoresTtcl(limite = 5, presentes = null) {
    const sql = "SELECT userId, cantidad FROM cripto_carteras WHERE cripto = 'TTCL' AND cantidad > 0 ORDER BY cantidad DESC, userId ASC";
    const ocultos = privacidad.ocultos();
    let filas = db.prepare(sql).all();
    if (presentes) filas = filtrar(filas, presentes);
    filas = filas.filter((f) => !ocultos.has(String(f.userId)));
    return filas.slice(0, limite);
}

/** El puesto de alguien en el ranking de TTCL y su cantidad, o null si no tiene (#693). */
function puestoTtcl(userId, presentes = null) {
    if (!dentro(presentes, userId)) return null;
    const mio = db
        .prepare("SELECT cantidad FROM cripto_carteras WHERE cripto = 'TTCL' AND userId = ? AND cantidad > 0")
        .get(String(userId));
    if (!mio) return null;
    const ocultos = privacidad.ocultos();
    const filas = db
        .prepare("SELECT userId, cantidad FROM cripto_carteras WHERE cripto = 'TTCL' AND cantidad > 0")
        .all()
        .filter((f) => !ocultos.has(String(f.userId)));
    const delante = presentes
        ? contarMayores(filas, presentes, "cantidad", mio.cantidad)
        : filas.filter((f) => f.cantidad > mio.cantidad).length;
    return { puesto: delante + 1, cantidad: mio.cantidad };
}

module.exports = { historialTtcl, totalHistorialTtcl, costeMedioTtcl, topTenedoresTtcl, puestoTtcl };
