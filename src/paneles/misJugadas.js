// Pestaña "📋 Mis jugadas" de /casino: lo que tienes en juego y lo ya resuelto, con apuestas a partidos y
// quinielas juntas. Las estadísticas de apuestas van en la pestaña 📊 Stats (paneles/juegos). Los datos, en
// systems/apuestas. La vista V2 está en misJugadasVista; aquí están los botones.
const { MessageFlags, ButtonStyle } = require("discord.js");
const cancelar = require("../systems/apuestas/cancelar");
const cancelarCombinada = require("../systems/apuestas/cancelarCombinada");
const alertasCuota = require("../systems/apuestas/alertasCuota");
const { buildConfirmarCancelar, buildConfirmarCancelarCombinada } = require("./misJugadasCancelar");
const { buildConfirmarCashout } = require("./misJugadasCashout");
const cashout = require("../systems/apuestas/cashout");
const { buildMisJugadas, camposStatsApuestas, lineaQuiniela } = require("./misJugadasVista");
const { fila, boton, edicionV2 } = require("./v2Comun");

/** Botones para después de apostar: ver lo apostado o seguir. */
function filaTrasApostar(userId, { deporte = "laliga", quiniela = false } = {}) {
    return fila(
        boton(`misapuestas_activas_${userId}`, "📋 Mis jugadas", ButtonStyle.Primary),
        quiniela ? boton(`quiniela_refrescar_${deporte}`, "🧾 Ver la quiniela") : boton(`apuestas_pagina_${deporte}_1`, "⚽ Más partidos"),
    );
}

// Botones de «Mis jugadas» (antes /misapuestas): cambian de vista en el mismo mensaje. Stats (de mensajes antiguos)
// abre la pestaña 📊 Stats. También ↩️ cancelar una apuesta (F-AP-05): se elige en el menú o con su botón, se confirma y
// se vuelve a ⏳ En juego.
async function soloSuyas(interaction, userId) {
    if (interaction.user.id === userId) return true;
    await interaction.reply({ content: "❌ Solo puedes ver tus propias apuestas.", flags: MessageFlags.Ephemeral });
    return false;
}

const componentHandlers = [
    { types: ["button"], prefixes: ["misapuestas_"], method: "handleButton", acl: "casino" },
    { types: ["stringSelect"], prefixes: ["misapuestas_cancelarsel_"], method: "handleSelect", acl: "casino" },
    { types: ["stringSelect"], prefixes: ["misapuestas_cashsel_"], method: "handleCashoutSelect", acl: "casino" },
];

/** Cancela lo elegido (una apuesta, una combinada o una alerta) o enseña la confirmación con lo que se devuelve. */
async function cancelarElegido(interaction, userId, valor) {
    // «n» y el id: una alerta de cuota (#345): se quita sin más, no hay dinero de por medio.
    if (valor.startsWith("n")) {
        const quitada = alertasCuota.cancelar(userId, valor.slice(1));
        await interaction.update(
            edicionV2(buildMisJugadas(userId, "activas", quitada ? "🔔 Alerta cancelada." : "Esa alerta ya no existe.")),
        );
        return;
    }
    // «c» y el id: una combinada (#296); si no, una apuesta suelta.
    if (valor.startsWith("c")) {
        const c = cancelarCombinada.cancelable(userId, valor.slice(1));
        await interaction.update(
            edicionV2(
                c
                    ? buildConfirmarCancelarCombinada(userId, c)
                    : buildMisJugadas(userId, "activas", "❌ Esa combinada ya no se puede cancelar: algún partido ha empezado."),
            ),
        );
        return;
    }
    const idApuesta = /^a\d+$/.test(valor) ? valor.slice(1) : valor;
    const a = cancelar.cancelable(userId, idApuesta);
    if (!a) {
        await interaction.update(
            edicionV2(buildMisJugadas(userId, "activas", "❌ Esa apuesta ya no se puede cancelar: el partido ha empezado.")),
        );
        return;
    }
    await interaction.update(edicionV2(buildConfirmarCancelar(userId, a)));
}

/** Pide la oferta de cash-out y enseña la confirmación (o el motivo si ya no vale). */
async function abrirRetiro(interaction, userId, valor) {
    const o = cashout.ofrecer(userId, valor[0] === "c" ? "c" : "a", valor.slice(1));
    await interaction.update(edicionV2(o.ok ? buildConfirmarCashout(userId, o) : buildMisJugadas(userId, "activas", `❌ ${o.motivo}`)));
}

// misapuestas_cashsel_{userId}: lo elegido para retirar («a» o «c» y el id) → oferta bloqueada 60 s y confirmación.
async function handleCashoutSelect(client, interaction) {
    const userId = interaction.customId.split("_")[2];
    if (!(await soloSuyas(interaction, userId))) return;
    await abrirRetiro(interaction, userId, interaction.values[0]);
}

// misapuestas_cashok_{token}_{userId}: cobra la oferta si sigue valiendo; si no, enseña la recalculada.
async function confirmarCashout(interaction, token, userId) {
    if (!(await soloSuyas(interaction, userId))) return;
    const r = cashout.confirmar(userId, token);
    if (r.ok) return interaction.update(edicionV2(buildMisJugadas(userId, "activas", r.mensaje)));
    if (r.nueva?.ok) return interaction.update(edicionV2(buildConfirmarCashout(userId, r.nueva, `⚠️ ${r.motivo} Nuevo valor:`)));
    return interaction.update(edicionV2(buildMisJugadas(userId, "activas", `❌ ${r.motivo}`)));
}

// misapuestas_{vista}_{userId}: solo quien las abrió puede cambiar de vista.
// misapuestas_cancelarok_{apuestaId}_{userId}: confirma la cancelación.
async function handleButton(client, interaction) {
    const partes = interaction.customId.split("_");
    const accion = partes[1];
    if (accion === "cashok") return confirmarCashout(interaction, partes[2], partes[3]);
    if (accion === "cancelarokc") return cancelarCombinadaHandler(interaction, partes[2], partes[3]);
    if (accion === "cancelarok") return cancelarApuestaHandler(interaction, partes[2], partes[3]);
    if (accion === "cancelar" || accion === "retirar") {
        const [, , valor, userId] = partes;
        if (!(await soloSuyas(interaction, userId))) return;
        return accion === "cancelar" ? cancelarElegido(interaction, userId, valor) : abrirRetiro(interaction, userId, valor);
    }
    // misapuestas_cancelpag_{userId}_{página}: otra página del menú de cancelar.
    if (accion === "cancelpag") {
        const [, , userId, pagina] = partes;
        if (!/^\d+$/.test(pagina) || !(await soloSuyas(interaction, userId))) return;
        await interaction.update(edicionV2(buildMisJugadas(userId, "activas", "", Number(pagina))));
        return;
    }
    const [, vista, userId] = partes;
    if (!(await soloSuyas(interaction, userId))) return;
    // Se pide aquí: paneles/juegos usa este módulo, y al revés daría un ciclo al cargar.
    const { buildStatsJuegos } = require("./juegos");
    await interaction.update(
        edicionV2(vista === "stats" ? buildStatsJuegos(userId, interaction.user.username) : buildMisJugadas(userId, vista)),
    );
}

async function cancelarApuestaHandler(interaction, apuestaId, userId) {
    if (!(await soloSuyas(interaction, userId))) return;
    const r = cancelar.cancelar(userId, apuestaId);
    await interaction.update(edicionV2(buildMisJugadas(userId, "activas", r.mensaje)));
}

async function cancelarCombinadaHandler(interaction, combinadaId, userId) {
    if (!(await soloSuyas(interaction, userId))) return;
    const r = cancelarCombinada.cancelar(userId, combinadaId);
    await interaction.update(edicionV2(buildMisJugadas(userId, "activas", r.mensaje)));
}

// misapuestas_cancelarsel_{userId}: la apuesta elegida para cancelar → pantalla de confirmación.
async function handleSelect(client, interaction) {
    const userId = interaction.customId.split("_")[2];
    if (!(await soloSuyas(interaction, userId))) return;
    await cancelarElegido(interaction, userId, interaction.values[0]);
}

module.exports = {
    buildMisJugadas,
    filaTrasApostar,
    lineaQuiniela,
    camposStatsApuestas,
    componentHandlers,
    handleButton,
    handleSelect,
    handleCashoutSelect,
};
