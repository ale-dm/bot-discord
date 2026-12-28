// Editor de la quiniela (#1011): la sesión de pronósticos de cada persona y la pantalla V2 en texto ordenado, con los
// partidos, el elegido y sus botones 1 / X / 2 justo debajo.

const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { DEPORTES } = require("../../../services/oddsApi");
const { QUINIELA_LOCK_MINUTES, obtenerPartidosQuiniela, estaBloqueadoPorTiempo } = require("../../../systems/apuestas/quinielas");
const borrador = require("../../../systems/apuestas/borradorQuiniela");

const { MAX_BET_AMOUNT, MIN_BET_AMOUNT } = require("../../../systems/apuestas/quinielaReglas");
const { COLOR_QUINIELA, contenedor, edicionV2, recortar, separador, texto, v2 } = require("../../../paneles/v2Comun");
const sesionesQuiniela = new Map();

function getSesionKey(userId, quinielaId) {
    return `${userId}:${quinielaId}`;
}

/** Una sesión de edición para esta quiniela: con los pronósticos del borrador (`pronosticos`) o vacía. Empieza en el primer partido sin pronóstico. */
function nuevaSesion(partidos, pronosticos = null) {
    const lista = pronosticos || new Array(partidos.length).fill(null);
    const primero = Math.max(
        0,
        lista.findIndex((p) => !p),
    );
    return {
        currentIndex: primero,
        pronosticos: lista,
        currentStartTime: partidos[primero]?.start_time,
        createdAt: Date.now(),
        recuperado: Boolean(pronosticos),
    };
}

/**
 * La sesión de edición de una persona: la de memoria o, si no hay (el bot se reinició), la que sale de su borrador (#384). null si
 * no hay ninguna de las dos.
 */
function obtenerSesion(userId, quinielaId) {
    const clave = getSesionKey(userId, quinielaId);
    if (sesionesQuiniela.has(clave)) return sesionesQuiniela.get(clave);
    const partidos = obtenerPartidosQuiniela(quinielaId);
    const guardado = borrador.cargar(userId, quinielaId, partidos.length);
    if (!guardado) return null;
    const sesion = nuevaSesion(partidos, guardado);
    sesionesQuiniela.set(clave, sesion);
    return sesion;
}

/** Guarda en la base de datos los pronósticos de la sesión (el borrador, #384). */
function guardarBorrador(userId, quinielaId, sesion) {
    sesion.recuperado = false;
    borrador.guardar(userId, quinielaId, sesion.pronosticos);
}

/** Cierra la sesión de edición y borra el borrador (al apostar o cancelar). */
function descartarSesion(userId, quinielaId) {
    sesionesQuiniela.delete(getSesionKey(userId, quinielaId));
    borrador.borrar(userId, quinielaId);
}

// Repinta el editor de la quiniela con la pantalla del partido actual.
async function refrescarEditor(interaction, quiniela, quinielaId, partidos, sesion) {
    const deporte = DEPORTES[quiniela.deporte] || DEPORTES.laliga;
    await interaction.update(edicionV2(renderQuinielaEditor(quiniela, deporte, partidos, sesion)));
}

function textoListaEditor(partidos, sesion) {
    return partidos.map((p, idx) => {
        const marca = idx === sesion.currentIndex ? "▶" : "•";
        const pick = sesion.pronosticos[idx] || "-";
        return `${marca} ${p.orden}. ${recortar(p.home_team, 50)} vs ${recortar(p.away_team, 50)}  [${pick}]`;
    });
}

function textoSeleccionado(actual, sesion, total) {
    const actualHora = new Date(actual.start_time).toLocaleString("es-ES");
    const bloqueado = estaBloqueadoPorTiempo(actual.start_time);
    const progreso = sesion.pronosticos.filter(Boolean).length;
    return (
        `**Seleccionado:** ${actual.orden}. ${recortar(actual.home_team, 50)} vs ${recortar(actual.away_team, 50)}\n` +
        `**Hora:** ${actualHora}\n` +
        `**Estado:** ${bloqueado ? `🔒 Bloqueado (faltan < ${QUINIELA_LOCK_MINUTES} min)` : "🟢 Abierto"}\n` +
        `**Progreso:** ${progreso}/${total} | Cadena: \`${sesion.pronosticos.map((p) => p || "-").join("")}\``
    );
}

/** La pantalla del editor en V2 (sin flags de privado: cada llamada decide si es respuesta privada o edición). */
function renderQuinielaEditor(quiniela, deporte, partidos, sesion) {
    const c = contenedor(COLOR_QUINIELA);
    c.addTextDisplayComponents(texto(`## 🧾 ${quiniela.jornada} — ${deporte.name}`));
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(
        texto(
            "Selecciona los pronósticos uno a uno con los botones **1 / X / 2**, o rellena los que falten con los favoritos." +
                (sesion.recuperado ? "\n📝 Se ha recuperado tu borrador: tus pronósticos se guardan mientras eliges." : ""),
        ),
    );
    c.addSeparatorComponents(separador());
    textoListaEditor(partidos, sesion).forEach((linea, i) => {
        if (i > 0) c.addSeparatorComponents(separador());
        c.addTextDisplayComponents(texto(linea));
    });
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(texto(textoSeleccionado(partidos[sesion.currentIndex], sesion, partidos.length)));
    for (const filaBotones of renderQuinielaEditorRows(quiniela.id, sesion, partidos.length)) {
        c.addActionRowComponents(filaBotones);
    }
    return v2(c);
}

function renderQuinielaEditorRows(quinielaId, sesion, totalPartidos) {
    const completa = sesion.pronosticos.every(Boolean);
    const selectedLocked = sesion.currentStartTime ? estaBloqueadoPorTiempo(sesion.currentStartTime) : false;

    const indice = sesion.currentIndex;
    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`quiniela_pick_${quinielaId}_1_${indice}`)
            .setLabel("1")
            .setStyle(ButtonStyle.Success)
            .setDisabled(selectedLocked),
        new ButtonBuilder()
            .setCustomId(`quiniela_pick_${quinielaId}_X_${indice}`)
            .setLabel("X")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(selectedLocked),
        new ButtonBuilder()
            .setCustomId(`quiniela_pick_${quinielaId}_2_${indice}`)
            .setLabel("2")
            .setStyle(ButtonStyle.Danger)
            .setDisabled(selectedLocked),
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`quiniela_prev_${quinielaId}_${indice}`)
            .setLabel("⬅️ Anterior")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(sesion.currentIndex === 0),
        new ButtonBuilder()
            .setCustomId(`quiniela_next_${quinielaId}_${indice}`)
            .setLabel("Siguiente ➡️")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(sesion.currentIndex >= totalPartidos - 1),
        new ButtonBuilder().setCustomId(`quiniela_clear_${quinielaId}`).setLabel("🧹 Limpiar").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`quiniela_sugerir_${quinielaId}`).setLabel("🎯 Rellenar favoritos").setStyle(ButtonStyle.Primary),
    );

    const row3 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`quiniela_confirmar_${quinielaId}`)
            .setLabel("✅ Confirmar pronósticos")
            .setStyle(ButtonStyle.Success)
            .setDisabled(!completa),
        new ButtonBuilder().setCustomId(`quiniela_cancelar_${quinielaId}`).setLabel("❌ Cancelar").setStyle(ButtonStyle.Danger),
    );

    return [row1, row2, row3];
}

module.exports = {
    MAX_BET_AMOUNT,
    MIN_BET_AMOUNT,
    sesionesQuiniela,
    getSesionKey,
    nuevaSesion,
    obtenerSesion,
    guardarBorrador,
    descartarSesion,
    refrescarEditor,
    renderQuinielaEditor,
    renderQuinielaEditorRows,
};
