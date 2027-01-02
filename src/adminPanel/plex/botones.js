// 🎬 Panel admin → Plex, botones (#1363): refrescar portada y trofeos, conexión, resincronizar, novedades, canales,
// historial, ranking semanal, gordos, idiomas, trofeos de admin y anime. Las pantallas V2 están en vistaHome.js,
// vistaTrofeos.js y resenasVista.js; aquí siguen las mismas reglas, auditoría y customId de siempre.
const { ActionRowBuilder, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const plexLinks = require("../../systems/plexLinks");
const plexHistorial = require("../../systems/plexHistorial");
const plexFichas = require("../../systems/plexFichas");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexRankingSemanal = require("../../systems/plexRankingSemanal");
const achievements = require("../../systems/achievementsSystem");
const tautulliClient = require("../../services/tautulliClient");
const guildSettings = require("../../systems/guildSettings");
const adminAudit = require("../../systems/adminAudit");
const { simpleModal, modalConCampos } = require("../common");
const { paginaDeId } = require("../../paneles/menuPaginado");
const { responderPantallaAdmin } = require("../pantallaAdmin");
const {
    log,
    PAGINAS_PLEX_HOME,
    PAGINAS_PLEX_TROFEOS,
    buildPlexHome,
    buildPlexTrofeos,
    buildRolesGordos,
    buildDiagnosticoIdiomas,
    buildRankingSemanal,
    buildSelectorTrofeoBorrar,
} = require("./vistas");
const { COLOR_EXITO, COLOR_ERROR, COLOR_AVISO, gremioDe, pedirUsuario, pedirCanal, buildResultadoPlex } = require("./vistaComun");
const resenas = require("./resenas");
const { asegurar } = require("../../systems/miembrosPresentes");

const resultado = (interaction, titulo, { detalle = "", color = COLOR_EXITO, volverId, volverEtiqueta } = {}) =>
    buildResultadoPlex({ titulo, detalle, color, gremio: gremioDe(interaction), volverId, volverEtiqueta });
const mostrarHome = (interaction, guildId, pagina = 0) =>
    responderPantallaAdmin(interaction, () => buildPlexHome(guildId, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
const mostrarTrofeos = (interaction, guildId, pagina = 0) =>
    responderPantallaAdmin(interaction, () => buildPlexTrofeos(guildId, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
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
            resultado(interaction, r.ok ? "✅ Ranking semanal publicado." : `❌ ${r.motivo}`, {
                color: r.ok ? COLOR_EXITO : COLOR_ERROR,
            }),
        );
    } catch (e) {
        log.warn(`No se pudo publicar el ranking semanal de Plex: ${e.message}`);
        await interaction.editReply(resultado(interaction, `❌ No se pudo publicar: ${e.message}`, { color: COLOR_ERROR }));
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

async function accionAnime(interaction, id, guildId) {
    let libs;
    try {
        libs = (await plexFichas.bibliotecas(guildId)).filter((l) => l.tipo === "movie" || l.tipo === "show");
    } catch (e) {
        await responderPantallaAdmin(
            interaction,
            () =>
                resultado(interaction, `❌ No se pudo consultar Tautulli: ${e.message}`, {
                    color: COLOR_ERROR,
                    volverId: "paneladmin_plex_trofeos",
                    volverEtiqueta: "◀ Trofeos",
                }),
            { edicion: true },
        );
        return true;
    }
    const cfg = plexFichas.configAnime(guildId);
    const opciones = [
        {
            label: "🤖 Automático",
            description: "Las que tienen «anime» en el nombre y el género Anime",
            value: "auto",
            default: cfg.auto,
        },
        ...libs.slice(0, 24).map((l) => ({
            label: l.nombre.slice(0, 100) || l.id,
            description: `${l.tipo === "movie" ? "Películas" : "Series"} · ${l.items.toLocaleString("es")}`,
            value: l.id,
            default: !cfg.auto && cfg.ids.has(l.id),
        })),
    ];
    const menu = new StringSelectMenuBuilder()
        .setCustomId("paneladmin_plex_anime_select")
        .setPlaceholder("Bibliotecas que son anime")
        .setMinValues(1)
        .setMaxValues(opciones.length)
        .addOptions(opciones);
    await interaction.reply({
        content:
            "¿Qué bibliotecas son de anime (series y películas)? Con 🤖 Automático, las que tienen «anime» en el nombre." +
            (libs.length > 24
                ? `\n⚠️ Solo caben 24 de tus ${libs.length} bibliotecas en el menú; las demás no se pueden marcar desde aquí.`
                : ""),
        components: [new ActionRowBuilder().addComponents(menu)],
        flags: MessageFlags.Ephemeral,
    });
    return true;
}

// Copia ya lo nuevo del historial, pide más fichas de las que se piden cada 30 min y recalcula los logros de Plex.
async function accionHistorial(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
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
        await interaction.editReply(resultado(interaction, "📼 Historial sincronizado", { detalle: lineas.join("\n") }));
    } catch (e) {
        log.warn(`Error sincronizando el historial de Plex: ${e.message}`);
        await interaction.editReply(resultado(interaction, `❌ No se pudo sincronizar: ${e.message}`, { color: COLOR_ERROR }));
    }
    return true;
}

const accionLink = (interaction) =>
    pedirUsuario(interaction, "paneladmin_plex_link_select", "Selecciona el usuario de Discord", "¿A quién quieres vincular con Plex?");

const accionUnlink = (interaction) =>
    pedirUsuario(
        interaction,
        "paneladmin_plex_unlink_select",
        "Selecciona el usuario a desvincular",
        "¿A quién quieres desvincular de Plex?",
    );

async function accionTest(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const result = await tautulliClient.testConnection(guildId);
    if (result.ok) {
        await interaction.editReply(resultado(interaction, `✅ Conexión con Tautulli correcta. ${result.userCount} usuarios visibles.`));
    } else {
        await interaction.editReply(resultado(interaction, `❌ No se pudo conectar con Tautulli: ${result.error}`, { color: COLOR_ERROR }));
    }
    return true;
}

async function accionResync(interaction, id, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let users;
    try {
        users = await tautulliClient.getUsers(guildId);
    } catch (e) {
        await interaction.editReply(resultado(interaction, `❌ No se pudo consultar Tautulli: ${e.message}`, { color: COLOR_ERROR }));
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
    await interaction.editReply(resultado(interaction, lineas[0], { detalle: lineas.slice(1).join("\n") }));
    return true;
}

const accionNovedadesChannel = (interaction) =>
    pedirCanal(
        interaction,
        "paneladmin_plex_novedades_channel_select",
        "Selecciona el canal de novedades",
        "¿En qué canal se anuncian las novedades de Plex?",
    );

async function accionNovedadesClear(interaction, id, guildId) {
    guildSettings.setSetting(guildId, "plex.novedades_channel_id", "");
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "plex.novedades.clear" });
    await responderPantallaAdmin(interaction, () => resultado(interaction, "✅ Novedades automáticas desactivadas."), {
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
        () => resultado(interaction, "✅ Sin restricción: se puede preguntar por Plex en cualquier canal."),
        { edicion: true },
    );
    return true;
}

const ACCIONES_BOTON = new Map([
    [
        "paneladmin_plex_home",
        async (i, id, guildId) => {
            await mostrarHome(i, guildId);
            return true;
        },
    ],
    ["paneladmin_plex_ranking", accionRanking],
    ["paneladmin_plex_ranking_publicar", accionRankingPublicar],
    [
        "paneladmin_plex_trofeos",
        async (i, id, guildId) => {
            await mostrarTrofeos(i, guildId);
            return true;
        },
    ],
    ["paneladmin_plex_importacion", accionImportacion],
    ["paneladmin_plex_gordos", accionGordos],
    ["paneladmin_plex_idiomas", accionIdiomas],
    ["paneladmin_plex_trofeo_crear", accionTrofeoCrear],
    ["paneladmin_plex_trofeo_borrar", accionTrofeoBorrar],
    ["paneladmin_plex_anime", accionAnime],
    ["paneladmin_plex_historial", accionHistorial],
    ["paneladmin_plex_link", accionLink],
    ["paneladmin_plex_unlink", accionUnlink],
    ["paneladmin_plex_test", accionTest],
    ["paneladmin_plex_resync", accionResync],
    ["paneladmin_plex_novedades_channel", accionNovedadesChannel],
    ["paneladmin_plex_novedades_clear", accionNovedadesClear],
    ["paneladmin_plex_channel_add", accionChannelAdd],
    ["paneladmin_plex_channel_remove", accionChannelRemove],
    ["paneladmin_plex_channel_clear", accionChannelClear],
]);

async function handlePlexButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    if (id.startsWith(resenas.PREFIJO)) return resenas.handleResenasButton(interaction);
    const accion = ACCIONES_BOTON.get(id);
    if (accion) return accion(interaction, id, guildId);
    const pagina = paginaDeId("paneladmin_plex_trofeo_borrar_p_", id);
    if (pagina !== null) return accionTrofeoBorrar(interaction, id, guildId, pagina);
    const paginaHome = paginaDeId(PAGINAS_PLEX_HOME, id);
    if (paginaHome !== null) {
        await mostrarHome(interaction, guildId, paginaHome);
        return true;
    }
    const paginaTrofeos = paginaDeId(PAGINAS_PLEX_TROFEOS, id);
    if (paginaTrofeos !== null) {
        await mostrarTrofeos(interaction, guildId, paginaTrofeos);
        return true;
    }
    return false;
}

module.exports = { handlePlexButton };
