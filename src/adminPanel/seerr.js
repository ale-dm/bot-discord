// 🍿 Panel admin → Seerr (#1364): la portada y la subpantalla de canales en Components V2 (seerrVistas.js), con las
// mismas acciones, permisos, reglas, formularios, auditoría y customId de siempre.
const { MessageFlags } = require("discord.js");
const seerrClient = require("../services/seerrClient");
const guildSettings = require("../systems/guildSettings");
const adminAudit = require("../systems/adminAudit");
const { simpleModal, modalConCampos, canalElegido } = require("./common");
const { paginaDeId } = require("../paneles/menuPaginado");
const { COLOR_EXITO, COLOR_ERROR, COLOR_AVISO, responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const {
    ID_CANALES,
    PAGINAS_SEERR_CANALES,
    buildSeerrHome,
    buildSeerrCanales,
    buildPromptCanal,
    buildResultadoSeerr,
    buildResultadoTest,
} = require("./seerrVistas");

const PAGINAS_SEERR_HOME = "paneladmin_seerr_home_p_";
const VOLVER_CANALES = { volverId: ID_CANALES, volverEtiqueta: "◀ Canales" };

const gremioDe = (interaction) => interaction.guild?.name || "";

const resultado = (interaction, titulo, { detalle = "", color = COLOR_EXITO, volverId, volverEtiqueta } = {}) =>
    buildResultadoSeerr({ titulo, detalle, color, gremio: gremioDe(interaction), volverId, volverEtiqueta });

const mostrarHome = (interaction) =>
    responderPantallaAdmin(interaction, () => buildSeerrHome(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });

const mostrarCanales = (interaction, pagina = 0) =>
    responderPantallaAdmin(interaction, () => buildSeerrCanales(interaction.guildId, { pagina, gremio: gremioDe(interaction) }), {
        edicion: true,
    });

async function probarConexion(interaction, guildId) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let result;
    try {
        result = await seerrClient.testConnection(guildId);
    } catch (e) {
        result = { ok: false, error: e.message };
    }
    await interaction.editReply(buildResultadoTest(result, { gremio: gremioDe(interaction) }));
    return true;
}

async function alternarAvisos(interaction, guildId) {
    const activo = !guildSettings.getSettings(guildId).seerr.avisar_disponible;
    guildSettings.setSetting(guildId, "seerr.avisar_disponible", activo);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "seerr.avisos", details: { activo } });
    await mostrarHome(interaction);
    return true;
}

async function selectorCanalPermitido(interaction) {
    await responderPantallaAdmin(interaction, () => buildPromptCanal({ gremio: gremioDe(interaction) }), {
        edicion: false,
        efimero: true,
    });
    return true;
}

async function quitarRestriccionCanales(interaction, guildId) {
    seerrClient.clearAllowedChannels(guildId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "seerr.channels.clear" });
    await responderPantallaAdmin(
        interaction,
        () =>
            resultado(interaction, "✅ Sin restricción", {
                detalle: "Se puede pedir/buscar en Seerr en cualquier canal.",
                ...VOLVER_CANALES,
            }),
        { edicion: true },
    );
    return true;
}

async function handleSeerrButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;

    if (id === "paneladmin_seerr_home" || paginaDeId(PAGINAS_SEERR_HOME, id) !== null) {
        await mostrarHome(interaction);
        return true;
    }
    if (id === ID_CANALES) {
        await mostrarCanales(interaction);
        return true;
    }
    const paginaCanales = paginaDeId(PAGINAS_SEERR_CANALES, id);
    if (paginaCanales !== null) {
        await mostrarCanales(interaction, paginaCanales);
        return true;
    }
    if (id === "paneladmin_seerr_test") return probarConexion(interaction, guildId);
    if (id === "paneladmin_seerr_avisos") return alternarAvisos(interaction, guildId);
    if (id === "paneladmin_seerr_limit") {
        await interaction.showModal(
            simpleModal("paneladmin_seerr_limit_modal", "Límite diario de peticiones IA", [
                { id: "limit", label: "Peticiones por persona y día (0 = sin límite)", placeholder: "5" },
            ]),
        );
        return true;
    }
    if (id === "paneladmin_seerr_channel_add") return selectorCanalPermitido(interaction);
    if (id === "paneladmin_seerr_channel_remove") {
        await interaction.showModal(
            modalConCampos("paneladmin_seerr_channel_remove_modal", "Quitar canal permitido", [
                { id: "channel_id", label: "Canal a quitar", tipo: "canal" },
            ]),
        );
        return true;
    }
    if (id === "paneladmin_seerr_channel_clear") return quitarRestriccionCanales(interaction, guildId);
    return false;
}

async function handleSeerrChannelSelect(interaction) {
    if (interaction.customId !== "paneladmin_seerr_channel_add_select") return false;
    const channelId = interaction.values[0];
    const channel = interaction.guild?.channels?.cache?.get(channelId);
    seerrClient.addAllowedChannel(interaction.guildId, channelId, channel?.name || "");
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "seerr.channels.add",
        details: { channelId },
    });
    await responderPantallaAdmin(
        interaction,
        () =>
            resultado(interaction, "✅ Seerr permitido", {
                detalle: `Se puede pedir/buscar en <#${channelId}>.`,
                ...VOLVER_CANALES,
            }),
        { edicion: true },
    );
    return true;
}

async function handleSeerrModal(interaction) {
    if (interaction.customId === "paneladmin_seerr_channel_remove_modal") {
        const channelId = canalElegido(interaction.fields, "channel_id");
        if (!channelId) {
            await responderFormulario(interaction, () =>
                resultado(interaction, "Elige un canal.", { color: COLOR_AVISO, ...VOLVER_CANALES }),
            );
            return true;
        }
        seerrClient.removeAllowedChannel(interaction.guildId, channelId);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "seerr.channels.remove",
            details: { channelId },
        });
        await responderFormulario(interaction, () =>
            resultado(interaction, "✅ Canal quitado", {
                detalle: `Se ha quitado <#${channelId}> de la lista de Seerr.`,
                ...VOLVER_CANALES,
            }),
        );
        return true;
    }

    if (interaction.customId === "paneladmin_seerr_limit_modal") {
        const raw = interaction.fields.getTextInputValue("limit").trim();
        const num = Number(raw);
        // Son peticiones: solo enteros (2,5 peticiones no tiene sentido).
        if (!Number.isInteger(num) || num < 0) {
            await responderFormulario(interaction, () =>
                resultado(interaction, "❌ Límite no válido", {
                    detalle: "Pon un número entero, 0 o más.",
                    color: COLOR_ERROR,
                }),
            );
            return true;
        }
        guildSettings.setSetting(interaction.guildId, "seerr.daily_request_limit", num);
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "seerr.limit.set",
            details: { limit: num },
        });
        await responderFormulario(interaction, () =>
            resultado(interaction, "✅ Límite diario guardado", {
                detalle: `Límite diario de peticiones IA: ${num || "sin límite"}.`,
            }),
        );
        return true;
    }

    return false;
}

module.exports = { handleSeerrButton, handleSeerrChannelSelect, handleSeerrModal };
