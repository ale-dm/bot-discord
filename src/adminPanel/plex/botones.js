// 🎬 Panel admin → Plex, botones (#1363): refrescar portada y trofeos, conexión, resincronizar, novedades, canales,
// historial, ranking semanal, gordos, idiomas y trofeos de admin (anime vive en anime.js). Las pantallas V2 están en
// vistaHome.js, vistaTrofeos.js y resenasVista.js; aquí siguen las mismas reglas, auditoría y customId de siempre.
const { MessageFlags } = require("discord.js");
const plexLinks = require("../../systems/plexLinks");
const plexHistorial = require("../../systems/plexHistorial");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexRankingSemanal = require("../../systems/plexRankingSemanal");
const achievements = require("../../systems/achievementsSystem");
const tautulliClient = require("../../services/tautulliClient");
const guildSettings = require("../../systems/guildSettings");
const adminAudit = require("../../systems/adminAudit");
const { simpleModal, modalConCampos } = require("../common");
const { responderPantallaAdmin } = require("../pantallaAdmin");
const {
    log,
    buildPlexHome,
    buildPlexVinculos,
    buildPlexCanales,
    buildPlexTrofeos,
    buildRolesGordos,
    buildDiagnosticoIdiomas,
    buildRankingSemanal,
    buildSelectorTrofeoBorrar,
} = require("./vistas");
const { COLOR_EXITO, COLOR_ERROR, COLOR_AVISO, gremioDe, pedirUsuario, pedirCanal, buildResultadoPlex } = require("./vistaComun");
const { asegurar } = require("../../systems/miembrosPresentes");

const resultado = (interaction, titulo, { detalle = "", color = COLOR_EXITO, volverId, volverEtiqueta } = {}) =>
    buildResultadoPlex({ titulo, detalle, color, gremio: gremioDe(interaction), volverId, volverEtiqueta });
const mostrarHome = (interaction, guildId) =>
    responderPantallaAdmin(interaction, () => buildPlexHome(guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
const mostrarVinculos = (interaction, guildId, pagina = 0) =>
    responderPantallaAdmin(interaction, () => buildPlexVinculos(guildId, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
const mostrarCanales = (interaction, guildId) =>
    responderPantallaAdmin(interaction, () => buildPlexCanales(guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
const mostrarTrofeos = (interaction, guildId, pagina = 0) =>
    responderPantallaAdmin(interaction, () => buildPlexTrofeos(guildId, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
const volverCanales = { volverId: "paneladmin_plex_canales", volverEtiqueta: "◀ Canales" };
const volverVinculos = { volverId: "paneladmin_plex_vinculos", volverEtiqueta: "◀ Vínculos" };
const volverTrofeos = { volverId: "paneladmin_plex_trofeos", volverEtiqueta: "◀ Trofeos" };
async function accionRanking(interaction, id, guildId) {
    await responderPantallaAdmin(
        interaction,
        async () => buildRankingSemanal(guildId, await asegurar(interaction.guild), { gremio: gremioDe(interaction) }),
        { edicion: false, efimero: true },
    );
    return true;
}
// Publica ya el de la semana pasada (y cuenta como el de esta semana: el lunes no se repite).
async function accionRankingPublicar(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
        const r = await plexRankingSemanal.publicar(interaction.guild);
        adminAudit.logAdminAction({
            guildId,
            actorId: interaction.user.id,
            action: "plex.ranking.publicar",
            details: { semana: r.semana.lunes, ok: r.ok },
        });
        await interaction.editReply(
            r.ok
                ? resultado(interaction, "✅ Ranking semanal publicado.", volverCanales)
                : resultado(interaction, "❌ No se pudo publicar el ranking semanal", {
                      detalle: r.motivo,
                      color: COLOR_ERROR,
                      ...volverCanales,
                  }),
        );
    } catch (e) {
        log.warn(`No se pudo publicar el ranking semanal de Plex: ${e.message}`);
        await interaction.editReply(
            resultado(interaction, "❌ No se pudo publicar el ranking semanal", {
                detalle: e.message,
                color: COLOR_ERROR,
                ...volverCanales,
            }),
        );
    }
    return true;
}
async function accionImportacion(interaction, id, guildId) {
    await interaction.showModal(
        simpleModal("paneladmin_plex_importacion_modal", "Monedas de la primera importación", [
            {
                id: "pct",
                label: "% de las monedas (0 = nada, 100 = todas)",
                placeholder: "50",
                value: String(achievements.porcentajeImportacion(guildId)),
                maxLength: 3,
            },
        ]),
    );
    return true;
}
async function accionGordos(interaction, id, guildId) {
    await responderPantallaAdmin(interaction, () => buildRolesGordos(guildId, { gremio: gremioDe(interaction) }), {
        edicion: false,
        efimero: true,
    });
    return true;
}
async function accionIdiomas(interaction, id, guildId) {
    await responderPantallaAdmin(interaction, () => buildDiagnosticoIdiomas(guildId, { gremio: gremioDe(interaction) }), {
        edicion: false,
        efimero: true,
    });
    return true;
}
async function accionTrofeoCrear(interaction) {
    await interaction.showModal(
        simpleModal("paneladmin_plex_trofeo_modal", "Nuevo trofeo de Plex", [
            { id: "nombre", label: "Nombre", placeholder: "Maratón Nolan", maxLength: 60 },
            { id: "condicion", label: "Condición", placeholder: "director:Christopher Nolan · genero:Terror 20", maxLength: 100 },
            { id: "recompensa", label: "Recompensa (monedas)", placeholder: "1000", maxLength: 7 },
            {
                id: "descripcion",
                label: "Descripción (opcional)",
                placeholder: "Se pone sola según la condición",
                required: false,
                maxLength: 200,
            },
            {
                id: "dificultad",
                label: "Dificultad: fácil, normal o gordo (opcional)",
                placeholder: "normal",
                required: false,
                maxLength: 20,
            },
        ]),
    );
    return true;
}
/** El menú de borrar trofeos de admin, por páginas de 25. La primera vez abre la pantalla; las páginas la actualizan. */
async function accionTrofeoBorrar(interaction, id, guildId, pagina = null) {
    const { admin } = plexTrofeos.resumen(guildId);
    if (!admin.length) {
        await responderPantallaAdmin(
            interaction,
            () =>
                resultado(interaction, "No hay trofeos de admin.", {
                    color: COLOR_AVISO,
                    volverId: "paneladmin_plex_trofeos",
                    volverEtiqueta: "◀ Trofeos",
                }),
            { edicion: true },
        );
        return true;
    }
    await responderPantallaAdmin(
        interaction,
        () => buildSelectorTrofeoBorrar(guildId, admin, pagina ?? 0, { gremio: gremioDe(interaction) }),
        { edicion: true },
    );
    return true;
}

// Copia ya lo nuevo del historial, pide más fichas de las que se piden cada 30 min y recalcula los logros de Plex.
async function accionHistorial(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const volver = id === "paneladmin_plex_historial_trofeos" ? volverTrofeos : {};
    try {
        const {
            historial: r,
            fichas,
            idiomas,
            logros,
        } = await plexHistorial.sincronizarYCalcular(interaction.guild || { id: guildId }, {
            boton: true,
        });
        const desbloqueados = logros.reduce((s, x) => s + x.desbloqueados.length, 0);
        log.info(`${interaction.user.tag} sincronizó el historial de Plex: ${r.nuevas} nuevas, ${desbloqueados} logros`);
        const lineas = [
            `**${r.nuevas.toLocaleString("es")}** reproducciones nuevas${r.primera ? " (primera importación)" : ""} · ` +
                `**${plexHistorial.estado(guildId).reproducciones.toLocaleString("es")}** guardadas.`,
            fichas
                ? `📚 Fichas: **${fichas.fichas.toLocaleString("es")}** pedidas ahora · **${fichas.pendientes.toLocaleString("es")}** pendientes.`
                : achievements.categoriaActiva(guildId, "plex")
                  ? "📚 Fichas: no se pudieron pedir (mira el log)."
                  : "📚 Fichas: no se piden con los logros de Plex desactivados (Config Global → Logros).",
            ...(idiomas
                ? [
                      `🗣️ Idiomas: **${idiomas.revisadas.toLocaleString("es")}** reproducciones revisadas ahora · ` +
                          `**${idiomas.pendientes.toLocaleString("es")}** pendientes.`,
                  ]
                : []),
            `🏅 Logros de Plex desbloqueados ahora: **${desbloqueados}** (${logros.length} vinculados).`,
        ];
        await interaction.editReply(resultado(interaction, "📼 Historial sincronizado", { detalle: lineas.join("\n"), ...volver }));
    } catch (e) {
        log.warn(`Error sincronizando el historial de Plex: ${e.message}`);
        await interaction.editReply(
            resultado(interaction, "❌ No se pudo sincronizar el historial", {
                detalle: e.message,
                color: COLOR_ERROR,
                ...volver,
            }),
        );
    }
    return true;
}

const accionLink = (interaction) =>
    pedirUsuario(
        interaction,
        "paneladmin_plex_link_select",
        "Selecciona el usuario de Discord",
        "¿A quién quieres vincular con Plex?",
        volverVinculos,
    );

const accionUnlink = (interaction) =>
    pedirUsuario(
        interaction,
        "paneladmin_plex_unlink_select",
        "Selecciona el usuario a desvincular",
        "¿A quién quieres desvincular de Plex?",
        volverVinculos,
    );

async function accionTest(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const result = await tautulliClient.testConnection(guildId);
    if (result.ok) {
        await interaction.editReply(resultado(interaction, `✅ Conexión con Tautulli correcta. ${result.userCount} usuarios visibles.`));
    } else {
        await interaction.editReply(
            resultado(interaction, "❌ No se pudo conectar con Tautulli", {
                detalle: result.error,
                color: COLOR_ERROR,
            }),
        );
    }
    return true;
}

async function accionResync(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let users;
    try {
        users = await tautulliClient.getUsers(guildId);
    } catch (e) {
        await interaction.editReply(
            resultado(interaction, "❌ No se pudo consultar Tautulli", {
                detalle: e.message,
                color: COLOR_ERROR,
                ...volverVinculos,
            }),
        );
        return true;
    }
    const { total, actualizados, noEncontrados } = plexLinks.relinkAll(guildId, users);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "plex.relink_all",
        details: { actualizados, noEncontrados },
    });
    const lineas = [`🔄 Revisados ${total} vínculos contra Tautulli (${users.length} usuarios).`];
    lineas.push(actualizados.length ? `✅ Actualizados: ${actualizados.join(", ")}` : "✅ Nada que actualizar, todo seguía correcto.");
    if (noEncontrados.length) lineas.push(`⚠️ No encontrados en Tautulli (revísalos a mano): ${noEncontrados.join(", ")}`);
    await interaction.editReply(resultado(interaction, lineas[0], { detalle: lineas.slice(1).join("\n"), ...volverVinculos }));
    return true;
}

const accionNovedadesChannel = (interaction) =>
    pedirCanal(
        interaction,
        "paneladmin_plex_novedades_channel_select",
        "Selecciona el canal de novedades",
        "¿En qué canal se anuncian las novedades de Plex?",
        volverCanales,
    );

async function accionNovedadesClear(interaction, id, guildId) {
    guildSettings.setSetting(guildId, "plex.novedades_channel_id", "");
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "plex.novedades.clear" });
    await responderPantallaAdmin(interaction, () => resultado(interaction, "✅ Novedades automáticas desactivadas.", volverCanales), {
        edicion: true,
    });
    return true;
}

const accionChannelAdd = (interaction) =>
    pedirCanal(
        interaction,
        "paneladmin_plex_channel_add_select",
        "Selecciona un canal donde permitir preguntar por Plex",
        "¿En qué canal se puede preguntar por Plex? (en cuanto añadas el primero, el resto de canales dejan de poder)",
        volverCanales,
    );

async function accionChannelRemove(interaction) {
    await interaction.showModal(
        modalConCampos("paneladmin_plex_channel_remove_modal", "Quitar canal permitido", [
            { id: "channel_id", label: "Canal a quitar", tipo: "canal" },
        ]),
    );
    return true;
}

async function accionChannelClear(interaction, id, guildId) {
    tautulliClient.clearAllowedChannels(guildId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "plex.channels.clear" });
    await responderPantallaAdmin(
        interaction,
        () => resultado(interaction, "✅ Sin restricción: se puede preguntar por Plex en cualquier canal.", volverCanales),
        { edicion: true },
    );
    return true;
}

module.exports = {
    mostrarHome,
    mostrarVinculos,
    mostrarCanales,
    mostrarTrofeos,
    accionRanking,
    accionRankingPublicar,
    accionImportacion,
    accionGordos,
    accionIdiomas,
    accionTrofeoCrear,
    accionTrofeoBorrar,
    accionHistorial,
    accionLink,
    accionUnlink,
    accionTest,
    accionResync,
    accionNovedadesChannel,
    accionNovedadesClear,
    accionChannelAdd,
    accionChannelRemove,
    accionChannelClear,
};
