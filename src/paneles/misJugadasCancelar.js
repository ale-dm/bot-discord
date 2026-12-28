// 🧩 Lo que se ve al cancelar desde 📋 Mis jugadas: el menú con las apuestas a partidos (F-AP-05), las combinadas (#296) y las alertas de
// cuota (#345) que se pueden quitar, y las pantallas de confirmar. Los botones los atiende paneles/misJugadas; las reglas, systems/apuestas.
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const cancelar = require("../systems/apuestas/cancelar");
const cancelarCombinada = require("../systems/apuestas/cancelarCombinada");
const alertasCuota = require("../systems/apuestas/alertasCuota");
const mercados = require("../systems/apuestas/mercados");
const { paginaDeLista, filaPaginas } = require("./menuPaginado");
const { boton, contenedor, fila, texto, v2 } = require("./v2Comun");

const eleccionTexto = (a) => mercados.textoEleccion(a);
const COLOR_CANCELAR = 0xe67e22;

/** La opción del menú de cancelar de una apuesta suelta (valor = su id), una combinada (valor = «c» y su id) o una alerta (valor = «n» y su id). */
function opcionCancelar(a) {
    if (a.objetivo !== undefined) {
        return {
            label: `🔔 ${a.home_team} vs ${a.away_team}`.slice(0, 100),
            description: `Alerta de cuota: ${a.textoEleccion} ${a.direccion === "arriba" ? "≥" : "≤"} ${a.objetivo}`.slice(0, 100),
            value: `n${a.id}`,
        };
    }
    if (a.patas) {
        return {
            label: `🧩 Combinada de ${a.patas.length} partidos`,
            description: `${a.cantidad} 🪙 → te devuelvo ${a.cantidad} 🪙, sin comisión`,
            value: `c${a.id}`,
        };
    }
    return {
        label: `${a.home_team} vs ${a.away_team}`.slice(0, 100),
        description: `${eleccionTexto(a)} · ${a.cantidad} 🪙 → te devuelvo ${a.devolucion} 🪙`.slice(0, 100),
        value: String(a.id),
    };
}

/**
 * ↩️ Menú para cancelar una apuesta a un partido (F-AP-05) o una combinada (#296) que aún no han empezado, por páginas de 25: las
 * filas que hay que añadir (el menú y, si no caben todas, ◀ / ▶), o ninguna si no hay nada cancelable.
 */
function filasCancelar(userId, pagina = 0) {
    const pag = paginaDeLista(
        [...cancelar.cancelables(userId), ...cancelarCombinada.cancelables(userId), ...alertasCuota.activasDe(userId)],
        pagina,
    );
    if (!pag.total) return [];
    const paginas = filaPaginas(`misapuestas_cancelpag_${userId}_`, pag);
    const menu = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(`misapuestas_cancelarsel_${userId}`)
            .setPlaceholder(`↩️ Cancelar una apuesta (comisión del ${cancelar.COMISION_PCT} %), una combinada o una alerta`)
            .addOptions(pag.items.map(opcionCancelar)),
    );
    return paginas ? [menu, paginas] : [menu];
}

/** ¿Seguro? Antes de cancelar una apuesta: qué se devuelve y cuánto se queda de comisión. */
function buildConfirmarCancelar(userId, a) {
    const unix = Math.floor(Date.parse(a.start_time) / 1000);
    const c = contenedor(COLOR_CANCELAR);
    c.addTextDisplayComponents(
        texto(
            `## ↩️ ¿Cancelar esta apuesta?\n\n` +
                `**${a.home_team}** vs **${a.away_team}** · empieza <t:${unix}:R>\n` +
                `🎯 ${eleccionTexto(a)} · ${a.cantidad.toLocaleString("es")} 🪙 @${a.cuota}\n\n` +
                `Te devuelvo **${a.devolucion.toLocaleString("es")}** 🪙 al efectivo: lo apostado menos **${a.comision.toLocaleString("es")}** 🪙 ` +
                `de comisión (el ${cancelar.COMISION_PCT} %).`,
        ),
    );
    c.addActionRowComponents(
        fila(
            boton(`misapuestas_cancelarok_${a.id}_${userId}`, "↩️ Sí, cancélala", ButtonStyle.Danger),
            boton(`misapuestas_activas_${userId}`, "◀ No, volver"),
        ),
    );
    return v2(c);
}

/** ¿Seguro? Antes de cancelar una combinada: cada partido y que se devuelve entera, sin comisión. */
function buildConfirmarCancelarCombinada(userId, c0) {
    const unix = Math.floor(Date.parse(c0.primerInicio) / 1000);
    const c = contenedor(COLOR_CANCELAR);
    c.addTextDisplayComponents(
        texto(
            `## ↩️ ¿Cancelar esta combinada?\n\n` +
                `**${c0.patas.length} partidos** · ${c0.cantidad.toLocaleString("es")} 🪙 @${c0.cuota} · el primero empieza <t:${unix}:R>\n` +
                `${c0.patas.map((p) => `• ${p.home_team} vs ${p.away_team} · ${eleccionTexto(p)}`).join("\n")}\n\n` +
                `Te devuelvo la apuesta **entera**: **${c0.cantidad.toLocaleString("es")}** 🪙 al efectivo, sin comisión.`,
        ),
    );
    c.addActionRowComponents(
        fila(
            boton(`misapuestas_cancelarokc_${c0.id}_${userId}`, "↩️ Sí, cancélala", ButtonStyle.Danger),
            boton(`misapuestas_activas_${userId}`, "◀ No, volver"),
        ),
    );
    return v2(c);
}

module.exports = { filasCancelar, buildConfirmarCancelar, buildConfirmarCancelarCombinada };
