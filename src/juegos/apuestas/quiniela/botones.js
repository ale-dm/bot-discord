// Botones de la quiniela: refrescar, crear, apostar, elegir pronósticos, navegar, cancelar y confirmar.

const { ModalBuilder, MessageFlags } = require("discord.js");
const { filasImporte } = require("../../../paneles/importes");
const { efimero, diferir, avisoPrivado } = require("../../../discord/respuestas");
const { contenedor, edicionV2, texto, v2 } = require("../../../paneles/v2Comun");
const { createLogger } = require("../../../core/logger");
const servicio = require("./servicio");
const { DEPORTES } = require("../../../services/oddsApi");
const { esAdmin } = require("../../../core/permisos");
const {
    QUINIELA_LOCK_MINUTES,
    obtenerPartidosQuiniela,
    cuotasDeQuiniela,
    estaBloqueadoPorTiempo,
    crearQuiniela,
} = require("../../../systems/apuestas/quinielas");
const { sugerirPronosticos } = require("../../../systems/apuestas/quinielaReglas");
const {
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
} = require("./editor");
const vista = require("./vista");

// Botones de la quiniela, en orden: el primero cuyo prefijo encaja se atiende (ver handleButton de module.exports).
async function botonRefrescar(client, interaction, customId) {
    const deporteSeleccionado = customId.replace("quiniela_refrescar_", "");
    // Antes se pasaba una copia {...interaction}, que no tiene reply/update (son de la clase):
    // el botón fallaba siempre.
    await vista.mostrar(interaction, deporteSeleccionado);
}

const creando = new Set();
const log = createLogger("Quiniela");

async function botonCrear(client, interaction, customId) {
    const isAdmin = esAdmin(interaction);
    if (!isAdmin) {
        await interaction.reply({ content: "❌ Solo administradores pueden crear quinielas.", flags: MessageFlags.Ephemeral });
        return;
    }
    const deporte = customId.replace("quiniela_crear_", "");
    if (creando.has(deporte)) {
        await interaction.reply({ content: "⏳ Ya se está creando la quiniela de esta competición.", flags: MessageFlags.Ephemeral });
        return;
    }
    creando.add(deporte);
    let diferido = false;
    let resultado = null;
    try {
        diferido = await diferir(
            interaction,
            "deferReply",
            { flags: MessageFlags.Ephemeral },
            { log, etiqueta: "la creación de la quiniela" },
        );
        resultado = await crearQuiniela(deporte, interaction.user.id);
        if (diferido) await interaction.editReply(resultado.mensaje);
        else await interaction.reply({ content: resultado.mensaje, flags: MessageFlags.Ephemeral });
    } catch (e) {
        log.warn(`No se pudo crear la quiniela de ${deporte}: ${e.message}`);
        await avisoPrivado(interaction, resultado?.mensaje || "❌ No se pudo crear la quiniela.", {
            diferido,
            metodo: "deferReply",
            log,
        });
    } finally {
        creando.delete(deporte);
    }
}

async function botonApostar(client, interaction, customId, userId) {
    const quinielaId = parseInt(customId.replace("quiniela_apostar_", ""), 10);
    const quiniela = servicio.quinielaAbierta(quinielaId);
    if (!quiniela) {
        await interaction.reply({ content: "❌ La quiniela ya no está disponible.", flags: MessageFlags.Ephemeral });
        return;
    }

    const yaAposto = servicio.yaAposto(quinielaId, userId);
    if (yaAposto) {
        await interaction.reply({ content: "⚠️ Ya has enviado una apuesta para esta quiniela.", flags: MessageFlags.Ephemeral });
        return;
    }

    // Si hay una sesión en marcha o un borrador guardado (#384), se sigue por ahí; si no, una vacía.
    const partidos = obtenerPartidosQuiniela(quinielaId);
    const sesion = obtenerSesion(userId, quinielaId) ?? nuevaSesion(partidos);
    sesionesQuiniela.set(getSesionKey(userId, quinielaId), sesion);

    const deporte = DEPORTES[quiniela.deporte] || DEPORTES.laliga;
    await interaction.reply(efimero(renderQuinielaEditor(quiniela, deporte, partidos, sesion)));
}

// Sesión y quiniela abierta de quien pulsa, o null si ya no valen (ya se ha avisado).
async function sesionYQuinielaAbierta(interaction, userId, quinielaId) {
    const sesion = obtenerSesion(userId, quinielaId);
    const quiniela = servicio.quinielaAbierta(quinielaId);
    if (!sesion || !quiniela) {
        await interaction.reply({
            content: "❌ Sesión no válida o expirada. Pulsa de nuevo en Apostar quiniela.",
            flags: MessageFlags.Ephemeral,
        });
        return null;
    }
    return { sesion, quiniela };
}

async function botonPick(client, interaction, customId, userId) {
    const parts = customId.split("_");
    const quinielaId = parseInt(parts[2], 10);
    const pick = parts[3];
    const abierta = await sesionYQuinielaAbierta(interaction, userId, quinielaId);
    if (!abierta) return;
    const { sesion, quiniela } = abierta;
    // Los botones nuevos llevan el índice desde el que se pulsaron: un doble clic desde el mismo mensaje no rellena el siguiente.
    if (parts[4] !== undefined && Number(parts[4]) !== sesion.currentIndex) {
        const partidos = obtenerPartidosQuiniela(quinielaId);
        return refrescarEditor(interaction, quiniela, quinielaId, partidos, sesion);
    }

    const partidos = obtenerPartidosQuiniela(quinielaId);
    const actual = partidos[sesion.currentIndex];
    if (!actual) {
        await interaction.reply({ content: "❌ Partido no válido en la quiniela.", flags: MessageFlags.Ephemeral });
        return;
    }

    if (estaBloqueadoPorTiempo(actual.start_time)) {
        await interaction.reply({
            content: `🔒 Ese partido está bloqueado porque faltan menos de ${QUINIELA_LOCK_MINUTES} minutos para empezar.`,
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    sesion.pronosticos[sesion.currentIndex] = pick;
    guardarBorrador(userId, quinielaId, sesion);
    if (sesion.currentIndex < partidos.length - 1) sesion.currentIndex += 1;
    sesion.currentStartTime = partidos[sesion.currentIndex]?.start_time;

    await refrescarEditor(interaction, quiniela, quinielaId, partidos, sesion);
}

// Ir al partido anterior o siguiente, o quitar el pronóstico del partido actual.
async function botonNavegar(client, interaction, customId, userId) {
    const partes = customId.split("_");
    const quinielaId = parseInt(partes[2], 10);
    const abierta = await sesionYQuinielaAbierta(interaction, userId, quinielaId);
    if (!abierta) return;
    const { sesion, quiniela } = abierta;
    if (/^\d+$/.test(partes[3] ?? "") && Number(partes[3]) !== sesion.currentIndex) {
        const partidos = obtenerPartidosQuiniela(quinielaId);
        return refrescarEditor(interaction, quiniela, quinielaId, partidos, sesion);
    }

    const partidos = obtenerPartidosQuiniela(quinielaId);
    if (customId.startsWith("quiniela_prev_")) sesion.currentIndex = Math.max(0, sesion.currentIndex - 1);
    else if (customId.startsWith("quiniela_next_")) sesion.currentIndex = Math.min(partidos.length - 1, sesion.currentIndex + 1);
    else {
        sesion.pronosticos[sesion.currentIndex] = null;
        guardarBorrador(userId, quinielaId, sesion);
    }
    sesion.recuperado = false;
    sesion.currentStartTime = partidos[sesion.currentIndex]?.start_time;

    await refrescarEditor(interaction, quiniela, quinielaId, partidos, sesion);
}

async function botonCancelar(client, interaction, customId, userId) {
    const quinielaId = parseInt(customId.replace("quiniela_cancelar_", ""), 10);
    descartarSesion(userId, quinielaId);
    const c = contenedor(0xe74c3c);
    c.addTextDisplayComponents(
        texto("## ❌ Apuesta cancelada\n\nSe canceló tu sesión de quiniela. Puedes empezar de nuevo cuando quieras."),
    );
    await interaction.update(edicionV2(v2(c)));
}

// 🎯 Rellenar favoritos (#366): los partidos sin pronóstico se rellenan con el favorito según la cuota; los que ya elegiste no cambian
// y se puede retocar cualquiera después.
async function botonSugerir(client, interaction, customId, userId) {
    const quinielaId = parseInt(customId.replace("quiniela_sugerir_", ""), 10);
    const abierta = await sesionYQuinielaAbierta(interaction, userId, quinielaId);
    if (!abierta) return;
    const { sesion, quiniela } = abierta;

    const partidos = obtenerPartidosQuiniela(quinielaId);
    const cuotas = cuotasDeQuiniela(quinielaId);
    const { pronosticos, rellenados } = sugerirPronosticos(
        partidos.map((p, i) => ({ ...p, ...cuotas[i] })),
        sesion.pronosticos,
    );
    if (!rellenados) {
        await interaction.reply({
            content: "🎯 No hay partidos sin pronóstico a los que sugerir uno (o no tienen cuotas, o ya están bloqueados).",
            flags: MessageFlags.Ephemeral,
        });
        return;
    }
    sesion.pronosticos = pronosticos;
    guardarBorrador(userId, quinielaId, sesion);
    await refrescarEditor(interaction, quiniela, quinielaId, partidos, sesion);
}

// Con todos los partidos pronosticados, pide la cantidad en un formulario.
async function botonConfirmar(client, interaction, customId, userId) {
    const quinielaId = parseInt(customId.replace("quiniela_confirmar_", ""), 10);
    const sesion = obtenerSesion(userId, quinielaId);
    if (!sesion || !sesion.pronosticos.every(Boolean)) {
        await interaction.reply({ content: "❌ Completa todos los partidos antes de confirmar.", flags: MessageFlags.Ephemeral });
        return;
    }

    const modal = new ModalBuilder().setCustomId(`quiniela_modal_confirmar_${quinielaId}`).setTitle("Confirmar apuesta quiniela");

    modal.addComponents(
        ...filasImporte({
            textoEtiqueta: `Otra cantidad (${MIN_BET_AMOUNT}-${MAX_BET_AMOUNT})`,
            placeholder: "Ejemplo: 100",
        }),
    );
    await interaction.showModal(modal);
}

const ACCIONES_BOTON_QUINIELA = [
    [(id) => id.startsWith("quiniela_refrescar_"), botonRefrescar],
    [(id) => id.startsWith("quiniela_crear_"), botonCrear],
    [(id) => id.startsWith("quiniela_apostar_"), botonApostar],
    [(id) => id.startsWith("quiniela_pick_"), botonPick],
    [(id) => id.startsWith("quiniela_prev_") || id.startsWith("quiniela_next_") || id.startsWith("quiniela_clear_"), botonNavegar],
    [(id) => id.startsWith("quiniela_sugerir_"), botonSugerir],
    [(id) => id.startsWith("quiniela_cancelar_"), botonCancelar],
    [(id) => id.startsWith("quiniela_confirmar_"), botonConfirmar],
];

module.exports = {
    botonRefrescar,
    botonCrear,
    botonApostar,
    sesionYQuinielaAbierta,
    botonPick,
    botonNavegar,
    botonSugerir,
    botonCancelar,
    botonConfirmar,
    ACCIONES_BOTON_QUINIELA,
};
