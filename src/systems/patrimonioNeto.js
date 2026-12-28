// 🏦 Patrimonio neto (#401): efectivo + banco + lo pagado por los negocios + la cartera cripto valorada (como cuenta para el impuesto de
// patrimonio). El dinero negro no entra hasta blanquearse. Para no valorar a cada persona contra el mercado, se lee el precio del
// TTCL una vez y se calcula todo en una consulta; el resultado se guarda un minuto (el ranking se repinta en cada pulsación).
const db = require("../core/db");
const mercado = require("./cripto/mercado");
const { CacheLimitada } = require("../core/cacheLimitada");
const { filtrar, dentro, contarMayores } = require("./miembrosPresentes");

const TTL_MS = 60_000;
const cache = new CacheLimitada({ max: 5, ttlMs: TTL_MS });
const CLAVE = "todos";
const SELECT = `SELECT b.userId, b.enMano AS efectivo, b.saldo AS banco,
        COALESCE((SELECT SUM(pagado) FROM negocios_usuario n WHERE n.userId = b.userId), 0) AS negocios,
        COALESCE((SELECT SUM(cantidad) FROM cripto_carteras c WHERE c.userId = b.userId AND c.cripto = 'TTCL' AND c.cantidad > 0), 0) * ? AS cripto
 FROM banco b`;

function todos() {
    const guardado = cache.get(CLAVE);
    if (guardado) return guardado;
    const precio = mercado.getTtclPrecio();
    const filas = db
        .prepare(`${SELECT} ORDER BY efectivo + banco + negocios + cripto DESC, b.userId`)
        .all(precio)
        .map((f) => ({ ...f, cripto: Math.floor(f.cripto), total: f.efectivo + f.banco + f.negocios + Math.floor(f.cripto) }))
        .filter((f) => f.total > 0);
    cache.set(CLAVE, filas);
    return filas;
}

/** El top de patrimonio neto: [{ userId, efectivo, banco, negocios, cripto, total }]. */
function ranking(limite = 10, presentes = null) {
    return filtrar(todos(), presentes).slice(0, limite);
}

/** El puesto de alguien en el patrimonio neto y su desglose, o null si no tiene patrimonio (#693). */
function puesto(userId, presentes = null) {
    if (!dentro(presentes, userId)) return null;
    const filas = todos();
    const mia = filas.find((f) => String(f.userId) === String(userId));
    if (!mia) return null;
    let delante;
    if (presentes) delante = contarMayores(filas, presentes, "total", mia.total);
    else {
        const precio = mercado.getTtclPrecio();
        delante = db
            .prepare(
                `SELECT COUNT(*) AS n FROM (
                    SELECT b.enMano + b.saldo
                        + COALESCE((SELECT SUM(pagado) FROM negocios_usuario n WHERE n.userId = b.userId), 0)
                        + CAST(COALESCE((SELECT SUM(cantidad) FROM cripto_carteras c WHERE c.userId = b.userId AND c.cripto = 'TTCL' AND c.cantidad > 0), 0) * ? AS INTEGER) AS total
                    FROM banco b
                 ) WHERE total > ?`,
            )
            .get(precio, mia.total).n;
    }
    return { ...mia, puesto: delante + 1 };
}

/** Olvida lo guardado (para los tests). */
const olvidar = () => {
    cache.delete(CLAVE);
    cache.delete(10);
};

module.exports = { TTL_MS, ranking, puesto, olvidar };
