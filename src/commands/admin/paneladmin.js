const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require("discord.js");
const { createLogger } = require("../../core/logger");
const { interaccionV2 } = require("../../paneles/v2");

const log = createLogger("PanelAdmin");
const { isAdmin } = require("../../adminPanel/common");
const { handleInicioButton, construirPortada } = require("../../adminPanel/intermedias");
const { responderPantallaAdmin } = require("../../adminPanel/pantallaAdmin");
const { handleBankButton, handleBankModal, handleBankUserSelect } = require("../../adminPanel/bank");
const {
    handleLevelsButton,
    handleLevelsModal,
    handleRoleSelect: handleLevelsRoleSelect,
    handleStringSelect: handleLevelsStringSelect,
    handleChannelSelect: handleLevelsChannelSelect,
} = require("../../adminPanel/levels");
const { handleSettingsButton, handleSettingsModal, handleSettingsStringSelect } = require("../../adminPanel/settings");
const { handleApuestasButton, handleApuestasChannelSelect, handleApuestasModal } = require("../../adminPanel/apuestas");
const { handleCatalogoButton, handleCatalogoModal } = require("../../adminPanel/catalogo");
const { handleSistemaButton, handleSistemaSelect, handleSistemaModal } = require("../../adminPanel/sistema");
const { handleAuditButton, handleAuditSelect } = require("../../adminPanel/audit");
const {
    handlePlexButton,
    handlePlexUserSelect,
    handlePlexModal,
    handlePlexChannelSelect,
    handlePlexStringSelect,
    handlePlexRoleSelect,
} = require("../../adminPanel/plex");
const { handleSeerrButton, handleSeerrChannelSelect, handleSeerrModal } = require("../../adminPanel/seerr");
const { handleApodosButton, handleApodosUserSelect, handleApodosModal } = require("../../adminPanel/apodos");
const {
    handlePerfilesButton,
    handlePerfilesUserSelect,
    handlePerfilesModal,
    handlePerfilesStringSelect,
} = require("../../adminPanel/perfilesDuende");
const { handleImpuestosButton, handleImpuestosModal } = require("../../adminPanel/impuestos");
const { handleSonidosButton, handleSonidosModal, handleSonidosStringSelect } = require("../../adminPanel/sonidos");
const { handlePaseButton, handlePaseModal, handlePaseStringSelect, handlePaseChannelSelect } = require("../../adminPanel/pase");
const { handleClasificacionButton, handleClasificacionChannelSelect, handleClasificacionModal } = require("../../adminPanel/clasificacion");
const { handleComunidadButton, handleComunidadModal, handleComunidadStringSelect } = require("../../adminPanel/comunidad");
const { handleTicketsButton, handleTicketsModal } = require("../../adminPanel/tickets");
const { handleRolesTempButton, handleRolesTempModal, handleRolesTempSelect } = require("../../adminPanel/rolesTemporales");
const { handleEstadisticasButton, handleEstadisticasSelect } = require("../../adminPanel/estadisticas");
const { handleModeracionButton, handleModeracionModal, handleModeracionSelect } = require("../../adminPanel/moderacion");
const { handleCalendarioButton, handleCalendarioModal, handleCalendarioSelect } = require("../../adminPanel/calendario");
const { handleEleccionesButton, handleEleccionesModal } = require("../../adminPanel/elecciones");
const { handleEconomiaExtraButton, handleEconomiaExtraModal } = require("../../adminPanel/economiaExtra");

/** Avisa de un fallo aunque la interacción ya se haya diferido o respondido (evita «pensando…» colgado). */
async function avisarError(interaction, mensaje, { editarDiferido = false } = {}) {
    const aviso = { content: mensaje, flags: MessageFlags.Ephemeral };
    try {
        if (!interaction.deferred && !interaction.replied) {
            await interaction.reply(aviso);
        } else if (
            interaction.deferred &&
            (editarDiferido || interaction.ephemeral === true) &&
            typeof interaction.editReply === "function"
        ) {
            await interaction.editReply({ content: mensaje });
        } else if (typeof interaction.followUp === "function") {
            await interaction.followUp(aviso);
        } else {
            await interaction.editReply({ content: mensaje });
        }
    } catch (e) {
        log.debug(`No se pudo avisar del error: ${e.message}`);
    }
}

/**
 * Un manejador de componentes del panel. Solo para admins. Si `antes` devuelve true, ya está resuelto. Si no, prueba
 * los pasos en orden y el primero que reconoce la interacción (devuelve true) gana. Un error se avisa en privado.
 */
function manejador(nombre, mensajeError, pasos, antes = null) {
    return async (client, interaction) => {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        try {
            if (!isAdmin(interaction)) {
                await interaction.reply({ content: "No tienes permisos.", flags: MessageFlags.Ephemeral });
                return;
            }
            if (antes && (await antes(client, interaction))) return;
            for (const paso of pasos) {
                if (await paso(interaction)) return;
            }
        } catch (err) {
            log.error(`${nombre} falló (${interaction.customId || "/paneladmin"}):`, err);
            await avisarError(interaction, mensajeError);
        }
    };
}

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["paneladmin_"], method: "handleButton" },
        { types: ["modal"], prefixes: ["paneladmin_"], method: "handleModal" },
        {
            types: ["stringSelect"],
            prefixes: [
                "paneladmin_levels_reward_search_pick_",
                "paneladmin_levels_ventaja_sel",
                "paneladmin_perfiles_",
                "paneladmin_cfg_duende_dicc_",
                "paneladmin_sis_",
                "paneladmin_audit_filtro",
                "paneladmin_plex_",
                "paneladmin_sonidos_",
                "paneladmin_pase_tope_sel",
                "paneladmin_com_",
                "paneladmin_rtemp_",
                "paneladmin_stats_",
                "paneladmin_mod_",
                "paneladmin_cal_",
            ],
            method: "handleStringSelect",
        },
        {
            types: ["userSelect"],
            prefixes: ["paneladmin_bank_", "paneladmin_plex_", "paneladmin_apodos_", "paneladmin_perfiles_"],
            method: "handleUserSelect",
        },
        {
            types: ["roleSelect"],
            prefixes: ["paneladmin_levels_reward_role_", "paneladmin_levels_ignored_role_select", "paneladmin_plex_gordos_rol_"],
            method: "handleRoleSelect",
        },
        {
            types: ["channelSelect"],
            ids: [
                "paneladmin_levels_cfg_channel_select",
                "paneladmin_levels_ignored_add_select",
                "paneladmin_levels_mult_select",
                "paneladmin_plex_novedades_channel_select",
                "paneladmin_plex_channel_add_select",
                "paneladmin_plex_ranking_canal_select",
                "paneladmin_plex_resenas_canal_select",
                "paneladmin_seerr_channel_add_select",
                "paneladmin_apu_canal_select",
                "paneladmin_semanal_canal_select",
                "paneladmin_pase_canal_select",
            ],
            method: "handleChannelSelect",
        },
    ],
    data: new SlashCommandBuilder()
        .setName("paneladmin")
        .setDescription("Panel de administración general (solo admins)")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async run(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        try {
            if (!isAdmin(interaction)) {
                await interaction.reply({ content: "No tienes permisos para usar este comando.", flags: MessageFlags.Ephemeral });
                return;
            }
            await responderPantallaAdmin(interaction, () => construirPortada(interaction), { edicion: false, efimero: true });
        } catch (err) {
            log.error(`run falló (${interaction.customId || "/paneladmin"}):`, err);
            await avisarError(interaction, "Error al abrir panel admin.", { editarDiferido: true });
        }
    },

    handleButton: manejador(
        "handleButton",
        "Error al procesar botón.",
        [
            handleAuditButton,
            handleSettingsButton,
            handleLevelsButton,
            handlePlexButton,
            handleSeerrButton,
            handleBankButton,
            handleApodosButton,
            handlePerfilesButton,
            handleApuestasButton,
            handleCatalogoButton,
            handleSistemaButton,
            handleImpuestosButton,
            handleClasificacionButton,
            handleComunidadButton,
            handleTicketsButton,
            handleSonidosButton,
            handlePaseButton,
            handleRolesTempButton,
            handleEstadisticasButton,
            handleModeracionButton,
            handleCalendarioButton,
            handleEleccionesButton,
            handleEconomiaExtraButton,
        ],
        async (client, interaction) => handleInicioButton(interaction),
    ),

    handleModal: manejador("handleModal", "Error al procesar formulario.", [
        handleLevelsModal,
        handleSettingsModal,
        handlePlexModal,
        handleSonidosModal,
        handlePaseModal,
        handleSeerrModal,
        handleBankModal,
        handleApodosModal,
        handlePerfilesModal,
        handleCatalogoModal,
        handleApuestasModal,
        handleSistemaModal,
        handleImpuestosModal,
        handleClasificacionModal,
        handleComunidadModal,
        handleTicketsModal,
        handleRolesTempModal,
        handleModeracionModal,
        handleCalendarioModal,
        handleEleccionesModal,
        handleEconomiaExtraModal,
    ]),

    handleUserSelect: manejador("handleUserSelect", "Error al procesar selector.", [
        handleBankUserSelect,
        handlePlexUserSelect,
        handleApodosUserSelect,
        handlePerfilesUserSelect,
    ]),

    // El último de cada selector no mira si reconoce la interacción: es el de respaldo.
    handleRoleSelect: manejador("handleRoleSelect", "Error al procesar roles.", [handlePlexRoleSelect, handleLevelsRoleSelect]),

    handleChannelSelect: manejador("handleChannelSelect", "Error al procesar canales.", [
        handleLevelsChannelSelect,
        handlePlexChannelSelect,
        handleSeerrChannelSelect,
        handleApuestasChannelSelect,
        handleClasificacionChannelSelect,
        handlePaseChannelSelect,
    ]),

    handleStringSelect: manejador("handleStringSelect", "Error al procesar selector.", [
        handleAuditSelect,
        handleSettingsStringSelect,
        handlePerfilesStringSelect,
        handleSistemaSelect,
        handlePlexStringSelect,
        handleSonidosStringSelect,
        handlePaseStringSelect,
        handleComunidadStringSelect,
        handleRolesTempSelect,
        handleEstadisticasSelect,
        handleModeracionSelect,
        handleCalendarioSelect,
        handleLevelsStringSelect,
    ]),
};
