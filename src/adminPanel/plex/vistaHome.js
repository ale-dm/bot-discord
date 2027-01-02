// 🎬 Vistas V2 de la portada de Plex y sus subpantallas (#1363): portada por filas con su estado y un botón, vínculos
// paginados, canales (novedades, ranking y dónde preguntar) y el ranking semanal con su vista previa y publicación.
const { ChannelSelectMenuBuilder, ChannelType, ButtonStyle } = require("discord.js");
const plexLinks = require("../../systems/plexLinks");
const plexHistorial = require("../../systems/plexHistorial");
const plexRankingSemanal = require("../../systems/plexRankingSemanal");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexResenas = require("../../systems/plexResenas");
const tautulliClient = require("../../services/tautulliClient");
const guildSettings = require("../../systems/guildSettings");
const { pantallaAdmin, boton, fila, filaTexto, filaBotones, filaPaginasTexto, paginarFilasAdmin } = require("../pantallaAdmin");

const PAGINAS_PLEX_HOME = "paneladmin_plex_home_p_";
const MAX_VINCULADOS = 5;
const PRESUPUESTO_VINCULADOS = 1800;

const tituloVinculo = (l) => `<@${l.discordUserId}> → **${l.plexUsername || l.tautulliUserId}**`;
const costeVinculo = (l) => tituloVinculo(l).length;
const OPCIONES_VINCULOS = { tamano: MAX_VINCULADOS, presupuesto: PRESUPUESTO_VINCULADOS, textoDe: costeVinculo };

const textoCanalesPermitidos = (allowedChannels) =>
    allowedChannels.length ? allowedChannels.map((c) => `<#${c.channelId}>`).join(", ") : "todos (sin restricción)";

function lineasCanales(guildId) {
    const { novedades_channel_id, ranking_canal } = guildSettings.getSettings(guildId).plex;
    const canalesTexto = textoCanalesPermitidos(tautulliClient.getAllowedChannels(guildId));
    return [
        `Canal de novedades: ${novedades_channel_id ? `<#${novedades_channel_id}>` : "desactivado"}`,
        `📣 Ranking semanal: ${ranking_canal ? `<#${ranking_canal}> (los lunes a las ${plexRankingSemanal.HORA}:00)` : "sin canal"}`,
        `Canales donde se puede preguntar por Plex: ${canalesTexto}`,
    ];
}

function filaConexion(guildId) {
    const { url } = tautulliClient.getConfig(guildId);
    return fila({
        titulo: "🔌 Conexión",
        resumen: `Servidor Tautulli: ${url || "no configurado"}`,
        boton: boton("paneladmin_plex_test", "🔌 Test conexión", ButtonStyle.Secondary),
    });
}

function filaVinculos(guildId) {
    const links = plexLinks.getLinks(guildId);
    return fila({
        titulo: "🔗 Vínculos",
        resumen: `**Vinculados (${links.length})**${links.length ? "" : " · Nadie vinculado todavía."}`,
        boton: boton("paneladmin_plex_vinculos", "Abrir ▸", ButtonStyle.Primary),
    });
}

function filaCanales(guildId) {
    return fila({
        titulo: "📢 Canales",
        resumen: lineasCanales(guildId),
        boton: boton("paneladmin_plex_canales", "Abrir ▸", ButtonStyle.Primary),
    });
}

function filaHistorial(guildId) {
    const historial = plexHistorial.estado(guildId);
    const sync = historial.ultimaSync ? `sincronizado <t:${Math.floor(historial.ultimaSync / 1000)}:R>` : "sin sincronizar todavía";
    return fila({
        titulo: "📼 Historial para los logros",
        resumen: `**${historial.reproducciones.toLocaleString("es")}** reproducciones · ${sync} (cada 30 min)`,
        boton: boton("paneladmin_plex_historial", "📼 Sincronizar", ButtonStyle.Primary),
    });
}

function filaTrofeos(guildId) {
    const { porTipo, admin } = plexTrofeos.resumen(guildId);
    const total = Object.values(porTipo).reduce((s, n) => s + n, 0);
    return fila({
        titulo: "🏆 Trofeos",
        resumen: `**${total}** trofeos creados · **${admin.length}** de admin`,
        boton: boton("paneladmin_plex_trofeos", "Abrir ▸", ButtonStyle.Primary),
    });
}

function filaResenas(guildId) {
    const { plex } = guildSettings.getSettings(guildId);
    const activo = Boolean(plex.resenas_activo);
    const cuenta = plexResenas.resumenAdmin(guildId);
    const pendientes = cuenta.pendientes ? ` · **${cuenta.pendientes}** avisos esperando respuesta` : "";
    return fila({
        titulo: "⭐ Reseñas",
        resumen: [
            `Avisos por DM: **${activo ? "activados" : "desactivados"}**`,
            `Reseñas: **${cuenta.total}** (${cuenta.ocultas} ocultas)${pendientes}`,
        ],
        boton: boton("paneladmin_plex_resenas", "Abrir ▸", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 🎬 Plex / Tautulli: una fila por cosa con su estado y un botón, y abajo Refrescar y Panel principal. */
function buildPlexHome(guildId, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🎬 Plex / Tautulli",
        tituloDibujo: "PLEX Y TAUTULLI",
        detalle: "Vínculos, novedades, ranking, canales y reseñas",
        gremio,
        sinDibujo,
        bloques: [aviso].filter(Boolean),
        elementos: [
            filaConexion(guildId),
            filaVinculos(guildId),
            filaCanales(guildId),
            filaHistorial(guildId),
            filaTrofeos(guildId),
            filaResenas(guildId),
        ],
        filas: [
            filaBotones(
                boton("paneladmin_plex_home", "🔄 Refrescar", ButtonStyle.Success),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Pantalla V2 de 🔗 Vínculos de Plex: la lista en líneas paginadas y Vincular, Quitar y Resincronizar IDs. */
function buildPlexVinculos(guildId, pagina = 0, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const links = plexLinks.getLinks(guildId);
    const pag = paginarFilasAdmin(links, pagina, OPCIONES_VINCULOS);
    const paginas = filaPaginasTexto(PAGINAS_PLEX_HOME, pag);
    const filas = [];
    if (paginas) filas.push(paginas);
    filas.push(
        filaBotones(
            boton("paneladmin_plex_link", "➕ Vincular", ButtonStyle.Primary),
            boton("paneladmin_plex_unlink", "🗑️ Quitar", ButtonStyle.Danger),
            boton("paneladmin_plex_resync", "🔄 Resincronizar IDs", ButtonStyle.Secondary),
        ),
    );
    filas.push(
        filaBotones(
            boton("paneladmin_plex_vinculos", "🔄 Refrescar", ButtonStyle.Success),
            boton("paneladmin_plex_home", "◀ Plex", ButtonStyle.Secondary),
        ),
    );
    const estado = `**Vinculados (${links.length})**${links.length ? "" : "\nNadie vinculado todavía."}`;
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🔗 Vínculos de Plex",
        tituloDibujo: "VÍNCULOS DE PLEX",
        detalle: "Cuentas de Plex vinculadas a personas de Discord",
        gremio,
        sinDibujo,
        bloques: [aviso, estado].filter(Boolean),
        elementos: pag.items.length ? [filaTexto(pag.items.map(tituloVinculo).join("\n"))] : [],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Pantalla V2 de 📢 Canales de Plex: novedades, ranking semanal y dónde se puede preguntar, cada uno con sus botones. */
function buildPlexCanales(guildId, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const { novedades_channel_id, ranking_canal } = guildSettings.getSettings(guildId).plex;
    const allowedChannels = tautulliClient.getAllowedChannels(guildId);
    const canalesTexto = textoCanalesPermitidos(allowedChannels);
    const ranking = ranking_canal
        ? `<#${ranking_canal}> (los lunes a las ${plexRankingSemanal.HORA}:00)`
        : "Sin canal: elige uno en 📣 Ranking semanal.";
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 📢 Canales de Plex",
        tituloDibujo: "CANALES DE PLEX",
        detalle: "Novedades, ranking semanal y canales permitidos",
        gremio,
        sinDibujo,
        bloques: [aviso].filter(Boolean),
        elementos: [
            fila({
                titulo: "📢 Novedades",
                resumen: `Canal de novedades: ${novedades_channel_id ? `<#${novedades_channel_id}>` : "desactivado"}`,
            }),
            filaBotones(
                boton("paneladmin_plex_novedades_channel", "📢 Canal novedades", ButtonStyle.Secondary),
                boton("paneladmin_plex_novedades_clear", "🚫 Desactivar novedades", ButtonStyle.Secondary),
            ),
            fila({ titulo: "📣 Ranking semanal", resumen: ranking }),
            filaBotones(boton("paneladmin_plex_ranking", "📣 Ranking semanal", ButtonStyle.Secondary)),
            fila({
                titulo: "📺 Dónde se puede preguntar",
                resumen: `Canales donde se puede preguntar por Plex: ${canalesTexto}`,
            }),
            filaBotones(
                boton("paneladmin_plex_channel_add", "📺 Permitir canal", ButtonStyle.Secondary),
                boton("paneladmin_plex_channel_remove", "➖ Quitar canal", ButtonStyle.Secondary),
                boton("paneladmin_plex_channel_clear", "🧹 Sin restricción", ButtonStyle.Danger),
            ),
        ],
        filas: [
            filaBotones(
                boton("paneladmin_plex_canales", "🔄 Refrescar", ButtonStyle.Success),
                boton("paneladmin_plex_home", "◀ Plex", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Pantalla V2 del 📣 ranking semanal: cómo queda, el canal del ranking y publicarlo ya. */
function buildRankingSemanal(
    guildId,
    presentes = null,
    { gremio = "", sinDibujo = false, volverId = "paneladmin_plex_canales", volverEtiqueta = "◀ Canales" } = {},
) {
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
        filaBotones(boton(volverId, volverEtiqueta, ButtonStyle.Secondary)),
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
    buildPlexVinculos,
    buildPlexCanales,
    buildRankingSemanal,
};
