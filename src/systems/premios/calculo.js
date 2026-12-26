// 💰 Plan de cobro de premios de logros, encargos semanales y pase de batalla (#961). Es la misma cuenta para el pago
// real y para el simulacro de solo lectura: aquí no se escribe en la BD ni se importa core/db; el handle `db` lo pasa
// quien llama (el bot con el suyo o el script con uno abierto en solo lectura).
const { momentoMadrid, lunesDe } = require("../../core/zonaMadrid");
const { DIA_MS, DURACION_TEMPORADA_DIAS, ORIGEN, monedasDelNivel } = require("../pase/constantes");
const { nivelDe } = require("../pase/niveles");

const TIPOS_EXCLUIDOS = new Set(["transferencia", "banco", "admin", "prestamo"]);
const PORCENTAJE_DEFECTO = 5;
const AJUSTES = {
    "logros.reward_multiplier": 1,
    "logros.disabled_categories": "",
    "plex.importacion_pct": 50,
    "pase.activo": true,
    "pase.xp_nivel_base": 280,
    "pase.xp_nivel_paso": 40,
    "pase.objetos": "",
};

/** El lunes («AAAA-MM-DD», hora de Madrid) de la semana de `ahora`, igual que systems/encargos. */
const semanaDe = (ahora) => lunesDe(momentoMadrid(ahora).dia);

/** La temporada del pase de `ahora`, igual que systems/pase/pase. */
const temporadaDe = (ahora) => Math.floor((ahora - ORIGEN) / (DURACION_TEMPORADA_DIAS * DIA_MS));

function crearContexto(db, ahora = Date.now()) {
    return { db, ahora, ajustes: new Map(), impuestos: new Map(), tramos: new Map() };
}

function parsearAjuste(key, valor) {
    const porDefecto = AJUSTES[key];
    if (typeof porDefecto === "boolean") return ["1", "true", "si"].includes(String(valor || "").toLowerCase());
    if (typeof porDefecto === "number") {
        const n = Number(valor);
        return Number.isFinite(n) ? n : porDefecto;
    }
    return String(valor ?? "");
}

/** Los ajustes que afectan al cálculo (los mismos valores por defecto que guildSettings). */
function ajustesDe(ctx, guildId) {
    const id = String(guildId);
    if (ctx.ajustes.has(id)) return ctx.ajustes.get(id);
    const cfg = { ...AJUSTES };
    const claves = Object.keys(AJUSTES);
    const filas = ctx.db
        .prepare(`SELECT key, value FROM guild_settings WHERE guildId = ? AND key IN (${claves.map(() => "?").join(",")})`)
        .all(id, ...claves);
    for (const f of filas) cfg[f.key] = parsearAjuste(f.key, f.value);
    ctx.ajustes.set(id, cfg);
    return cfg;
}

function reglaDeIngreso(ctx, guildId, tipo) {
    const clave = `${guildId}|${tipo}`;
    if (ctx.impuestos.has(clave)) return ctx.impuestos.get(clave);
    const especifica = ctx.db
        .prepare(
            "SELECT id, porcentaje, destino FROM impuestos_reglas WHERE guildId = ? AND base = 'ingreso' AND tipoMovimiento = ? AND activo = 1",
        )
        .get(String(guildId), tipo);
    const general =
        especifica ||
        ctx.db
            .prepare(
                "SELECT id, porcentaje, destino FROM impuestos_reglas WHERE guildId = ? AND base = 'ingreso' AND tipoMovimiento IS NULL AND activo = 1",
            )
            .get(String(guildId));
    let regla = general || null;
    if (!regla) {
        // impuestos.calcularImpuesto siembra la regla general del 5 % si el servidor no tiene ninguna regla.
        const hay = ctx.db.prepare("SELECT 1 FROM impuestos_reglas WHERE guildId = ? LIMIT 1").get(String(guildId));
        if (!hay) regla = { id: null, porcentaje: PORCENTAJE_DEFECTO, destino: "bote" };
    }
    ctx.impuestos.set(clave, regla);
    return regla;
}

function impuestoDeRegla(ctx, regla, cantidad) {
    if (!regla.id) return Math.floor((cantidad * regla.porcentaje) / 100);
    if (!ctx.tramos.has(regla.id)) {
        const extra = ctx.db.prepare("SELECT desde, porcentaje FROM impuestos_tramos WHERE reglaId = ? ORDER BY desde").all(regla.id);
        ctx.tramos.set(regla.id, extra);
    }
    const tramos = [{ desde: 0, porcentaje: regla.porcentaje }, ...ctx.tramos.get(regla.id)];
    if (tramos.length === 1) return Math.floor((cantidad * regla.porcentaje) / 100);
    let total = 0;
    tramos.forEach((t, i) => {
        const hasta = i + 1 < tramos.length ? tramos[i + 1].desde : Infinity;
        const parte = Math.max(0, Math.min(cantidad, hasta) - t.desde);
        total += (parte * t.porcentaje) / 100;
    });
    return Math.floor(total);
}

/** El impuesto de ingreso que se cobraría, o null: mismo reparto por reglas y tramos que systems/impuestos. */
function impuestoDe(ctx, guildId, tipo, cantidad) {
    if (!guildId || TIPOS_EXCLUIDOS.has(tipo)) return null;
    const regla = reglaDeIngreso(ctx, guildId, tipo);
    if (!regla) return null;
    const impuesto = impuestoDeRegla(ctx, regla, cantidad);
    return impuesto > 0 ? { impuesto, destino: regla.destino } : null;
}

/** Los logros completados y sin cobrar del catálogo: `logroDe(guildId, id)` devuelve { id, name, rewardCoins } o null. */
function planificarLogros(ctx, logroDe) {
    const filas = ctx.db
        .prepare(
            "SELECT guildId, userId, achievementId, importado FROM achievements_progress WHERE completedAt IS NOT NULL AND claimedAt IS NULL ORDER BY guildId, userId, achievementId",
        )
        .all();
    const resultado = [];
    for (const fila of filas) {
        const ach = logroDe(fila.guildId, fila.achievementId);
        if (!ach) continue;
        const cfg = ajustesDe(ctx, fila.guildId);
        const excluidas = new Set(
            String(cfg["logros.disabled_categories"] || "")
                .split(",")
                .map((v) => v.trim().toLowerCase())
                .filter(Boolean),
        );
        if (excluidas.has(String(ach.category || "").toLowerCase())) continue;
        const mult = Math.max(0, Number(cfg["logros.reward_multiplier"] || 1));
        const pct = Math.min(100, Math.max(0, Number(cfg["plex.importacion_pct"])));
        const base = Number(ach.rewardCoins || 0);
        const bruto = Math.max(0, Math.floor(base * mult * (fila.importado ? pct / 100 : 1)));
        const imp = impuestoDe(ctx, fila.guildId, "logro", bruto);
        const impuesto = imp?.impuesto || 0;
        resultado.push({
            tipo: "logro",
            guildId: String(fila.guildId),
            userId: String(fila.userId),
            achievementId: fila.achievementId,
            nombre: ach.name || fila.achievementId,
            importado: Boolean(fila.importado),
            bruto,
            impuesto,
            destino: imp?.destino || null,
            neto: bruto - impuesto,
        });
    }
    return resultado;
}

/** Los encargos completados y sin cobrar de la semana en curso (los de semanas pasadas ya no se podían reclamar). */
function planificarEncargos(ctx) {
    const semana = semanaDe(ctx.ahora);
    const filas = ctx.db
        .prepare(
            "SELECT guildId, userId, slot, recompensa FROM encargos WHERE semana = ? AND completado_en IS NOT NULL AND reclamado_en IS NULL ORDER BY guildId, userId, slot",
        )
        .all(semana);
    return filas.map((fila) => {
        const bruto = Math.max(0, Number(fila.recompensa || 0));
        const imp = impuestoDe(ctx, fila.guildId, "premio", bruto);
        const impuesto = imp?.impuesto || 0;
        return {
            tipo: "encargo",
            guildId: String(fila.guildId),
            userId: String(fila.userId),
            slot: Number(fila.slot),
            semana,
            bruto,
            impuesto,
            destino: imp?.destino || null,
            neto: bruto - impuesto,
        };
    });
}

/** Los objetos por nivel configurados que siguen existiendo en el catálogo: { nivel: { id, nombre } }. */
function objetosPorNivel(ctx, guildId) {
    const cfg = ajustesDe(ctx, guildId);
    let crudo;
    try {
        crudo = JSON.parse(cfg["pase.objetos"] || "{}");
    } catch {
        return {};
    }
    const resultado = {};
    for (const [nivel, id] of Object.entries(crudo)) {
        if (!Number.isInteger(Number(nivel)) || !Number.isInteger(Number(id))) continue;
        const objeto = ctx.db.prepare("SELECT id, nombre FROM objeto WHERE id = ?").get(Number(id));
        if (objeto) resultado[Number(nivel)] = { id: objeto.id, nombre: objeto.nombre };
    }
    return resultado;
}

function curvaDeAjustes(cfg) {
    return { xpBase: Math.max(1, Number(cfg["pase.xp_nivel_base"]) || 1), xpPaso: Math.max(0, Number(cfg["pase.xp_nivel_paso"]) || 0) };
}

const CLAVE_COBRO = (guildId, userId) => `${guildId}|${userId}`;

function cobradosDe(ctx, temporada) {
    const cobrados = new Map();
    for (const c of ctx.db.prepare("SELECT guildId, userId, nivel FROM pase_recompensas WHERE temporada = ?").all(temporada)) {
        const clave = CLAVE_COBRO(c.guildId, c.userId);
        if (!cobrados.has(clave)) cobrados.set(clave, new Set());
        cobrados.get(clave).add(Number(c.nivel));
    }
    return cobrados;
}

/** Un pago por persona con los niveles alcanzados y sin cobrar de la temporada en curso en el pase activo. */
function pagoPase(ctx, fila, temporada, cobrados) {
    const cfg = ajustesDe(ctx, fila.guildId);
    if (!cfg["pase.activo"]) return null;
    const nivel = nivelDe(fila.xp, curvaDeAjustes(cfg));
    const tiene = cobrados.get(CLAVE_COBRO(fila.guildId, fila.userId)) || new Set();
    const niveles = Array.from({ length: nivel }, (_, i) => i + 1).filter((n) => !tiene.has(n));
    if (!niveles.length) return null;
    const monedas = niveles.reduce((total, n) => total + monedasDelNivel(n), 0);
    const porNivel = objetosPorNivel(ctx, fila.guildId);
    const entregados = niveles.map((n) => porNivel[n]).filter(Boolean);
    return {
        tipo: "pase",
        guildId: String(fila.guildId),
        userId: String(fila.userId),
        temporada,
        niveles,
        bruto: monedas,
        impuesto: 0,
        destino: null,
        neto: monedas,
        objetos: entregados,
    };
}

/** Los niveles alcanzados y sin cobrar de la temporada en curso (las temporadas cerradas ya no se podían reclamar). */
function planificarPase(ctx) {
    const temporada = temporadaDe(ctx.ahora);
    const filas = ctx.db
        .prepare("SELECT guildId, userId, xp FROM pase_progreso WHERE temporada = ? AND xp > 0 ORDER BY guildId, userId")
        .all(temporada);
    const cobrados = cobradosDe(ctx, temporada);
    return filas.map((fila) => pagoPase(ctx, fila, temporada, cobrados)).filter(Boolean);
}

/** Todo lo pendiente de cobro con la misma cuenta que usa el pago real. */
function planificar(db, { ahora = Date.now(), logroDe }) {
    const ctx = crearContexto(db, ahora);
    return {
        ahora,
        logros: planificarLogros(ctx, logroDe),
        encargos: planificarEncargos(ctx),
        pase: planificarPase(ctx),
    };
}

function resumenGrupo(entradas, { niveles = false } = {}) {
    const bruto = entradas.reduce((s, e) => s + e.bruto, 0);
    const impuestos = entradas.reduce((s, e) => s + e.impuesto, 0);
    const r = {
        pagos: entradas.length,
        personas: new Set(entradas.map((e) => e.userId)).size,
        bruto,
        impuestos,
        neto: bruto - impuestos,
    };
    if (niveles) r.niveles = entradas.reduce((s, e) => s + e.niveles.length, 0);
    return r;
}

/** Resumen para el simulacro y los logs: totales, desglose, quiénes más reciben y objetos que se entregarían. */
function resumenPlan(plan) {
    const todas = [...plan.logros, ...plan.encargos, ...plan.pase];
    const porPersona = new Map();
    for (const e of todas) {
        if (!porPersona.has(e.userId)) porPersona.set(e.userId, { userId: e.userId, pagos: 0, bruto: 0, impuestos: 0, neto: 0 });
        const p = porPersona.get(e.userId);
        p.pagos++;
        p.bruto += e.bruto;
        p.impuestos += e.impuesto;
        p.neto += e.neto;
    }
    const objetos = new Map();
    for (const e of plan.pase) {
        for (const o of e.objetos || []) {
            if (!objetos.has(o.id)) objetos.set(o.id, { id: o.id, nombre: o.nombre, cantidad: 0 });
            objetos.get(o.id).cantidad++;
        }
    }
    const total = resumenGrupo(todas);
    return {
        personas: total.personas,
        pagos: total.pagos,
        bruto: total.bruto,
        impuestos: total.impuestos,
        neto: total.neto,
        desglose: {
            logros: resumenGrupo(plan.logros),
            encargos: resumenGrupo(plan.encargos),
            pase: resumenGrupo(plan.pase, { niveles: true }),
        },
        top: [...porPersona.values()].sort((a, b) => b.neto - a.neto || b.bruto - a.bruto || a.userId.localeCompare(b.userId)).slice(0, 10),
        objetos: [...objetos.values()].sort((a, b) => b.cantidad - a.cantidad || a.id - b.id),
    };
}

module.exports = { semanaDe, temporadaDe, impuestoDe, crearContexto, ajustesDe, planificar, resumenPlan };
