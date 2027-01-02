// 🍿 Pantallas V2 del panel admin → Seerr (#1364): portada con una fila por ajuste y su botón, subpantalla de canales,
// prompt de canal y resultados o errores con vuelta. La lógica, los ids de siempre, los formularios y la auditoría viven
// en seerr.js.
const { ButtonStyle, ActionRowBuilder, ChannelSelectMenuBuilder, ChannelType } = require("discord.js");
const seerrClient = require("../services/seerrClient");
const guildSettings = require("../systems/guildSettings");
const { paginaDeTexto } = require("../paneles/menuPaginado");
const {
    COLOR_EXITO,
    COLOR_ERROR,
    pantallaAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaTexto,
    filaBotones,
    filaPaginasTexto,
} = require("./pantallaAdmin");

const ID_HOME = "paneladmin_seerr_home";
const ID_CANALES = "paneladmin_seerr_canales";
const PAGINAS_SEERR_CANALES = "paneladmin_seerr_canales_p_";
const PRESUPUESTO_SEERR = 1800;
const VOLVER_SEERR = "◀ Seerr";
const VOLVER_CANALES = "◀ Canales";
const TEXTO_ATRIBUCION =
    "La atribución de quién pide qué se resuelve automáticamente: primero mirando el Discord ID que cada uno tenga " +
    "guardado en su perfil de Seerr, y si no lo tiene, con el vínculo de Plex ya existente (🎬 Plex → Vincular).";

const textoCanales = (allowedChannels) =>
    allowedChannels.length ? allowedChannels.map((c) => `<#${c.channelId}>`).join(", ") : "todos (sin restricción)";

const lineaCanales = (allowedChannels) => `Canales donde se puede pedir/buscar contenido: ${textoCanales(allowedChannels)}`;

/** La línea de canales para la fila de la portada, resumida si la lista es enorme (la lista entera está en Canales). */
function resumenCanales(allowedChannels, max = 1500) {
    const linea = lineaCanales(allowedChannels);
    if (linea.length <= max) return linea;
    let lista = "";
    let mostrados = 0;
    for (const c of allowedChannels) {
        const trozo = `${mostrados ? ", " : ""}<#${c.channelId}>`;
        if (lista.length + trozo.length > max) break;
        lista += trozo;
        mostrados++;
    }
    const resto = allowedChannels.length - mostrados;
    return (
        `Canales donde se puede pedir/buscar contenido: ${lista}… y ${resto} ${resto === 1 ? "canal más" : "canales más"} ` +
        "(abre Canales para verlos)"
    );
}

function textoConexion({ url, apiKey }) {
    if (!url && !apiKey) return "Servidor Seerr: no configurado";
    if (!url) return "Servidor Seerr: no configurado · ⚠️ falta la URL (SEERR_URL)";
    if (!apiKey) return `Servidor Seerr: ${url} · ⚠️ falta la clave (SEERR_API_KEY)`;
    return `Servidor Seerr: ${url} · ✅ configurado`;
}

const textoLimite = (dailyRequestLimit) =>
    `Límite de peticiones por IA y por persona: ${dailyRequestLimit ? `${dailyRequestLimit}/día` : "0 (sin límite)"}`;

function textoAvisos(guildId) {
    const cfg = guildSettings.getSettings(guildId);
    if (!cfg.seerr.avisar_disponible) return "no";
    return cfg.plex.novedades_channel_id
        ? `sí, mencionando a quien lo pidió en <#${cfg.plex.novedades_channel_id}>`
        : "sí, por DM (no hay canal de novedades de Plex)";
}

function filaConexion(cfg) {
    return fila({
        titulo: "🔌 Conexión",
        resumen: textoConexion(cfg),
        boton: boton("paneladmin_seerr_test", "🔌 Test conexión", ButtonStyle.Secondary),
    });
}

function filaLimite(cfg) {
    return fila({
        titulo: "🔢 Límite diario",
        resumen: textoLimite(cfg.dailyRequestLimit),
        boton: boton("paneladmin_seerr_limit", "🔢 Límite diario", ButtonStyle.Secondary),
    });
}

function filaAvisos(guildId) {
    const activo = Boolean(guildSettings.getSettings(guildId).seerr.avisar_disponible);
    return fila({
        titulo: "🔔 Avisos al llegar",
        resumen: `Avisar cuando llega lo pedido ("ya está en Plex"): ${textoAvisos(guildId)}`,
        boton: boton("paneladmin_seerr_avisos", activo ? "🔕 No avisar al llegar" : "🔔 Avisar al llegar", ButtonStyle.Secondary),
    });
}

function filaCanales(allowedChannels) {
    return fila({
        titulo: "📺 Canales permitidos",
        resumen: resumenCanales(allowedChannels),
        boton: boton(ID_CANALES, "Abrir ▸", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 🍿 Seerr: una fila por ajuste con su estado y su botón, y abajo Refrescar y Panel principal. */
function buildSeerrHome(guildId, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const cfg = seerrClient.getConfig(guildId);
    const allowed = seerrClient.getAllowedChannels(guildId);
    return pantallaAdmin({
        seccion: "seerr",
        titulo: "## 🍿 Seerr (peticiones de contenido)",
        tituloDibujo: "SEERR",
        detalle: "Conexión, límite diario, avisos y canales",
        gremio,
        sinDibujo,
        bloques: [aviso].filter(Boolean),
        elementos: [filaConexion(cfg), filaLimite(cfg), filaAvisos(guildId), filaCanales(allowed), filaTexto(TEXTO_ATRIBUCION)],
        filas: [
            filaBotones(
                boton(ID_HOME, "🔄 Refrescar", ButtonStyle.Success),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Pantalla V2 de 📺 Canales de Seerr: el estado de los canales permitidos y una fila por acción. */
function buildSeerrCanales(guildId, { pagina = 0, aviso = "", gremio = "", sinDibujo = false } = {}) {
    const allowed = seerrClient.getAllowedChannels(guildId);
    const pag = paginaDeTexto(lineaCanales(allowed), PRESUPUESTO_SEERR, pagina);
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_SEERR_CANALES, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton(ID_CANALES, "🔄 Refrescar", ButtonStyle.Success), boton(ID_HOME, VOLVER_SEERR, ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "seerr",
        titulo: "## 📺 Canales de Seerr",
        tituloDibujo: "CANALES DE SEERR",
        detalle: "Dónde se puede pedir y buscar contenido",
        gremio,
        sinDibujo,
        bloques: [aviso, pag.texto].filter(Boolean),
        elementos: [
            fila({
                titulo: "📺 Permitir canal",
                resumen: "Elige un canal: se podrá pedir y buscar contenido en Seerr solo en los permitidos.",
                boton: boton("paneladmin_seerr_channel_add", "📺 Permitir canal", ButtonStyle.Secondary),
            }),
            fila({
                titulo: "➖ Quitar canal",
                resumen: allowed.length
                    ? `${allowed.length} ${allowed.length === 1 ? "canal permitido" : "canales permitidos"}.`
                    : "No hay canales en la lista.",
                boton: boton("paneladmin_seerr_channel_remove", "➖ Quitar canal", ButtonStyle.Secondary, !allowed.length),
            }),
            fila({
                titulo: "🧹 Sin restricción",
                resumen: allowed.length
                    ? "Borra la lista: se podrá pedir/buscar en cualquier canal."
                    : "✅ Ya se puede pedir/buscar en cualquier canal.",
                boton: boton("paneladmin_seerr_channel_clear", "🧹 Sin restricción", ButtonStyle.Danger, !allowed.length),
            }),
        ],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Prompt V2 para elegir el canal que se permite para Seerr, con vuelta a Canales. */
function buildPromptCanal({ gremio = "" } = {}) {
    const selector = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId("paneladmin_seerr_channel_add_select")
            .setPlaceholder("Selecciona un canal donde permitir pedir/buscar en Seerr")
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );
    return pantallaAdmin({
        seccion: "seerr",
        titulo: "## 📺 Permitir canal en Seerr",
        gremio,
        sinDibujo: true,
        bloques: ["¿En qué canal se puede pedir/buscar contenido? (en cuanto añadas el primero, el resto de canales dejan de poder)"],
        filas: [selector, filaBotones(boton(ID_CANALES, VOLVER_CANALES, ButtonStyle.Secondary))],
    });
}

/** Resultado (o error) de una acción de Seerr en V2, con vuelta a la pantalla que se indique. */
function buildResultadoSeerr({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    volverId = ID_HOME,
    volverEtiqueta = VOLVER_SEERR,
    gremio = "",
} = {}) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId, volverEtiqueta, gremio });
}

/** Resultado del test de conexión: título corto y la versión o el error en el detalle. */
function buildResultadoTest(result, { gremio = "" } = {}) {
    if (result?.ok) {
        return buildResultadoSeerr({
            titulo: "✅ Conexión con Seerr correcta",
            detalle: result.version ? `Versión **${result.version}**.` : "Seerr ha respondido correctamente.",
            gremio,
        });
    }
    return buildResultadoSeerr({
        titulo: "❌ No se pudo conectar con Seerr",
        detalle: result?.error || "Seerr no ha respondido.",
        color: COLOR_ERROR,
        gremio,
    });
}

module.exports = {
    ID_HOME,
    ID_CANALES,
    PAGINAS_SEERR_CANALES,
    textoCanales,
    buildSeerrHome,
    buildSeerrCanales,
    buildPromptCanal,
    buildResultadoSeerr,
    buildResultadoTest,
};
