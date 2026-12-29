// Campos y datos de 💰 Economía (#1075/#1257): separados de la pantalla para que `economia.js` quepa en el
// límite de líneas. Los cálculos viven en systems/.
const repo = require("../repositorios/dinero");
const patrimonio = require("../systems/patrimonio");
const patrimonioDiario = require("../systems/patrimonioDiario");
const { fmtNumero } = require("../core/formato");
const { textoCampos } = require("./perfil/pantallaV2");

const POR_PAGINA = 10;
const signo = (n) => `${n > 0 ? "+" : ""}${fmtNumero(n)}`;

/** Explicación de los tres sitios del dinero; ahora vive en el botón ℹ️ de Dinero negro (privado). */
const EXPLICACION =
    "💵 El **efectivo** es lo que se gasta: casino, apuestas, tienda, cripto y transferencias. " +
    "🏦 El **banco** es el sitio seguro: ahí no se gasta, hay que sacarlo antes. " +
    "🥷 El **dinero negro** es lo robado con `/robar`: se gasta igual en tienda/casino/apuestas, " +
    "pero no se puede meter en el banco ni cuenta como patrimonio hasta blanquearse.";

/**
 * Ganado y perdido en el casino (resultado neto de cada partida). Se lee una fila de `casino_resumen`, que mantienen
 * triggers sobre la tabla `casino` (migración 048): no se suman todas las jugadas en cada render (#484).
 */
function resumenCasino(userId) {
    return repo.resumenCasino(userId) || { ganado: 0, perdido: 0 };
}

/** La cartera cripto valorada (con una caché de 30 s, #487). Si el mercado falla, sale sin valorar. */
async function carteraDe(targetId, guildId) {
    try {
        return await require("../systems/cripto/valoracion").obtener(guildId, targetId, () =>
            require("../systems/cripto/mercado").valorarCartera(targetId, guildId),
        );
    } catch {
        // Si el mercado falla, la cartera sale sin valorar.
        return { lineas: [], total: 0 };
    }
}

/** Lo que se lee en Fuera del gráfico y en Evolución: resumen, previsión (solo propia) y últimos 30 días. */
function datosPatrimonio(targetId, propio) {
    return {
        r: patrimonio.resumen(targetId),
        p: propio ? patrimonio.prevision(targetId) : null,
        e: patrimonioDiario.evolucion(targetId),
    };
}

/** Los valores que pinta el donut (efectivo, banco, negocios, cripto, total), en texto, solo cuando no hay imagen. */
function camposResumen(c, neto) {
    return textoCampos([
        { name: "💵 Efectivo", value: `**${fmtNumero(c.efectivo)}** 🪙`, inline: true },
        { name: "🏦 Banco", value: `**${fmtNumero(c.banco)}** 🪙`, inline: true },
        { name: "💰 Total", value: `**${fmtNumero(c.total)}** 🪙`, inline: true },
        {
            name: "🏦 Patrimonio neto",
            value:
                `**${fmtNumero(neto.total)}** 🪙\n` +
                `🏦 ${fmtNumero(neto.banco)} · 💵 ${fmtNumero(neto.efectivo)} · ` +
                `🏪 ${fmtNumero(neto.negocios)} · 💹 ${fmtNumero(neto.cripto)}`,
        },
    ]);
}

/** Texto del préstamo del Duende (sin el título de la fila); null si no hay préstamo. */
function textoPrestamo(prestamo) {
    if (!prestamo) return null;
    const vence = Math.floor(prestamo.vence_en / 1000);
    return prestamo.estado === "deuda"
        ? `Debe **${fmtNumero(prestamo.falta)}** 🪙: venció <t:${vence}:R> y se va cobrando de lo que gane. Hasta saldarlo, ni otro préstamo ni apuestas con el Duende.`
        : `Devuelve **${fmtNumero(prestamo.falta)}** 🪙 antes del <t:${vence}:f> (<t:${vence}:R>). Si no, se cobra solo.`;
}

function lineasPatrimonio(r) {
    if (!r) return ["Sin cobros de patrimonio todavía"];
    const linea = (p) => `interés **${signo(p.interes)}** · impuesto **${signo(-p.impuesto)}** · neto **${signo(p.neto)}**`;
    return [`Desde siempre: ${linea(r.total)}`, `Último mes: ${linea(r.mes)}`];
}

/** Línea del próximo cobro de patrimonio; null si aún no hay fecha de próximo ciclo (no se enseña lo vacío). */
function textoPrevision(p) {
    if (!p?.proximo) return null;
    return `<t:${Math.floor(p.proximo / 1000)}:R> · si fuera ahora: interés **+${fmtNumero(p.interes)}** · impuesto **-${fmtNumero(p.impuesto)}**`;
}

/** El aviso de pocos días con la fecha desde la que hay datos (AAAA-MM-DD) y cuántos son del total. */
const avisoPocosDias = (desde, dias, totalDias = patrimonioDiario.DIAS_MOSTRADOS) =>
    `⚠️ Pocos días de datos: desde el ${desde ? `${desde.slice(8, 10)}/${desde.slice(5, 7)}` : null} (${dias} de ${totalDias} días).`;

/** Las líneas de los últimos 30 días: barras, cambio neto y aviso de pocos días; null si no hay historial. */
function lineasEvolucion(e) {
    if (!e) return null;
    const aviso = e.parcial ? avisoPocosDias(e.desde, e.dias) : null;
    return [
        `\`${e.barras}\``,
        `Cambio neto (${e.dias} ${e.dias === 1 ? "día" : "días"}): **${signo(e.neto)}** 🪙`,
        ...(aviso ? [aviso] : []),
    ];
}

/** Una línea por moneda de la cartera valorada. */
function lineasCartera(cartera) {
    if (!cartera?.lineas?.length) return [];
    return cartera.lineas.map(
        (l) => `${l.info?.emoji || "💰"} **${l.cantidad.toFixed(4)} ${l.cripto}** ≈ ${fmtNumero(Math.floor(l.valor))} 🪙`,
    );
}

module.exports = {
    POR_PAGINA,
    EXPLICACION,
    signo,
    resumenCasino,
    carteraDe,
    datosPatrimonio,
    camposResumen,
    textoPrestamo,
    lineasPatrimonio,
    textoPrevision,
    avisoPocosDias,
    lineasEvolucion,
    lineasCartera,
};
