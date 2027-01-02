// 🎬 Enrutado de los botones y páginas de Plex (#1363): la portada y sus subpantallas, el menú de borrar trofeos y las
// páginas de vínculos y trofeos. Las acciones y sus resultados viven en botones.js.
const { paginaDeId } = require("../../paneles/menuPaginado");
const resenas = require("./resenas");
const { PAGINAS_PLEX_HOME, PAGINAS_PLEX_TROFEOS } = require("./vistas");
const {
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
} = require("./botones");
const { accionAnime } = require("./anime");

const tarea = (fn) => async (i, id, guildId) => {
    await fn(i, guildId);
    return true;
};

const ACCIONES_BOTON = new Map([
    ["paneladmin_plex_home", tarea(mostrarHome)],
    ["paneladmin_plex_vinculos", tarea(mostrarVinculos)],
    ["paneladmin_plex_canales", tarea(mostrarCanales)],
    ["paneladmin_plex_trofeos", tarea(mostrarTrofeos)],
    ["paneladmin_plex_ranking", accionRanking],
    ["paneladmin_plex_ranking_publicar", accionRankingPublicar],
    ["paneladmin_plex_importacion", accionImportacion],
    ["paneladmin_plex_gordos", accionGordos],
    ["paneladmin_plex_idiomas", accionIdiomas],
    ["paneladmin_plex_trofeo_crear", accionTrofeoCrear],
    ["paneladmin_plex_trofeo_borrar", accionTrofeoBorrar],
    ["paneladmin_plex_anime", accionAnime],
    ["paneladmin_plex_historial", accionHistorial],
    ["paneladmin_plex_historial_trofeos", accionHistorial],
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
        await mostrarVinculos(interaction, guildId, paginaHome);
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
