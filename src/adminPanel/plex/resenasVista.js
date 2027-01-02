// ⭐ Vistas V2 de Reseñas de Plex (#1363): pantalla de ajustes y contadores, selector paginado de reseñas a borrar,
// confirmación con el texto entero de la reseña y resultados con vuelta a Reseñas.
const { ButtonStyle, ChannelSelectMenuBuilder, ChannelType, StringSelectMenuBuilder } = require("discord.js");
const plexResenas = require("../../systems/plexResenas");
const pedidos = require("../../systems/plexResenas/pedidos");
const guildSettings = require("../../systems/guildSettings");
const { recortar } = require("../../core/formato");
const { filaPaginas } = require("../../paneles/menuPaginado");
const {
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    boton,
    filaBotones,
} = require("../pantallaAdmin");

const PREFIJO = "paneladmin_plex_resenas";
const numero = (n) => n.toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** La pantalla de ⭐ Reseñas: avisos, rankings, feed y contadores, con sus botones y vuelta a Plex. */
function buildResenasAdmin(guildId, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const { plex } = guildSettings.getSettings(guildId);
    const activo = Boolean(plex.resenas_activo);
    const cuenta = plexResenas.resumenAdmin(guildId);
    const estado =
        `Avisos por DM: **${activo ? "activados" : "desactivados"}**${activo ? "" : " (no se manda ninguno)"}\n` +
        `Tope diario por persona: **${Number(plex.resenas_max_dia) || pedidos.MAX_DIA}**\n` +
        `Mínimo de votos para los rankings: **${Number(plex.resenas_min_votos) || 3}**\n` +
        `Feed de reseñas: ${plex.resenas_canal ? `<#${plex.resenas_canal}>` : "**sin canal** (no se publica ninguna)"}\n\n` +
        `Reseñas: **${cuenta.total}** (${cuenta.ocultas} ocultas) · media **${cuenta.media === null ? "sin reseñas" : numero(cuenta.media)}**\n` +
        `Avisos esperando respuesta: **${cuenta.pendientes}**`;
    const filas = [
        filaBotones(
            boton(
                `${PREFIJO}_toggle`,
                activo ? "🔕 Desactivar avisos" : "🔔 Activar avisos",
                activo ? ButtonStyle.Secondary : ButtonStyle.Success,
            ),
            boton(`${PREFIJO}_max_dia`, "📆 Tope diario", ButtonStyle.Secondary),
            boton(`${PREFIJO}_min_votos`, "🔢 Mínimo de votos", ButtonStyle.Secondary),
            boton(`${PREFIJO}_borrar`, "🗑️ Borrar reseña", ButtonStyle.Danger),
        ),
        filaBotones(
            new ChannelSelectMenuBuilder()
                .setCustomId(`${PREFIJO}_canal_select`)
                .setPlaceholder("📣 Canal del feed de reseñas")
                .setMinValues(1)
                .setMaxValues(1)
                .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
        ),
        filaBotones(
            boton(PREFIJO, "🔄 Refrescar", ButtonStyle.Success),
            boton(`${PREFIJO}_canal_quitar`, "🚫 Quitar canal del feed", ButtonStyle.Secondary, !plex.resenas_canal),
            boton("paneladmin_plex_home", "◀ Plex", ButtonStyle.Secondary),
        ),
    ];
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## ⭐ Reseñas de Plex",
        tituloDibujo: "RESEÑAS DE PLEX",
        detalle: "Avisos por DM, rankings, feed y moderación",
        gremio,
        sinDibujo,
        bloques: [aviso, estado].filter(Boolean),
        pie: "Los números cuentan todas las reseñas del servidor, también las ocultas.",
        filas,
    });
}

/** Pantalla V2 del selector de reseñas a borrar, paginada de 25 en 25 opciones. */
function buildSelectorResena({ titulo, pag, qid, opciones, gremio = "" }) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`${PREFIJO}_pick`)
        .setPlaceholder("Elige la reseña que quieres borrar")
        .addOptions(opciones);
    const filas = [filaBotones(menu)];
    const paginas = filaPaginas(`${PREFIJO}_pickp_${qid}_`, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton(PREFIJO, "◀ Reseñas", ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🗑️ Borrar una reseña",
        sinDibujo: true,
        gremio,
        bloques: [`Reseñas de «${titulo}»: elige una.`],
        filas,
    });
}

const textoResena = (r) =>
    `**${r.titulo}**${r.anio ? ` (${r.anio})` : ""} · ${numero(r.nota / 2)}★${r.oculto ? " · oculta" : ""}` +
    `${r.spoilers ? " · ⚠️ spoilers" : ""}\n\n${r.texto || "_Sin texto_"}`;

/** Confirmación V2 de borrar una reseña, con el texto entero y vuelta a Reseñas. */
function buildConfirmarResena({ autor, r, token, gremio = "" }) {
    return pantallaConfirmacionAdmin({
        titulo: `¿Borrar la reseña de ${autor}?`,
        detalle: textoResena(r),
        confirmarId: `${PREFIJO}_si_${token}`,
        confirmarEtiqueta: "🗑️ Sí, borrarla",
        cancelarId: `${PREFIJO}_no`,
        cancelarEtiqueta: "✖️ Cancelar",
        volverId: PREFIJO,
        volverEtiqueta: "◀ Reseñas",
        color: COLOR_AVISO,
        gremio,
    });
}

const etiquetaOpcion = (autor, r) => recortar(`${autor} · ${numero(r.nota / 2)}★${r.oculto ? " · oculta" : ""}`, 100);
const descripcionOpcion = (r) => recortar(`${r.titulo}${r.anio ? ` (${r.anio})` : ""}`, 100);

const buildResultadoResenas = ({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    volverId = PREFIJO,
    volverEtiqueta = "◀ Reseñas",
    gremio = "",
} = {}) => pantallaResultadoAdmin({ titulo, detalle, color, volverId, volverEtiqueta, gremio });

module.exports = {
    PREFIJO,
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    numero,
    etiquetaOpcion,
    descripcionOpcion,
    buildResenasAdmin,
    buildSelectorResena,
    buildConfirmarResena,
    buildResultadoResenas,
};
