// 📌 Pendiente (#999): qué se puede cobrar o hacer ahora y cuándo vuelve lo demás. Solo informa: sin botones de cobrar.
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { pantalla } = require("./pantallaV2");
const pendiente = require("../../systems/pendiente");
const { momentoMadrid, sumarDias, fechaMadridAMs } = require("../../core/zonaMadrid");

const COLOR = 0xe67e22;
const cuando = (ms) => `<t:${Math.floor(ms / 1000)}:R>`;

function proximaMedianoche(ahora) {
    const [a, m, d] = sumarDias(momentoMadrid(ahora).dia, 1).split("-");
    return fechaMadridAMs(`${d}/${m}/${a} 00:00`);
}

function lineaTrabajo(t) {
    if (!t) return null;
    if (t.disponible) return "💼 **/trabajar:** disponible";
    return t.disponibleEn ? `💼 **/trabajar:** no disponible · vuelve ${cuando(t.disponibleEn)}` : "💼 **/trabajar:** no disponible";
}

function lineaEncargos(e) {
    if (!e) return null;
    const total = e.encargos.length;
    const hechos = e.encargos.filter((x) => x.completado_en).length;
    const sinCobrar = e.encargos.filter((x) => x.completado_en && !x.reclamado_en).length;
    const cobro = sinCobrar ? ` · 🎁 ${sinCobrar} completado${sinCobrar === 1 ? "" : "s"} sin cobrar` : "";
    if (total && hechos === total) {
        return `📋 **Encargos de la semana:** todos hechos (${hechos}/${total})${cobro} · nuevos ${cuando(e.fin)}`;
    }
    return `📋 **Encargos de la semana:** disponible · ${hechos}/${total} hechos${cobro} · caducan ${cuando(e.fin)}`;
}

function lineaPase(p, ahora) {
    if (!p) return null;
    const total = p.misiones.length;
    const hechas = p.misiones.filter((m) => m.completada).length;
    const pendientes = p.pendientes ? ` · 🎁 ${p.pendientes} recompensa${p.pendientes === 1 ? "" : "s"} sin cobrar` : "";
    if (total && hechas === total) {
        return `🧩 **Misiones del pase:** hechas hoy (${hechas}/${total})${pendientes} · nuevas ${cuando(proximaMedianoche(ahora))}`;
    }
    return `🧩 **Misiones del pase:** disponible · ${hechas}/${total} hechas${pendientes}`;
}

function lineaRacha(r, ahora) {
    if (!r) return null;
    const dias = `${r.dias} ${r.dias === 1 ? "día" : "días"}`;
    if (!r.hoyCuenta) {
        const base = r.dias > 0 ? `🔥 **Racha:** ${dias}` : "🔥 **Racha:** sin racha activa";
        return `${base} · disponible hoy al ganar XP (hoy aún no cuenta)`;
    }
    return `🔥 **Racha:** ${dias} · hoy ya cuenta · próxima oportunidad ${cuando(proximaMedianoche(ahora))}`;
}

/** La pantalla 📌 Pendiente, siempre de la persona que la abre. */
function buildPendiente(guildId, userId, { interaccion = null, ahora = Date.now() } = {}) {
    const d = pendiente.reunir(guildId, userId, { interaccion, ahora });
    const lineas = [lineaTrabajo(d.trabajo), lineaEncargos(d.encargos), lineaPase(d.pase, ahora), lineaRacha(d.racha, ahora)].filter(
        Boolean,
    );
    const sinCobrar = [];
    if (d.encargos) {
        const n = d.encargos.encargos.filter((e) => e.completado_en && !e.reclamado_en).length;
        if (n) sinCobrar.push(`${n} encargo${n === 1 ? "" : "s"} de la semana`);
    }
    if (d.pase?.pendientes) sinCobrar.push(`${d.pase.pendientes} recompensa${d.pase.pendientes === 1 ? "" : "s"} del pase`);
    return pantalla({
        color: COLOR,
        titulo: "## 📌 Pendiente",
        bloques: [
            sinCobrar.length ? `🎁 **Completado sin cobrar:** ${sinCobrar.join(" y ")}.` : null,
            lineas.length ? lineas.join("\n") : "No hay nada que puedas hacer ahora mismo.",
        ],
        pie: "-# Solo informa: abrir esto no cobra ni consume nada.",
        filas: [filaPestanasPerfil(userId, userId, null), filaMasPerfil(userId, userId, "pendiente", guildId)],
        usuarioId: userId,
    });
}

module.exports = { buildPendiente };
