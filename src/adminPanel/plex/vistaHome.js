// 🎬 Vistas V2 de la portada de Plex y su ranking semanal (#1363): cabecera dibujada, datos del servidor y los
// vínculos en filas paginadas, con un botón por acción; el ranking con su vista previa, el selector de canal y publicar.
const { ChannelSelectMenuBuilder, ChannelType, ButtonStyle } = require("discord.js");
const plexLinks = require("../../systems/plexLinks");
const plexHistorial = require("../../systems/plexHistorial");
const plexRankingSemanal = require("../../systems/plexRankingSemanal");
const tautulliClient = require("../../services/tautulliClient");
const guildSettings = require("../../systems/guildSettings");
const { pantallaAdmin, boton, fila, filaBotones, filaPaginasTexto, paginarFilasAdmin, textoFilaAdmin } = require("../pantallaAdmin");

const PAGINAS_PLEX_HOME = "paneladmin_plex_home_p_";
const MAX_VINCULADOS = 5;
const PRESUPUESTO_VINCULADOS = 1800;

const tituloVinculo = (l) => `<@${l.discordUserId}> → **${l.plexUsername || l.tautulliUserId}**`;
const costeVinculo = (l) => textoFilaAdmin({ titulo: tituloVinculo(l) }).length;
const OPCIONES_VINCULOS = { tamano: MAX_VINCULADOS, presupuesto: PRESUPUESTO_VINCULADOS, textoDe: costeVinculo };

function textoHome(guildId, links) {
    const { url } = tautulliClient.getConfig(guildId);
    const { novedades_channel_id, ranking_canal } = guildSettings.getSettings(guildId).plex;
    const allowedChannels = tautulliClient.getAllowedChannels(guildId);
    const canalesTexto = allowedChannels.length ? allowedChannels.map((c) => `<#${c.channelId}>`).join(", ") : "todos (sin restricción)";
    const historial = plexHistorial.estado(guildId);
    const vinculados = links.length ? "" : "\nNadie vinculado todavía.";
    return (
        `Servidor Tautulli: ${url || "no configurado"}\n` +
        `Canal de novedades: ${novedades_channel_id ? `<#${novedades_channel_id}>` : "desactivado"}\n` +
        `📣 Ranking semanal: ${ranking_canal ? `<#${ranking_canal}> (los lunes a las ${plexRankingSemanal.HORA}:00)` : "sin canal"}\n` +
        `Canales donde se puede preguntar por Plex: ${canalesTexto}\n` +
        `📼 Historial para los logros: **${historial.reproducciones.toLocaleString("es")}** reproducciones · ` +
        `${historial.ultimaSync ? `sincronizado <t:${Math.floor(historial.ultimaSync / 1000)}:R>` : "sin sincronizar todavía"} (cada 30 min)\n\n` +
        `**Vinculados (${links.length})**${vinculados}`
    );
}

function filasHome() {
    return [
        filaBotones(
            boton("paneladmin_plex_link", "➕ Vincular", ButtonStyle.Primary),
            boton("paneladmin_plex_unlink", "🗑️ Quitar", ButtonStyle.Danger),
            boton("paneladmin_plex_test", "🔌 Test conexión", ButtonStyle.Secondary),
            boton("paneladmin_plex_resync", "🔄 Resincronizar IDs", ButtonStyle.Secondary),
            boton("paneladmin_plex_trofeos", "🏆 Trofeos", ButtonStyle.Primary),
        ),
        filaBotones(
            boton("paneladmin_plex_novedades_channel", "📢 Canal novedades", ButtonStyle.Secondary),
            boton("paneladmin_plex_novedades_clear", "🚫 Desactivar novedades", ButtonStyle.Secondary),
            boton("paneladmin_plex_historial", "📼 Sincronizar historial", ButtonStyle.Primary),
            boton("paneladmin_plex_ranking", "📣 Ranking semanal", ButtonStyle.Secondary),
        ),
        filaBotones(
            boton("paneladmin_plex_channel_add", "📺 Permitir canal", ButtonStyle.Secondary),
            boton("paneladmin_plex_channel_remove", "➖ Quitar canal", ButtonStyle.Secondary),
            boton("paneladmin_plex_channel_clear", "🧹 Sin restricción", ButtonStyle.Danger),
            boton("paneladmin_plex_resenas", "⭐ Reseñas", ButtonStyle.Primary),
        ),
    ];
}

/** Pantalla V2 de 🎬 Plex / Tautulli: datos del servidor y vínculos en filas paginadas, con un botón por acción. */
function buildPlexHome(guildId, pagina = 0, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const links = plexLinks.getLinks(guildId);
    const pag = paginarFilasAdmin(links, pagina, OPCIONES_VINCULOS);
    const filas = filasHome();
    const paginas = filaPaginasTexto(PAGINAS_PLEX_HOME, pag);
    if (paginas) filas.push(paginas);
    filas.push(
        filaBotones(
            boton("paneladmin_plex_home", "🔄 Refrescar", ButtonStyle.Success),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    );
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🎬 Plex / Tautulli",
        tituloDibujo: "PLEX Y TAUTULLI",
        detalle: "Vínculos, novedades, ranking, canales y reseñas",
        gremio,
        sinDibujo,
        bloques: [aviso, textoHome(guildId, links)].filter(Boolean),
        elementos: pag.items.map((l) => fila({ titulo: tituloVinculo(l) })),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Pantalla V2 del 📣 ranking semanal: cómo queda, el canal del ranking y publicarlo ya. */
function buildRankingSemanal(guildId, presentes = null, { gremio = "", sinDibujo = false } = {}) {
    const semana = plexRankingSemanal.semanaAnterior();
    const { ranking_canal } = guildSettings.getSettings(guildId).plex;
    const vista = plexRankingSemanal.mensaje(plexRankingSemanal.ranking(guildId, semana, presentes), semana).content;
    const intro =
        `📣 El ranking de Plex se publica cada lunes a las ${plexRankingSemanal.HORA}:00 en ` +
        `${ranking_canal ? `<#${ranking_canal}>` : "**ningún canal** (elige uno abajo)"}. Así queda el de la semana pasada:`;
    const filas = [
        filaBotones(
            new ChannelSelectMenuBuilder()
                .setCustomId("paneladmin_plex_ranking_canal_select")
                .setPlaceholder("Canal del ranking semanal")
                .setMinValues(1)
                .setMaxValues(1)
                .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
        ),
        filaBotones(boton("paneladmin_plex_ranking_publicar", "📣 Publicar ahora en el canal", ButtonStyle.Primary, !ranking_canal)),
        filaBotones(boton("paneladmin_plex_home", "◀ Plex", ButtonStyle.Secondary)),
    ];
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 📣 Ranking semanal de Plex",
        tituloDibujo: "RANKING SEMANAL DE PLEX",
        detalle: "El de la semana pasada, canal y publicación",
        gremio,
        sinDibujo,
        bloques: [`${intro}\n\n${vista}`],
        filas,
        efimero: true,
    });
}

module.exports = {
    PAGINAS_PLEX_HOME,
    MAX_VINCULADOS,
    tituloVinculo,
    buildPlexHome,
    buildRankingSemanal,
};
