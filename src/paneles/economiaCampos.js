// Campos y datos de texto de 💰 Economía (#1075): separados de la pantalla para que `economia.js` quepa en el
// límite de líneas. Los cálculos viven en systems/.
const repo = require("../repositorios/dinero");
const patrimonio = require("../systems/patrimonio");
const patrimonioDiario = require("../systems/patrimonioDiario");
const { fmtNumero } = require("../core/formato");
const { textoCampos } = require("./perfil/pantallaV2");

const POR_PAGINA = 10;
const signo = (n) => `${n > 0 ? "+" : ""}${fmtNumero(n)}`;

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

/** Los campos de patrimonio de 💰 Economía: 🏦 lo cobrado (#350), ⏳ el próximo cobro y su estimación (#347, solo propio) y 📈 la evolución (#388). */
function camposPatrimonio(targetId, propio) {
    const campos = [];
    const r = patrimonio.resumen(targetId);
    const linea = (p) => `interés **${signo(p.interes)}** · impuesto **${signo(-p.impuesto)}** · neto **${signo(p.neto)}**`;
    campos.push({
        name: "🏦 Patrimonio",
        value: r ? `Desde siempre: ${linea(r.total)}\nÚltimo mes: ${linea(r.mes)}` : "Sin cobros de patrimonio todavía",
    });
    if (propio) {
        const p = patrimonio.prevision(targetId);
        campos.push({
            name: "⏳ Próximo cobro de patrimonio",
            value: p.proximo
                ? `<t:${Math.floor(p.proximo / 1000)}:R> · si fuera ahora: interés **+${fmtNumero(p.interes)}** · impuesto **-${fmtNumero(p.impuesto)}**`
                : "El conteo empieza en el próximo chequeo horario.",
        });
    }
    const e = patrimonioDiario.evolucion(targetId);
    const aviso = e?.parcial
        ? `\n⚠️ Pocos días de datos: desde el ${e.desde.slice(8, 10)}/${e.desde.slice(5, 7)} (${e.dias} de ${patrimonioDiario.DIAS_MOSTRADOS} días).`
        : "";
    campos.push({
        name: "📈 Últimos 30 días",
        value: e ? `\`${e.barras}\`\nCambio neto (${e.dias} días): **${signo(e.neto)}** 🪙${aviso}` : "Todavía sin historial",
    });
    return campos;
}

function camposBaseEconomia(c, ganado, perdido, objetos) {
    return [
        { name: "💵 Efectivo", value: `**${fmtNumero(c.efectivo)}** 🪙`, inline: true },
        { name: "🏦 Banco", value: `**${fmtNumero(c.banco)}** 🪙`, inline: true },
        { name: "💰 Total", value: `**${fmtNumero(c.total)}** 🪙`, inline: true },
        { name: "🥷 Dinero negro", value: `**${fmtNumero(c.negro)}** 🪙`, inline: true },
        { name: "📈 Ganado en casino", value: `+${fmtNumero(ganado)}`, inline: true },
        { name: "📉 Perdido en casino", value: `-${fmtNumero(perdido)}`, inline: true },
        { name: "🎒 Objetos", value: fmtNumero(objetos), inline: true },
    ];
}

function campoPatrimonioNeto(p) {
    return {
        name: "🏦 Patrimonio neto",
        value:
            `**${fmtNumero(p.total)}** 🪙\n` +
            `🏦 ${fmtNumero(p.banco)} · 💵 ${fmtNumero(p.efectivo)} · ` +
            `🏪 ${fmtNumero(p.negocios)} · 💹 ${fmtNumero(p.cripto)}`,
        inline: false,
    };
}

function campoCartera(cartera) {
    if (!cartera.lineas.length) return null;
    const lineas = cartera.lineas.map(
        (l) => `${l.info?.emoji || "💰"} **${l.cantidad.toFixed(4)} ${l.cripto}** ≈ ${fmtNumero(Math.floor(l.valor))} 🪙`,
    );
    return { name: "💹 Cartera cripto", value: `${lineas.join("\n")}\nTotal ≈ **${fmtNumero(Math.floor(cartera.total))}** 🪙` };
}

function campoPrestamo(prestamo) {
    if (!prestamo) return null;
    const vence = Math.floor(prestamo.vence_en / 1000);
    return {
        name: "🧙 Préstamo del Duende",
        value:
            prestamo.estado === "deuda"
                ? `Debe **${fmtNumero(prestamo.falta)}** 🪙: venció <t:${vence}:R> y se va cobrando de lo que gane. Hasta saldarlo, ni otro préstamo ni apuestas con el Duende.`
                : `Devuelve **${fmtNumero(prestamo.falta)}** 🪙 antes del <t:${vence}:f> (<t:${vence}:R>). Si no, se cobra solo.`,
    };
}

function camposEconomia({
    nombre,
    aviso,
    c,
    ganado,
    perdido,
    objetos,
    cartera,
    prestamo,
    patrimonioNeto = null,
    propio = false,
    targetId = null,
}) {
    const campos = camposBaseEconomia(c, ganado, perdido, objetos);
    if (patrimonioNeto) campos.push(campoPatrimonioNeto(patrimonioNeto));
    if (targetId) campos.push(...camposPatrimonio(targetId, propio));
    const carteraCampo = campoCartera(cartera);
    if (carteraCampo) campos.push(carteraCampo);
    const prestamoCampo = campoPrestamo(prestamo);
    if (prestamoCampo) campos.push(prestamoCampo);
    return {
        titulo: `## 💰 Economía · ${nombre}`,
        bloques: [
            aviso,
            "💵 El **efectivo** es lo que se gasta: casino, apuestas, tienda, cripto y transferencias. " +
                "🏦 El **banco** es el sitio seguro: ahí no se gasta, hay que sacarlo antes. " +
                "🥷 El **dinero negro** es lo robado con `/robar`: se gasta igual en tienda/casino/apuestas, " +
                "pero no se puede meter en el banco ni cuenta como patrimonio hasta blanquearse.",
            textoCampos(campos),
        ],
    };
}

module.exports = {
    POR_PAGINA,
    signo,
    resumenCasino,
    carteraDe,
    camposPatrimonio,
    camposEconomia,
};
