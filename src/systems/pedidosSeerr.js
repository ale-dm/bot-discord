// "Ya está en Plex": cuando algo pedido en Seerr pasa a estar disponible (o con episodios, en una serie a medias),
// se avisa a quien lo pidió mencionándole en el canal de novedades de Plex, o por DM si el servidor no tiene ese
// canal. Lo comprueba el cron de novedades de Plex (cada 30 min, en index.js). La persona se resuelve igual que al
// pedir: por el Discord ID de su perfil de Seerr y, si no lo tiene, por su vínculo de Plex.
const db = require("../core/db");
const guildSettings = require("./guildSettings");
const plexLinks = require("./plexLinks");
const seerrClient = require("../services/seerrClient");
const { enviarAviso } = require("./avisosDm");
const { createLogger } = require("../core/logger");

const log = createLogger("Seerr");

const DISPONIBLE = 5;
const PARCIAL = 4;
// requestId reservado: el servidor ya tiene su base (ver la migración 011).
const BASE = 0;
// Los rechazos (#406) se apuntan con el id de la petición en negativo, y su propia base va aparte.
const BASE_RECHAZOS = -999999999;

function avisadas(guildId) {
    return new Set(
        db
            .prepare("SELECT requestId FROM seerr_avisos WHERE guildId = ?")
            .all(guildId)
            .map((r) => r.requestId),
    );
}

function marcar(guildId, ids) {
    const stmt = db.prepare("INSERT OR IGNORE INTO seerr_avisos (guildId, requestId, avisado_en) VALUES (?, ?, ?)");
    const ahora = Date.now();
    db.transaction(() => ids.forEach((id) => stmt.run(guildId, id, ahora)))();
}

async function discordIdDe(guildId, pedido) {
    let plexUsername = pedido.plexUsername;
    try {
        const usuario = (await seerrClient.getUsersDetailed(guildId)).find((u) => u.id === pedido.seerrUserId);
        if (usuario?.discordIds?.length) return String(usuario.discordIds[0]);
        plexUsername = usuario?.plexUsername || plexUsername;
    } catch (e) {
        log.debug(`No se pudieron leer los usuarios de Seerr para el aviso: ${e.message}`);
    }
    return plexLinks.getLinkByPlexUsername(guildId, plexUsername)?.discordUserId || null;
}

function texto(userId, titulo, estadoCodigo) {
    return estadoCodigo === DISPONIBLE
        ? `🍿 <@${userId}>, lo que pediste ya está en Plex: **${titulo}**.`
        : `🍿 <@${userId}>, ya hay episodios de **${titulo}** en Plex (lo pediste en Seerr; aún no está completa).`;
}

async function canalNovedades(guild) {
    const canalId = guildSettings.getSettings(guild.id).plex.novedades_channel_id;
    if (!canalId) return null;
    const canal = guild.channels.cache.get(canalId) || (await guild.channels.fetch(canalId).catch(() => null));
    return canal?.isTextBased?.() ? canal : null;
}

async function avisarPedidos(client, cfg) {
    let avisos = 0;
    for (const guild of client.guilds.cache.values()) {
        if (!guildSettings.getSettings(guild.id).seerr.avisar_disponible) continue;
        const { url, apiKey } = seerrClient.getConfig(guild.id);
        if (!url || !apiKey) continue;
        try {
            const pendientes = (await seerrClient.getRequestsRaw(guild.id)).filter(cfg.filtro);
            const ya = avisadas(guild.id);
            // Primera vez en este servidor: lo que ya estaba no se avisa, solo se toma como base.
            if (!ya.has(cfg.base)) {
                marcar(guild.id, [cfg.base, ...pendientes.map(cfg.idAviso)]);
                log.info(`Avisos de ${cfg.clave}: base fijada en ${guild.name} (${pendientes.length} ya ${cfg.estadoBase}, sin avisar)`);
                continue;
            }
            const nuevas = pendientes.filter((p) => !ya.has(cfg.idAviso(p)));
            if (!nuevas.length) continue;
            // Se marcan antes de avisar: un aviso que falla no se repite cada 30 minutos.
            marcar(guild.id, nuevas.map(cfg.idAviso));
            const canal = await canalNovedades(guild);
            for (const p of nuevas) {
                const userId = await discordIdDe(guild.id, p);
                if (!userId) {
                    cfg.sinUsuario?.(p);
                    continue;
                }
                const titulo = (await seerrClient.getMediaTitle(guild.id, p.mediaType, p.tmdbId)) || "lo que pediste";
                const contenido = cfg.contenido(userId, titulo, p);
                try {
                    if (canal) await canal.send({ content: contenido, allowedMentions: { users: [userId] } });
                    else if (!(await enviarAviso(client, userId, "pedido_seerr", { content: contenido }))) continue;
                    avisos++;
                    cfg.alAvisar?.(p, titulo, userId, canal);
                } catch (e) {
                    log.warn(`${cfg.errorEnvio}${titulo}" a ${userId} en ${guild.name}: ${e.message}`);
                }
            }
        } catch (e) {
            log.warn(`Error comprobando los ${cfg.clave} de Seerr en ${guild.name}: ${e.message}`);
        }
    }
    return avisos;
}

/** Comprueba las peticiones de Seerr de cada servidor y avisa de las que han llegado. @returns {Promise<number>} avisos */
async function avisarDisponibles(client) {
    return avisarPedidos(client, {
        clave: "pedidos",
        estadoBase: "disponibles",
        base: BASE,
        idAviso: (p) => p.id,
        filtro: (p) => p.estadoCodigo === DISPONIBLE || p.estadoCodigo === PARCIAL,
        contenido: (userId, titulo, p) => texto(userId, titulo, p.estadoCodigo),
        sinUsuario: (p) => log.info(`Avisos de pedidos: la petición ${p.id} ya está, pero no sé de quién es en Discord`),
        alAvisar: (p, titulo, userId, canal) =>
            log.info(`Avisos de pedidos: ${titulo} (petición ${p.id}) avisado a ${userId}${canal ? ` en #${canal.name}` : " por DM"}`),
        errorEnvio: `No se pudo avisar de "`,
    });
}

function textoRechazo(userId, titulo) {
    return `❌ <@${userId}>, han rechazado tu petición de **${titulo}** en Seerr.`;
}

/**
 * Avisa a quien pidió algo en Seerr cuando se rechaza (#406), una sola vez por petición, por el canal de novedades o por DM. La
 * primera comprobación de un servidor solo fija la base: los rechazos anteriores no se avisan. Una petición borrada no se avisa.
 * @returns {Promise<number>} avisos enviados
 */
async function avisarRechazados(client) {
    return avisarPedidos(client, {
        clave: "rechazos",
        estadoBase: "rechazadas",
        base: BASE_RECHAZOS,
        idAviso: (p) => -p.id,
        filtro: (p) => p.estadoPeticion === seerrClient.PETICION_RECHAZADA,
        contenido: (userId, titulo) => textoRechazo(userId, titulo),
        errorEnvio: `No se pudo avisar del rechazo de "`,
    });
}

module.exports = { avisarDisponibles, avisarRechazados };
