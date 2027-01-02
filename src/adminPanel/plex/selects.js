// 🎬 Panel admin → Plex, selectores (#1363): usuarios para vincular/desvincular, canal de novedades y de ranking,
// roles de Gordos, bibliotecas de anime y trofeo a borrar. Mismos datos, auditoría y customId; V2 con vuelta.
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexGordos = require("../../systems/plexGordos");
const tautulliClient = require("../../services/tautulliClient");
const guildSettings = require("../../systems/guildSettings");
const adminAudit = require("../../systems/adminAudit");
const { modalConCampos } = require("../common");
const { responderPantallaAdmin } = require("../pantallaAdmin");
const { log, buildRolesGordos, buildRankingSemanal } = require("./vistas");
const { COLOR_EXITO, COLOR_AVISO, gremioDe, buildResultadoPlex } = require("./vistaComun");
const resenas = require("./resenas");
const { asegurar } = require("../../systems/miembrosPresentes");

const resultado = (interaction, titulo, { detalle = "", color = COLOR_EXITO, volverId, volverEtiqueta } = {}) =>
    buildResultadoPlex({ titulo, detalle, color, gremio: gremioDe(interaction), volverId, volverEtiqueta });

const VINCULOS = { volverId: "paneladmin_plex_vinculos", volverEtiqueta: "◀ Vínculos" };
const CANALES = { volverId: "paneladmin_plex_canales", volverEtiqueta: "◀ Canales" };
const TROFEOS = { volverId: "paneladmin_plex_trofeos", volverEtiqueta: "◀ Trofeos" };

async function handlePlexChannelSelect(interaction) {
    if (interaction.customId.startsWith(resenas.PREFIJO)) return resenas.handleResenasCanal(interaction);
    if (interaction.customId === "paneladmin_plex_ranking_canal_select") {
        const channelId = interaction.values[0];
        guildSettings.setSetting(interaction.guildId, "plex.ranking_canal", channelId);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "plex.ranking.canal",
            details: { channelId },
        });
        await responderPantallaAdmin(
            interaction,
            async () => buildRankingSemanal(interaction.guildId, await asegurar(interaction.guild), { gremio: gremioDe(interaction) }),
            { edicion: true },
        );
        return true;
    }

    if (interaction.customId === "paneladmin_plex_novedades_channel_select") {
        const channelId = interaction.values[0];
        guildSettings.setSetting(interaction.guildId, "plex.novedades_channel_id", channelId);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "plex.novedades.set",
            details: { channelId },
        });
        await responderPantallaAdmin(interaction, () => resultado(interaction, `✅ Canal de novedades: <#${channelId}>`, CANALES), {
            edicion: true,
        });
        return true;
    }

    if (interaction.customId === "paneladmin_plex_channel_add_select") {
        const channelId = interaction.values[0];
        const channel = interaction.guild.channels.cache.get(channelId);
        tautulliClient.addAllowedChannel(interaction.guildId, channelId, channel?.name || "");
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "plex.channels.add",
            details: { channelId },
        });
        await responderPantallaAdmin(interaction, () => resultado(interaction, `✅ Plex permitido en <#${channelId}>.`, CANALES), {
            edicion: true,
        });
        return true;
    }

    return false;
}

// Los usuarios de Tautulli para el desplegable. Si no responden en 2 s, o hay más de 25, null: se escribe el nombre.
async function usuariosDeTautulli(guildId) {
    let temporizador;
    const plazo = new Promise((resolve) => {
        temporizador = setTimeout(() => resolve(null), 2000);
    });
    try {
        const usuarios = await Promise.race([tautulliClient.getUsers(guildId), plazo]);
        if (!usuarios?.length || usuarios.length > 25) return null;
        return usuarios.map((u) => {
            const nombre = String(u.username || u.friendly_name || `id ${u.user_id}`);
            return { label: nombre.slice(0, 100), value: nombre.slice(0, 100) };
        });
    } catch {
        return null;
    } finally {
        clearTimeout(temporizador);
    }
}

async function handlePlexUserSelect(interaction) {
    if (interaction.customId === "paneladmin_plex_link_select") {
        const discordUserId = interaction.values[0];
        const opciones = await usuariosDeTautulli(interaction.guildId);
        const campo = opciones
            ? { id: "plex_username_lista", label: "Usuario de Plex", tipo: "opciones", opciones }
            : { id: "plex_username", label: "Usuario de Tautulli/Plex (exacto)", placeholder: "SrAaleeeo" };
        await interaction.showModal(modalConCampos(`paneladmin_plex_link_modal_${discordUserId}`, "Vincular con Plex", [campo]));
        return true;
    }

    if (interaction.customId === "paneladmin_plex_unlink_select") {
        const discordUserId = interaction.values[0];
        plexLinks.removeLink(interaction.guildId, discordUserId);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "plex.unlink",
            details: { discordUserId },
        });
        await responderPantallaAdmin(interaction, () => resultado(interaction, `✅ <@${discordUserId}> desvinculado de Plex.`, VINCULOS), {
            edicion: true,
        });
        return true;
    }

    return false;
}

async function handlePlexRoleSelect(interaction) {
    const m = /^paneladmin_plex_gordos_rol_(\d+)$/.exec(interaction.customId);
    if (!m || !plexGordos.UMBRALES.includes(Number(m[1]))) return false;
    const umbral = Number(m[1]);
    const roleId = interaction.values[0] || "";
    guildSettings.setSetting(interaction.guildId, `plex.rol_gordos_${umbral}`, roleId);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "plex.gordos.rol",
        details: { umbral, roleId: roleId || null },
    });
    await responderPantallaAdmin(interaction, () => buildRolesGordos(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    // Quien ya llega lo recibe ahora, sin esperar a la siguiente sincronización.
    if (roleId && interaction.guild) {
        plexGordos.repartir(interaction.guild).catch((e) => log.warn(`No se pudieron dar los roles de Gordos del Plex: ${e.message}`));
    }
    return true;
}

async function handlePlexStringSelect(interaction) {
    if (interaction.customId.startsWith(resenas.PREFIJO)) return resenas.handleResenasPick(interaction);
    if (interaction.customId === "paneladmin_plex_trofeo_borrar_select") {
        const id = interaction.values[0];
        const ok = plexTrofeos.borrar(interaction.guildId, id);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "plex.trofeo.borrar",
            details: { id },
        });
        await responderPantallaAdmin(
            interaction,
            () =>
                resultado(interaction, ok ? "✅ Trofeo borrado." : "Ese trofeo ya no existía.", {
                    color: ok ? COLOR_EXITO : COLOR_AVISO,
                    ...TROFEOS,
                }),
            { edicion: true },
        );
        return true;
    }

    if (interaction.customId === "paneladmin_plex_anime_select") {
        const valores = interaction.values.filter((v) => v !== "auto");
        const valor = interaction.values.includes("auto") ? "" : valores.join(",");
        guildSettings.setSetting(interaction.guildId, "plex.bibliotecas_anime", valor);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "plex.anime.bibliotecas",
            details: { bibliotecas: valor || "auto" },
        });
        const aviso = valor
            ? `✅ Cuentan como anime ${valores.length === 1 ? "esa biblioteca" : `esas ${valores.length} bibliotecas`}. Se nota en la próxima sincronización.`
            : "✅ Anime automático: las bibliotecas con «anime» en el nombre y lo que tenga el género Anime.";
        await responderPantallaAdmin(interaction, () => resultado(interaction, aviso, TROFEOS), { edicion: true });
        return true;
    }

    return false;
}

module.exports = { handlePlexChannelSelect, handlePlexUserSelect, handlePlexRoleSelect, handlePlexStringSelect };
