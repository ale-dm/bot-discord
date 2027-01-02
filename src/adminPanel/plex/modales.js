// 🎬 Panel admin → Plex, formularios (#1363): importación, trofeo nuevo, quitar canal y vincular una cuenta de Plex.
// Mismos campos, validaciones y auditoría; los resultados salen en V2 con vuelta a su pantalla.
const plexLinks = require("../../systems/plexLinks");
const plexHistorial = require("../../systems/plexHistorial");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const achievements = require("../../systems/achievementsSystem");
const tautulliClient = require("../../services/tautulliClient");
const guildSettings = require("../../systems/guildSettings");
const { canalElegido, opcionElegida } = require("../common");
const { responderFormulario } = require("../pantallaAdmin");
const adminAudit = require("../../systems/adminAudit");
const { log } = require("./vistas");
const { COLOR_EXITO, COLOR_ERROR, COLOR_AVISO, gremioDe, buildResultadoPlex } = require("./vistaComun");
const resenas = require("./resenas");

const resultado = (interaction, titulo, { detalle = "", color = COLOR_EXITO, volverId, volverEtiqueta } = {}) =>
    buildResultadoPlex({ titulo, detalle, color, gremio: gremioDe(interaction), volverId, volverEtiqueta });

const volverTrofeos = { volverId: "paneladmin_plex_trofeos", volverEtiqueta: "◀ Trofeos" };
const volverVinculos = { volverId: "paneladmin_plex_vinculos", volverEtiqueta: "◀ Vínculos" };
const volverCanales = { volverId: "paneladmin_plex_canales", volverEtiqueta: "◀ Canales" };

async function modalImportacion(interaction) {
    const texto = interaction.fields.getTextInputValue("pct").trim().replace(/%$/, "").trim();
    const pct = Number(texto);
    if (!/^\d{1,3}$/.test(texto) || pct > 100) {
        await responderFormulario(interaction, () =>
            resultado(interaction, "❌ Tiene que ser un número de 0 a 100.", { color: COLOR_ERROR, ...volverTrofeos }),
        );
        return true;
    }
    const antes = achievements.porcentajeImportacion(interaction.guildId);
    guildSettings.setSetting(interaction.guildId, "plex.importacion_pct", pct);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "plex.importacion.pct",
        details: { antes, ahora: pct },
    });
    const aviso =
        `✅ Lo desbloqueado en la primera importación de Plex da ahora el **${pct} %** de las monedas (antes, el ${antes} %). ` +
        "Cuenta al cobrarlo: también para lo que ya está desbloqueado.";
    await responderFormulario(interaction, () => resultado(interaction, aviso, volverTrofeos));
    return true;
}

async function modalTrofeo(interaction) {
    const campo = (k) => {
        try {
            return interaction.fields.getTextInputValue(k) || "";
        } catch {
            return "";
        }
    };
    const r = plexTrofeos.crearAdmin(
        interaction.guildId,
        {
            nombre: campo("nombre"),
            condicion: campo("condicion"),
            recompensa: campo("recompensa"),
            descripcion: campo("descripcion"),
            dificultad: campo("dificultad"),
        },
        interaction.user.id,
    );
    if (!r.ok) {
        await responderFormulario(interaction, () => resultado(interaction, `❌ ${r.error}`, { color: COLOR_ERROR, ...volverTrofeos }));
        return true;
    }
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "plex.trofeo.crear",
        details: { id: r.trofeo.id, nombre: r.trofeo.nombre, condicion: r.trofeo.condicion, recompensa: r.trofeo.recompensa },
    });
    const detalle =
        `(\`${r.trofeo.condicion}\`, 🪙 ${r.trofeo.recompensa.toLocaleString("es")}): ${r.trofeo.descripcion} · ` +
        `${plexIdiomas.textoDificultad(r.trofeo.dificultad)}. Se calcula ya para los vinculados y en cada sincronización.`;
    await responderFormulario(interaction, () =>
        resultado(interaction, `✅ Trofeo **${r.trofeo.nombre}** creado`, { detalle, ...volverTrofeos }),
    );
    // Sin esperar al cron: quien ya lo cumple lo recibe ahora.
    plexHistorial
        .actualizarLogros(interaction.guild || interaction.guildId)
        .catch((e) => log.warn(`No se pudo calcular el trofeo nuevo: ${e.message}`));
    return true;
}

async function modalChannelRemove(interaction) {
    const channelId = canalElegido(interaction.fields, "channel_id");
    if (!channelId) {
        await responderFormulario(interaction, () => resultado(interaction, "Elige un canal.", { color: COLOR_AVISO, ...volverCanales }));
        return true;
    }
    tautulliClient.removeAllowedChannel(interaction.guildId, channelId);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "plex.channels.remove",
        details: { channelId },
    });
    await responderFormulario(interaction, () => resultado(interaction, "✅ Canal quitado de la lista de Plex.", volverCanales));
    return true;
}

// Vincula una cuenta de Plex a una persona de Discord (el modal de 🔗 Vincular).
async function vincularCuentaModal(interaction) {
    const discordUserId = interaction.customId.replace("paneladmin_plex_link_modal_", "");
    const query = (
        opcionElegida(interaction.fields, "plex_username_lista") || interaction.fields.getTextInputValue("plex_username")
    ).trim();
    const guildId = interaction.guildId;

    let users;
    try {
        users = await tautulliClient.getUsers(guildId);
    } catch (e) {
        log.warn(`Vincular Plex: no se pudo consultar Tautulli para buscar "${query}":`, e.message);
        await responderFormulario(interaction, () =>
            resultado(interaction, "❌ No se pudo consultar Tautulli", {
                detalle: e.message,
                color: COLOR_ERROR,
                ...volverVinculos,
            }),
        );
        return true;
    }

    // Fallback a friendly_name: las cuentas "Managed/Home" de Plex (sin cuenta plex.tv
    // propia) pueden no tener username, o tenerlo distinto al nombre que usa la gente.
    const match = users.find(
        (u) =>
            String(u.username || "").toLowerCase() === query.toLowerCase() ||
            String(u.friendly_name || "").toLowerCase() === query.toLowerCase(),
    );
    if (!match) {
        await responderFormulario(interaction, () =>
            resultado(interaction, `❌ No encuentro a "${query}" en Tautulli. Usa el nombre exacto de usuario de Plex.`, {
                color: COLOR_ERROR,
                ...volverVinculos,
            }),
        );
        return true;
    }

    const nombreVinculo = match.username || match.friendly_name;
    plexLinks.setLink(guildId, discordUserId, match.user_id, nombreVinculo);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "plex.link",
        details: { discordUserId, tautulliUserId: match.user_id, plexUsername: nombreVinculo },
    });
    await responderFormulario(interaction, () =>
        resultado(interaction, `✅ <@${discordUserId}> vinculado a **${nombreVinculo}**.`, volverVinculos),
    );
    return true;
}

const ACCIONES_MODAL = new Map([
    ["paneladmin_plex_importacion_modal", modalImportacion],
    ["paneladmin_plex_trofeo_modal", modalTrofeo],
    ["paneladmin_plex_channel_remove_modal", modalChannelRemove],
]);

async function handlePlexModal(interaction) {
    if (interaction.customId.startsWith(resenas.PREFIJO)) return resenas.handleResenasModal(interaction);
    const accion = ACCIONES_MODAL.get(interaction.customId);
    if (accion) return accion(interaction);
    if (!interaction.customId.startsWith("paneladmin_plex_link_modal_")) return false;
    return vincularCuentaModal(interaction);
}

module.exports = { handlePlexModal };
