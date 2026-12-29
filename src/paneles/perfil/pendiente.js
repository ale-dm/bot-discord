// 📌 Pendiente (#999/#1261): qué se puede cobrar o hacer ahora y cuándo vuelve lo demás. Solo informa: sin botones
// de cobrar. Un bloque por cosa (sin cobrar, /trabajar, encargos, misiones y racha) y «Solo informa» al pie.
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { texto } = require("../v2Comun");
const { bloque } = require("./secciones");
const { pantalla } = require("./pantallaV2");
const pendiente = require("../../systems/pendiente");
const { momentoMadrid, sumarDias, fechaMadridAMs } = require("../../core/zonaMadrid");

const COLOR = 0xe67e22;
const cuando = (ms) => `<t:${Math.floor(ms / 1000)}:R>`;

function proximaMedianoche(ahora) {
    const [a, m, d] = sumarDias(momentoMadrid(ahora).dia, 1).split("-");
    return fechaMadridAMs(`${d}/${m}/${a} 00:00`);
}

function bloqueTrabajo(t) {
    if (!t) return null;
    const resumen = t.disponible ? "disponible" : t.disponibleEn ? `no disponible · vuelve ${cuando(t.disponibleEn)}` : "no disponible";
    return bloque("💼 /trabajar", resumen);
}

function bloqueEncargos(e) {
    if (!e) return null;
    const total = e.encargos.length;
    const hechos = e.encargos.filter((x) => x.completado_en).length;
    const sinCobrar = e.encargos.filter((x) => x.completado_en && !x.reclamado_en).length;
    const cobro = sinCobrar ? ` · 🎁 ${sinCobrar} completado${sinCobrar === 1 ? "" : "s"} sin cobrar` : "";
    const resumen =
        total && hechos === total
            ? `todos hechos (${hechos}/${total})${cobro} · nuevos ${cuando(e.fin)}`
            : `disponible · ${hechos}/${total} hechos${cobro} · caducan ${cuando(e.fin)}`;
    return bloque("📋 Encargos de la semana", resumen);
}

function bloquePase(p, ahora) {
    if (!p) return null;
    const total = p.misiones.length;
    const hechas = p.misiones.filter((m) => m.completada).length;
    const pendientes = p.pendientes ? ` · 🎁 ${p.pendientes} recompensa${p.pendientes === 1 ? "" : "s"} sin cobrar` : "";
    const resumen =
        total && hechas === total
            ? `hechas hoy (${hechas}/${total})${pendientes} · nuevas ${cuando(proximaMedianoche(ahora))}`
            : `disponible · ${hechas}/${total} hechas${pendientes}`;
    return bloque("🧩 Misiones del pase", resumen);
}

function bloqueRacha(r, ahora) {
    if (!r) return null;
    const dias = `${r.dias} ${r.dias === 1 ? "día" : "días"}`;
    const resumen = !r.hoyCuenta
        ? r.dias > 0
            ? `${dias} · disponible hoy al ganar XP (hoy aún no cuenta)`
            : "sin racha activa · disponible hoy al ganar XP (hoy aún no cuenta)"
        : `${dias} · hoy ya cuenta · próxima oportunidad ${cuando(proximaMedianoche(ahora))}`;
    return bloque("🔥 Racha", resumen);
}

function bloqueSinCobrar(d) {
    const sinCobrar = [];
    if (d.encargos) {
        const n = d.encargos.encargos.filter((e) => e.completado_en && !e.reclamado_en).length;
        if (n) sinCobrar.push(`${n} encargo${n === 1 ? "" : "s"} de la semana`);
    }
    if (d.pase?.pendientes) sinCobrar.push(`${d.pase.pendientes} recompensa${d.pase.pendientes === 1 ? "" : "s"} del pase`);
    if (!sinCobrar.length) return null;
    return bloque("🎁 Completado sin cobrar", `${sinCobrar.join(" y ")}.`);
}

/** La pantalla 📌 Pendiente, siempre de la persona que la abre. */
function buildPendiente(guildId, userId, { interaccion = null, ahora = Date.now() } = {}) {
    const d = pendiente.reunir(guildId, userId, { interaccion, ahora });
    const elementos = [
        bloqueSinCobrar(d),
        bloqueTrabajo(d.trabajo),
        bloqueEncargos(d.encargos),
        bloquePase(d.pase, ahora),
        bloqueRacha(d.racha, ahora),
    ].filter(Boolean);
    if (!elementos.length) elementos.push(texto("No hay nada que puedas hacer ahora mismo."));
    elementos.push(texto("-# Solo informa: abrir esto no cobra ni consume nada."));
    return pantalla({
        color: COLOR,
        titulo: "## 📌 Pendiente",
        elementos,
        filas: [filaPestanasPerfil(userId, userId, null), filaMasPerfil(userId, userId, "pendiente", guildId)],
        usuarioId: userId,
    });
}

module.exports = { buildPendiente };
