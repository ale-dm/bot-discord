// Panel admin → Niveles → 👤 Usuarios (#1351): ajustar, consultar o resetear la XP de alguien y su multiplicador de
// coste, en filas de Components V2 con su botón. La confirmación y el resultado del reset siguen en V2 con vuelta.
const { ButtonStyle, MessageFlags } = require("discord.js");
const xp = require("../../systems/xpSystem");
const xpEnvios = require("../../discord/envios/xp");
const adminAudit = require("../../systems/adminAudit");
const { modalConCampos, usuarioElegido } = require("../common");
const {
    COLOR_EXITO,
    COLOR_NEUTRO,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton: botonAdmin,
    fila,
    filaBotones,
} = require("../pantallaAdmin");
const { asegurar } = require("../../systems/miembrosPresentes");

const gremioDe = (interaction) => interaction.guild?.name || "";
const volverUsuarios = { volverId: "paneladmin_levels_users", volverEtiqueta: "◀ Usuarios" };

const ACCIONES_USUARIOS = [
    {
        customId: "paneladmin_levels_user_adjust",
        titulo: "± Ajustar XP",
        resumen: "Suma o resta XP a una persona y anuncia si sube de nivel",
        etiqueta: "✏️ Abrir",
        estilo: ButtonStyle.Primary,
    },
    {
        customId: "paneladmin_levels_user_reset",
        titulo: "🔄 Resetear XP",
        resumen: "Borra el nivel, la XP y la racha de una persona (pide confirmación)",
        etiqueta: "🔄 Resetear",
        estilo: ButtonStyle.Danger,
    },
    {
        customId: "paneladmin_levels_user_view",
        titulo: "👤 Ver perfil XP",
        resumen: "Nivel, XP, ranking y multiplicador de coste de una persona",
        etiqueta: "👤 Ver",
        estilo: ButtonStyle.Secondary,
    },
    {
        customId: "paneladmin_levels_user_mult",
        titulo: "⚙️ Multiplicador de coste",
        resumen: "Lo que cuesta subir de nivel: 1 = normal; 0 lo quita",
        etiqueta: "✏️ Editar",
        estilo: ButtonStyle.Secondary,
    },
];

// Los formularios que abren los botones de la vista de usuarios.
const MODALES_USUARIOS = new Map([
    [
        "paneladmin_levels_user_adjust",
        () =>
            modalConCampos("paneladmin_levels_user_adjust_modal", "Ajustar XP", [
                { id: "user_id", label: "Persona", tipo: "usuario" },
                { id: "amount", label: "Cantidad (+ o -)", placeholder: "150 o -200" },
            ]),
    ],
    [
        "paneladmin_levels_user_reset",
        () => modalConCampos("paneladmin_levels_user_reset_modal", "Reset XP", [{ id: "user_id", label: "Persona", tipo: "usuario" }]),
    ],
    [
        "paneladmin_levels_user_view",
        () => modalConCampos("paneladmin_levels_user_view_modal", "Ver perfil XP", [{ id: "user_id", label: "Persona", tipo: "usuario" }]),
    ],
    [
        "paneladmin_levels_user_mult",
        () =>
            modalConCampos("paneladmin_levels_user_mult_modal", "Multiplicador de coste XP", [
                { id: "user_id", label: "Persona", tipo: "usuario" },
                { id: "multiplier", label: "Multiplicador (1 = normal, 0 quita)", placeholder: "1" },
            ]),
    ],
]);

function buildUsuarios(gremio = "") {
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 👤 Gestión XP usuarios",
        tituloDibujo: "USUARIOS · XP",
        detalle: "Ajustar, consultar, resetear o cambiar el multiplicador",
        gremio,
        bloques: ["Ajusta, consulta o resetea la XP de alguien."],
        elementos: ACCIONES_USUARIOS.map((accion) =>
            fila({
                titulo: accion.titulo,
                resumen: accion.resumen,
                boton: botonAdmin(accion.customId, accion.etiqueta, accion.estilo),
            }),
        ),
        filas: [
            filaBotones(
                botonAdmin("paneladmin_levels_home", "◀ Niveles", ButtonStyle.Secondary),
                botonAdmin("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

async function vistaUsuarios(interaction) {
    const gremio = gremioDe(interaction);
    await responderPantallaAdmin(interaction, () => buildUsuarios(gremio), { edicion: true });
    return true;
}

async function confirmarReset(interaction, id) {
    const guildId = interaction.guildId;
    const userId = id.replace("paneladmin_levels_confirm_reset_", "");
    xp.resetUser(guildId, userId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.user.reset", details: { userId } });
    await interaction.update(
        pantallaResultadoAdmin({
            titulo: "✅ XP reseteada",
            detalle: `<@${userId}> reseteado.`,
            color: COLOR_EXITO,
            gremio: gremioDe(interaction),
            ...volverUsuarios,
        }),
    );
    return true;
}

async function cancelarReset(interaction) {
    await interaction.update(
        pantallaResultadoAdmin({
            titulo: "❌ Acción cancelada",
            color: COLOR_NEUTRO,
            gremio: gremioDe(interaction),
            ...volverUsuarios,
        }),
    );
    return true;
}

async function boton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_levels_users") return vistaUsuarios(interaction);
    const crearModal = MODALES_USUARIOS.get(id);
    if (crearModal) {
        await interaction.showModal(crearModal());
        return true;
    }
    if (id === "paneladmin_levels_cancel") return cancelarReset(interaction);
    if (id.startsWith("paneladmin_levels_confirm_reset_")) return confirmarReset(interaction, id);
    return false;
}

async function modalAjustar(interaction) {
    const guildId = interaction.guildId;
    const userId = usuarioElegido(interaction.fields, "user_id");
    const amount = parseInt(interaction.fields.getTextInputValue("amount"), 10);
    if (!/^\d{17,19}$/.test(userId) || isNaN(amount)) {
        await interaction.reply({ content: "ID o cantidad inválida.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const resultado = await xp.adjustUserXp(interaction.guild, userId, amount);
    await xpEnvios.procesarResultadoXp(interaction.guild, userId, resultado);
    const p = xp.getProfile(guildId, userId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.user.adjust", details: { userId, amount } });
    await interaction.reply({ content: `✅ XP ajustada. LVL ${p.nivel}, total ${p.xp_total}.`, flags: MessageFlags.Ephemeral });
    return true;
}

async function modalConfirmarReset(interaction) {
    const userId = usuarioElegido(interaction.fields, "user_id");
    if (!/^\d{17,19}$/.test(userId)) {
        await interaction.reply({ content: "ID inválido.", flags: MessageFlags.Ephemeral });
        return true;
    }
    await responderFormulario(interaction, () =>
        pantallaConfirmacionAdmin({
            titulo: "¿Confirmar reseteo de XP?",
            detalle: `Esto borra el nivel, XP y racha de <@${userId}> de forma irreversible.`,
            confirmarId: `paneladmin_levels_confirm_reset_${userId}`,
            cancelarId: "paneladmin_levels_cancel",
            gremio: gremioDe(interaction),
            ...volverUsuarios,
        }),
    );
    return true;
}

function buildPerfilXp(userId, p, mult, gremio = "") {
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 👤 Perfil XP",
        tituloDibujo: "PERFIL XP",
        detalle: "Nivel, XP, ranking y multiplicador de coste",
        gremio,
        bloques: [
            `<@${userId}>`,
            `**LVL ${p.nivel}**`,
            `XP nivel: **${p.xp}/${p.xp_need}** · XP total: **${p.xp_total}**`,
            `Ranking: **${p.rank ? `#${p.rank}` : "Sin puesto"}** · multiplicador de coste: **x${mult}**`,
        ],
        filas: [filaBotones(botonAdmin("paneladmin_levels_users", "◀ Usuarios", ButtonStyle.Secondary))],
    });
}

async function modalVerPerfil(interaction) {
    const guildId = interaction.guildId;
    const userId = usuarioElegido(interaction.fields, "user_id");
    if (!/^\d{17,19}$/.test(userId)) {
        await interaction.reply({ content: "ID inválido.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const p = xp.getProfile(guildId, userId, await asegurar(interaction.guild));
    const mult = xp.getUserCostMultiplier(guildId, userId);
    const gremio = gremioDe(interaction);
    await responderPantallaAdmin(interaction, () => buildPerfilXp(userId, p, mult, gremio), { edicion: false, efimero: true });
    return true;
}

async function modalMultiplicador(interaction) {
    const guildId = interaction.guildId;
    const userId = usuarioElegido(interaction.fields, "user_id");
    const multiplier = parseFloat(interaction.fields.getTextInputValue("multiplier"));
    if (!/^\d{17,19}$/.test(userId) || isNaN(multiplier) || multiplier < 0) {
        await interaction.reply({ content: "ID o multiplicador inválido.", flags: MessageFlags.Ephemeral });
        return true;
    }
    if (multiplier === 0 || multiplier === 1) {
        xp.removeUserCostMultiplier(guildId, userId);
        adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.user.multiplier.clear", details: { userId } });
        await interaction.reply({ content: `✅ Multiplicador de <@${userId}> restablecido a x1.`, flags: MessageFlags.Ephemeral });
        return true;
    }
    // Lo que se guarda puede ser distinto de lo pedido (mínimo 0.01): se enseña lo guardado.
    const guardado = xp.setUserCostMultiplier(guildId, userId, multiplier);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "xp.user.multiplier.set",
        details: { userId, multiplier: guardado },
    });
    await interaction.reply({
        content: `✅ Multiplicador de coste de <@${userId}> ajustado a x${guardado}.`,
        flags: MessageFlags.Ephemeral,
    });
    return true;
}

async function modal(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_levels_user_adjust_modal") return modalAjustar(interaction);
    if (id === "paneladmin_levels_user_reset_modal") return modalConfirmarReset(interaction);
    if (id === "paneladmin_levels_user_view_modal") return modalVerPerfil(interaction);
    if (id === "paneladmin_levels_user_mult_modal") return modalMultiplicador(interaction);
    return false;
}

module.exports = { boton, modal };
