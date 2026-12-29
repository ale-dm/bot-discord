const { MessageFlags } = require("discord.js");
const marcadorExacto = require("../../systems/apuestas/marcador");
const formulario = require("../../systems/apuestas/formularioApuesta");
const { logInfo, logError } = require("../../core/logger");
const { DEPORTES, sincronizarPartidos } = require("../../services/oddsApi");
const { buildMisJugadas } = require("../../paneles/misJugadas");
const { pantallaLiga } = require("../../paneles/liga");
const { partidosDePagina, partidoPorMatch } = require("../../systems/apuestas/apostar");
const { pantallaPartido, modalApuesta, payloadApuestaRegistrada } = require("./partido");
const { pantallaListado, pantallaListadoVacia } = require("./listado");
const { edicionV2, pantallaError } = require("../../paneles/v2Comun");
const { importeElegido } = require("../../paneles/importes");
const { textoRechazo } = require("./rechazo");
const { asegurar } = require("../../systems/miembrosPresentes");
const { diferir, avisoPrivado } = require("../../discord/respuestas");

const log = { warn: (mensaje) => logError(mensaje) };

module.exports = {
    componentHandlers: [
        { types: ["stringSelect"], ids: ["apuestas_select_partido"], method: "handleSelectMenu", acl: "casino" },
        {
            types: ["button"],
            ids: ["ver_mis_apuestas"],
            prefixes: ["apuestas_", "apuesta_home_", "apuesta_draw_", "apuesta_away_", "apuesta_exacto_", "apuesta_mercado_"],
            method: "handleButton",
            acl: "casino",
        },
        { types: ["button"], ids: ["liga_ver"], method: "handleLiga", acl: "casino" },
        { types: ["stringSelect"], ids: ["liga_competicion"], method: "handleLiga", acl: "casino" },
        { types: ["modal"], prefixes: ["apuestas_modal_"], method: "handleModal", acl: "casino" },
    ],

    // Pestaña ⚽ Apuestas de /casino (antes el comando /apuestas). Desde un botón (página, competición,
    // pestaña) la respuesta sustituye al mensaje; desde /casino seccion:apuestas es una respuesta nueva.
    async run(client, interaction, page = 1, deporteForzado = null) {
        const deporteSeleccionado = deporteForzado || interaction.options?.getString?.("deporte") || "laliga";
        const deporte = DEPORTES[deporteSeleccionado];

        if (!deporte) {
            await interaction.reply({ content: "❌ Deporte no válido.", flags: MessageFlags.Ephemeral });
            return;
        }

        logInfo(`[APUESTAS] Usuario consultando ${deporte.name}, página ${page}`);

        // Se difiere antes de pedir los partidos a la Odds API (puede tardar hasta 15 s) para responder dentro de los 3 s.
        const porBoton = Boolean(deporteForzado && interaction.isButton?.());
        const metodo = porBoton ? "deferUpdate" : "deferReply";
        let diferido = false;
        if (typeof interaction.editReply === "function") {
            diferido = await diferir(interaction, metodo, undefined, { log, etiqueta: "la lista de apuestas" });
        }
        const avisar = (payload) => avisoPrivado(interaction, payload, { diferido, metodo, log });

        // 1. Obtener partidos y cuotas de la API. Si no hay, ya se ha avisado en privado.
        if (!(await hayPartidosEnLaApi(interaction, deporteSeleccionado, deporte, avisar))) return;

        const { partidos, offset, totalPartidos } = partidosDePagina(deporteSeleccionado, page);
        if (partidos.length === 0) {
            await avisar(pantallaListadoVacia(interaction, deporte, "No hay partidos disponibles para apostar ahora mismo."));
            return;
        }

        const payload = pantallaListado({
            interaction,
            deporte,
            deporteSeleccionado,
            partidos,
            page,
            offset,
            totalPartidos,
        });

        const edicion = porBoton ? edicionV2(payload) : payload;
        try {
            if (diferido) await interaction.editReply(edicion);
            else if (porBoton) await interaction.update(edicion);
            else await interaction.reply(payload);
        } catch (e) {
            log.warn(`No se pudo mostrar la lista de apuestas: ${e.message}`);
            await avisar("❌ No se pudo mostrar la lista de apuestas.");
        }
    },

    // Handler para el select menu
    // 🏅 Liga: la clasificación de la temporada (paneles/liga), desde el botón de ⚽ Apuestas; con el menú, la de una competición (#380).
    async handleLiga(client, interaction) {
        const elegida = interaction.values?.[0];
        const presentes = await asegurar(interaction.guild);
        return interaction.update(
            edicionV2(
                pantallaLiga(interaction.guildId, interaction.user.id, Date.now(), elegida === "general" ? null : elegida, presentes),
            ),
        );
    },

    async handleSelectMenu(client, interaction) {
        if (interaction.customId !== "apuestas_select_partido") return;

        const match_id = interaction.values[0];
        const partido = partidoPorMatch(match_id);
        if (!partido) {
            await interaction.reply({ content: "No se encontró el partido seleccionado.", flags: MessageFlags.Ephemeral });
            return;
        }
        await interaction.reply(pantallaPartido(partido));
    },

    // Handler para los botones de apuesta y paginación
    async handleButton(client, interaction) {
        // --- Botón para ver apuestas activas ---
        if (interaction.customId === "ver_mis_apuestas") {
            // En el mismo mensaje (antes abría uno nuevo): desde Mis jugadas se vuelve con "⚽ Apostar a partidos".
            await interaction.update(edicionV2(buildMisJugadas(interaction.user.id, "activas")));
            return;
        }

        // --- Paginación ---
        if (interaction.customId.startsWith("apuestas_pagina_")) {
            const parts = interaction.customId.replace("apuestas_pagina_", "").split("_");
            const deporte = parts[0];
            const page = parseInt(parts[1], 10) || 1;
            // Antes se pasaba una copia {...interaction}: la copia no tiene los métodos de la clase
            // (reply, update...) y el botón fallaba siempre con "interaction.reply is not a function".
            await this.run(client, interaction, page, deporte);
            return;
        }

        // --- Ficha de un partido desde la lista (botón Apostar de cada partido) ---
        if (interaction.customId.startsWith("apuestas_partido_")) {
            const matchId = interaction.customId.slice("apuestas_partido_".length);
            const partido = partidoPorMatch(matchId);
            if (!partido) {
                await avisoError(interaction, "❌ Error", "No se encontró el partido seleccionado.");
                return;
            }
            await interaction.reply(pantallaPartido(partido));
            return;
        }

        const boton = formulario.eleccionDeBoton(interaction.customId);
        if (!boton) return;
        const match = partidoPorMatch(boton.matchId);
        const cuota = formulario.cuotaDeBoton(boton.eleccion, match);
        if (!match || !cuota) {
            await avisoError(interaction, "❌ Error", "No se pudo encontrar el partido o la cuota.");
            return;
        }

        // Mostrar modal para pedir cantidad a apostar
        await interaction.showModal(modalApuesta(boton.eleccion, match));
    },

    // Handler para el modal de cantidad
    async handleModal(client, interaction) {
        if (!interaction.customId.startsWith("apuestas_modal_")) return;

        const parts = interaction.customId.split("_");
        let eleccion = parts[2];
        const match_id = parts.slice(3).join("_");
        const cantidad = importeElegido(interaction.fields);

        if (eleccion === "exacto") {
            const eleccionExacta = await eleccionMarcadorExacto(interaction);
            if (eleccionExacta === null) return;
            eleccion = eleccionExacta;
        }

        const apuesta = formulario.apostarAPartido({
            userId: interaction.user.id,
            guildId: interaction.guildId,
            matchId: match_id,
            eleccion,
            cantidad,
        });
        if (apuesta.motivo) {
            await avisarRechazo(interaction, apuesta, cantidad);
            return;
        }

        const { userId, match, cuota } = apuesta;
        logInfo(
            `[Apuestas] ${interaction.user.tag} (${userId}) apostó ${cantidad} a "${eleccion}" en ${match.home_team} vs ${match.away_team} (cuota ${cuota})`,
        );
        await interaction.reply(payloadApuestaRegistrada(apuesta));
    },
};

// Aviso de error en privado, con el mismo formato en todas las comprobaciones de la apuesta.
function avisoError(interaction, titulo, descripcion) {
    return interaction.reply(pantallaError(titulo, descripcion));
}

// 🎯 Marcador exacto (F-AP-10): los goles de cada equipo; la elección se guarda como "exacto_2-1". Null si los goles no
// son válidos (ya se ha avisado).
async function eleccionMarcadorExacto(interaction) {
    const eleccion = formulario.eleccionExacta(
        interaction.fields.getTextInputValue("goles_local"),
        interaction.fields.getTextInputValue("goles_visitante"),
    );
    if (eleccion === null) {
        await avisoError(interaction, "❌ Error", `Los goles tienen que ser números enteros de 0 a ${marcadorExacto.MAX_GOLES}.`);
    }
    return eleccion;
}

// El aviso de una apuesta que no se ha cobrado (y su log, si lo tiene). Los motivos los decide systems/apuestas y los textos, ./rechazo.
function avisarRechazo(interaction, rechazo, cantidad) {
    const { match, limite } = rechazo;
    if (rechazo.motivo === "cerrado") {
        // El formulario se puede abrir desde un mensaje antiguo: sin la comprobación se apostaba a partidos ya empezados.
        logInfo(
            `[Apuestas] Apuesta rechazada de ${interaction.user.tag}: ${match.home_team} vs ${match.away_team} ya empezó (${match.start_time}, ${match.estado})`,
        );
    }
    if (rechazo.motivo === "limite") {
        logInfo(`[Apuestas] Apuesta de ${interaction.user.tag} (${cantidad}) rechazada por los límites: ${limite}`);
    }
    const { titulo, descripcion } = textoRechazo(rechazo);
    return avisoError(interaction, titulo, descripcion);
}

// Pide a la API los partidos y cuotas del deporte. False si no hay ninguno o falla (ya se ha avisado en privado).
async function hayPartidosEnLaApi(interaction, deporteSeleccionado, deporte, avisar) {
    try {
        const data = await sincronizarPartidos(deporteSeleccionado);
        logInfo(`[APUESTAS] API devolvió ${data.length || 0} partidos para ${deporte.name}`);
        if (!Array.isArray(data) || data.length === 0) {
            await avisar(pantallaListadoVacia(interaction, deporte, `❌ No hay partidos disponibles para ${deporte.name} ahora mismo.`));
            return false;
        }
        return true;
    } catch (e) {
        logError(`[APUESTAS] Error consultando la Odds API para ${deporte.name}:`, e);
        await avisar(pantallaListadoVacia(interaction, deporte, "❌ No se pudo obtener la información de la API."));
        return false;
    }
}
