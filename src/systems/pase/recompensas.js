// 💰 Cobro automático de las recompensas de nivel del pase (#961): monedas al efectivo y objetos al inventario, una sola
// vez por nivel y en la misma transacción. Lo llaman xp.js al dar XP (auto) y pase.js al cobrar pendientes.
const db = require("../../core/db");
const dinero = require("../dinero");
const catalogo = require("../../repositorios/catalogo");
const { NIVEL_MAX, monedasDelNivel } = require("./constantes");
const { ajustes } = require("./ajustes");

/** El objeto de cada nivel que lo da (#364): { nivel: { id, nombre } }, solo los objetos que siguen en el catálogo. */
function objetosPorNivel(guildId) {
    const resultado = {};
    for (const [nivel, id] of Object.entries(ajustes(guildId).objetos)) {
        const objeto = catalogo.objetoPorId(Number(id));
        if (objeto) resultado[Number(nivel)] = { id: objeto.id, nombre: objeto.nombre };
    }
    return resultado;
}

/** Los niveles de 1 a `hastaNivel` que aún no están cobrados en esa temporada. */
function nivelesPendientes(guildId, temporada, userId, hastaNivel) {
    const tope = Math.min(NIVEL_MAX, Math.max(0, Number(hastaNivel) || 0));
    if (tope < 1) return [];
    const cobrados = new Set(
        db
            .prepare("SELECT nivel FROM pase_recompensas WHERE guildId = ? AND temporada = ? AND userId = ?")
            .all(String(guildId), temporada, String(userId))
            .map((r) => Number(r.nivel)),
    );
    return Array.from({ length: tope }, (_, i) => i + 1).filter((n) => !cobrados.has(n));
}

/**
 * Cobra al efectivo los niveles alcanzados aún no cobrados y deja sus objetos en el inventario (#364, #961).
 * Todo en una transacción: si el pago falla, ningún nivel queda marcado como cobrado.
 * @returns {{ ok: boolean, monedas: number, niveles: number[], objetos?: { id: number, nombre: string }[] }}
 */
function cobrarNiveles(guildId, temporada, userId, hastaNivel, ahora = Date.now()) {
    const g = String(guildId);
    const u = String(userId);
    return db.transaction(() => {
        const niveles = nivelesPendientes(g, temporada, u, hastaNivel);
        if (!niveles.length) return { ok: false, monedas: 0, niveles: [] };
        const porNivel = objetosPorNivel(g);
        const objetos = niveles.map((n) => porNivel[n]).filter(Boolean);
        const monedas = niveles.reduce((total, n) => total + monedasDelNivel(n), 0);
        dinero.pagar(u, monedas);
        dinero.apuntar(u, "pase", `Pase de batalla, niveles ${niveles.join(", ")}`, monedas);
        const insertar = db.prepare("INSERT INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, ?, ?, ?)");
        for (const nivel of niveles) insertar.run(g, temporada, u, nivel, ahora);
        const dar = db.prepare("INSERT INTO inventario (userId, itemId, fecha) VALUES (?, ?, ?)");
        for (const objeto of objetos) dar.run(u, objeto.id, new Date(ahora).toISOString());
        return { ok: true, monedas, niveles, ...(objetos.length ? { objetos } : {}) };
    })();
}

module.exports = { objetosPorNivel, nivelesPendientes, cobrarNiveles };
