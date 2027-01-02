// Panel admin → Niveles → 🚫 Ignorados (#1351): canales y roles sin XP y multiplicadores de XP por canal, en filas
// de Components V2 con su acción y paginadas, con su cabecera dibujada. Mismos ids, modales, validaciones y auditoría;
// los formularios abiertos desde una página vuelven a esa página con su aviso.
const { ActionRowBuilder, ButtonStyle, ChannelSelectMenuBuilder, RoleSelectMenuBuilder, ChannelType } = require("discord.js");
const xp = require("../../systems/xpSystem");
const adminAudit = require("../../systems/adminAudit");
const { modalConCampos, simpleModal, canalElegido, rolElegido } = require("../common");
const { efimero } = require("../../discord/respuestas");
const { fmtNumero } = require("../../core/formato");
const {
    pantallaAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton,
    fila,
    filaBotones,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
    filaPaginasTexto,
    paginaDeId,
} = require("../pantallaAdmin");

const MULTIPLICADOR_MAX = 10;
const PAGINAS_IGNORADOS = "paneladmin_levels_ignored_p_";
const PREFIJO_QUITAR_CANAL = "paneladmin_levels_ignored_chrm_";
const PREFIJO_QUITAR_ROL = "paneladmin_levels_ignored_rolerm_";
const PREFIJO_EDITAR_MULT = "paneladmin_levels_mult_edit_";
const OPCIONES_IGNORADOS = { tamano: 5, presupuesto: 1500, textoDe: textoFilaAdmin };
const gremioDe = (interaction) => interaction.guild?.name || "";

const plural = (n, singular, pluralForm) => `${fmtNumero(n)} ${Number(n) === 1 ? singular : pluralForm}`;

function accionFila(customId, etiqueta, estilo) {
    return { customId, etiqueta, estilo };
}

/** Filas de la pantalla: un canal ignorado, un rol sin XP o un multiplicador de canal, cada uno con su acción. */
function itemsIgnorados(guildId) {
    const canales = xp.getIgnoredChannels(guildId).map((c) => ({
        tipo: "canal",
        id: c.channelId,
        titulo: `🚫 <#${c.channelId}>`,
        resumen: "Canal ignorado: no da XP ni cuenta mensajes",
        accion: accionFila(`${PREFIJO_QUITAR_CANAL}${c.channelId}`, "➖ Quitar", ButtonStyle.Secondary),
    }));
    const roles = xp.getIgnoredRoles(guildId).map((r) => ({
        tipo: "rol",
        id: r.roleId,
        titulo: `🎭 <@&${r.roleId}>`,
        resumen: "Rol sin XP: quien lo tenga no gana XP",
        accion: accionFila(`${PREFIJO_QUITAR_ROL}${r.roleId}`, "➖ Quitar", ButtonStyle.Secondary),
    }));
    const mult = xp.getMultiplicadoresCanal(guildId).map((m) => ({
        tipo: "mult",
        id: m.channelId,
        titulo: `✖️ <#${m.channelId}> · ×${m.multiplicador}`,
        resumen: "Multiplicador de XP del canal",
        accion: accionFila(`${PREFIJO_EDITAR_MULT}${m.channelId}`, "✏️ Editar", ButtonStyle.Primary),
    }));
    return [...canales, ...roles, ...mult];
}

function resumenCuentas(items) {
    if (!items.length) return "No hay canales ni roles ignorados ni multiplicadores.";
    const cuenta = (tipo) => items.filter((item) => item.tipo === tipo).length;
    return `${plural(cuenta("canal"), "canal", "canales")} · ${plural(cuenta("rol"), "rol sin XP", "roles sin XP")} · ${plural(cuenta("mult"), "multiplicador", "multiplicadores")}`;
}

const filaIgnorado = (item) =>
    fila({ titulo: item.titulo, resumen: item.resumen, boton: boton(item.accion.customId, item.accion.etiqueta, item.accion.estilo) });

/** Pantalla V2 de Ignorados: filas paginadas con su acción, botones generales y vuelta a Niveles y al panel. */
function buildIgnorados(guildId, { pagina = 0, aviso = "", gremio = "" } = {}) {
    const items = itemsIgnorados(guildId);
    const pag = paginarFilasAdmin(items, pagina, OPCIONES_IGNORADOS);
    const filas = [
        filaBotones(
            boton("paneladmin_levels_ignored_add", "➕ Ignorar canal", ButtonStyle.Primary),
            boton("paneladmin_levels_ignored_remove", "➖ Quitar", ButtonStyle.Secondary),
            boton("paneladmin_levels_ignored_clear", "🧹 Limpiar", ButtonStyle.Danger),
            boton("paneladmin_levels_ignored_role_add", "🎭 Rol sin XP", ButtonStyle.Primary),
            boton("paneladmin_levels_ignored_role_remove", "🎭 Quitar rol", ButtonStyle.Secondary),
        ),
        filaBotones(
            boton("paneladmin_levels_ignored_mult", "✖️ Multiplicador de canal", ButtonStyle.Primary),
            boton("paneladmin_levels_home", "◀ Niveles", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_IGNORADOS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 🚫 Canales y roles ignorados",
        tituloDibujo: "IGNORADOS · XP",
        detalle: "Canales y roles sin XP y multiplicadores por canal",
        gremio,
        bloques: [aviso, resumenCuentas(items)].filter(Boolean),
        elementos: pag.items.map(filaIgnorado),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

const pantallaIgnorados = (guildId, pagina = 0) => buildIgnorados(guildId, { pagina });

function paginaDe(items, coincide) {
    return items.some(coincide) ? paginaDeItemAdmin(items, coincide, OPCIONES_IGNORADOS) : 0;
}

async function repintar(interaction, guildId, { pagina = 0, aviso = "" } = {}) {
    const gremio = gremioDe(interaction);
    await responderPantallaAdmin(interaction, () => buildIgnorados(guildId, { pagina, aviso, gremio }), { edicion: true });
}

async function pedirControl(interaction, filaControl, texto) {
    await interaction.reply(
        pantallaAdmin({
            seccion: "niveles",
            gremio: gremioDe(interaction),
            sinDibujo: true,
            efimero: true,
            bloques: [texto],
            filas: [filaControl, filaBotones(boton("paneladmin_levels_ignored", "◀ Ignorados", ButtonStyle.Secondary))],
        }),
    );
}

async function pedirCanal(interaction, customId, texto) {
    const filaCanal = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId(customId)
            .setPlaceholder("Selecciona canal")
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice),
    );
    await pedirControl(interaction, filaCanal, texto);
}

async function quitarCanalFila(interaction, channelId) {
    const guildId = interaction.guildId;
    const items = itemsIgnorados(guildId);
    const coincide = (item) => item.tipo === "canal" && String(item.id) === String(channelId);
    const existia = items.some(coincide);
    const pagina = paginaDe(items, coincide);
    if (existia) xp.removeIgnoredChannel(guildId, channelId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.ignored.remove", details: { channelId } });
    await repintar(interaction, guildId, {
        pagina,
        aviso: existia ? "✅ Canal quitado de ignorados." : "Ese canal ya no estaba en ignorados.",
    });
    return true;
}

async function quitarRolFila(interaction, roleId) {
    const guildId = interaction.guildId;
    const items = itemsIgnorados(guildId);
    const coincide = (item) => item.tipo === "rol" && String(item.id) === String(roleId);
    const pagina = paginaDe(items, coincide);
    const quitado = items.some(coincide) && xp.removeIgnoredRole(guildId, roleId);
    if (quitado)
        adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.ignored_role.remove", details: { roleId } });
    await repintar(interaction, guildId, {
        pagina,
        aviso: quitado ? "✅ Rol quitado: vuelve a ganar XP." : "Ese rol no estaba en la lista.",
    });
    return true;
}

async function editarMultFila(interaction, channelId) {
    const actual = xp.getMultiplicadoresCanal(interaction.guildId).find((m) => String(m.channelId) === String(channelId));
    await interaction.showModal(
        simpleModal(`paneladmin_levels_mult_modal_${channelId}`, "Multiplicador de XP del canal", [
            {
                id: "multiplicador",
                label: `Multiplicador (0 a ${MULTIPLICADOR_MAX}; 1 = normal)`,
                value: String(actual?.multiplicador ?? 1),
            },
        ]),
    );
    return true;
}

const ACCIONES = {
    paneladmin_levels_ignored: (interaction) => repintar(interaction, interaction.guildId, { pagina: 0 }),
    paneladmin_levels_ignored_add: (interaction) =>
        pedirCanal(interaction, "paneladmin_levels_ignored_add_select", "Selecciona canal a ignorar:"),
    paneladmin_levels_ignored_remove: (interaction) =>
        interaction.showModal(
            modalConCampos("paneladmin_levels_ignored_remove_modal", "Quitar canal ignorado", [
                { id: "channel_id", label: "Canal a quitar", tipo: "canal" },
            ]),
        ),
    paneladmin_levels_ignored_clear: async (interaction) => {
        xp.clearIgnoredChannels(interaction.guildId);
        adminAudit.logAdminAction({ guildId: interaction.guildId, actorId: interaction.user.id, action: "xp.ignored.clear" });
        await repintar(interaction, interaction.guildId, { pagina: 0, aviso: "✅ Canales ignorados limpiados." });
    },
    paneladmin_levels_ignored_role_add: (interaction) => {
        const filaRol = new ActionRowBuilder().addComponents(
            new RoleSelectMenuBuilder()
                .setCustomId("paneladmin_levels_ignored_role_select")
                .setPlaceholder("Selecciona rol")
                .setMinValues(1)
                .setMaxValues(1),
        );
        return pedirControl(interaction, filaRol, "Quien tenga este rol no ganará XP (texto ni voz):");
    },
    paneladmin_levels_ignored_role_remove: (interaction) =>
        interaction.showModal(
            modalConCampos("paneladmin_levels_ignored_role_remove_modal", "Quitar rol sin XP", [
                { id: "role_id", label: "Rol a quitar", tipo: "rol" },
            ]),
        ),
    paneladmin_levels_ignored_mult: (interaction) =>
        pedirCanal(interaction, "paneladmin_levels_mult_select", "Selecciona el canal al que ponerle multiplicador de XP:"),
};

async function botonIgnorados(interaction) {
    const id = interaction.customId;
    const pagina = paginaDeId(PAGINAS_IGNORADOS, id);
    if (pagina !== null) {
        await repintar(interaction, interaction.guildId, { pagina });
        return true;
    }
    if (id.startsWith(PREFIJO_QUITAR_CANAL)) return quitarCanalFila(interaction, id.slice(PREFIJO_QUITAR_CANAL.length));
    if (id.startsWith(PREFIJO_QUITAR_ROL)) return quitarRolFila(interaction, id.slice(PREFIJO_QUITAR_ROL.length));
    if (id.startsWith(PREFIJO_EDITAR_MULT)) return editarMultFila(interaction, id.slice(PREFIJO_EDITAR_MULT.length));
    const accion = ACCIONES[id];
    if (!accion) return false;
    await accion(interaction);
    return true;
}

/** "1,5" o "1.5" → 1.5; null si no es un número entre 0 y MULTIPLICADOR_MAX. */
function leerMultiplicador(texto) {
    const n = Number(String(texto).trim().replace(",", "."));
    return String(texto).trim() !== "" && Number.isFinite(n) && n >= 0 && n <= MULTIPLICADOR_MAX ? Math.round(n * 100) / 100 : null;
}

async function quitarCanalModal(interaction) {
    const guildId = interaction.guildId;
    const channelId = canalElegido(interaction.fields, "channel_id");
    if (!channelId) {
        await interaction.reply(efimero("Elige un canal."));
        return true;
    }
    const items = itemsIgnorados(guildId);
    const coincide = (item) => item.tipo === "canal" && String(item.id) === String(channelId);
    const pagina = paginaDe(items, coincide);
    xp.removeIgnoredChannel(guildId, channelId);
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.ignored.remove", details: { channelId } });
    await responderFormulario(interaction, () =>
        buildIgnorados(guildId, { pagina, aviso: "✅ Canal quitado de ignorados.", gremio: gremioDe(interaction) }),
    );
    return true;
}

async function quitarRolModal(interaction) {
    const guildId = interaction.guildId;
    const roleId = rolElegido(interaction.fields, "role_id");
    if (!roleId) {
        await interaction.reply(efimero("Elige un rol."));
        return true;
    }
    const items = itemsIgnorados(guildId);
    const coincide = (item) => item.tipo === "rol" && String(item.id) === String(roleId);
    const pagina = paginaDe(items, coincide);
    const quitado = xp.removeIgnoredRole(guildId, roleId);
    if (quitado)
        adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "xp.ignored_role.remove", details: { roleId } });
    const aviso = quitado ? "✅ Rol quitado: vuelve a ganar XP." : "Ese rol no estaba en la lista.";
    await responderFormulario(interaction, () => buildIgnorados(guildId, { pagina, aviso, gremio: gremioDe(interaction) }));
    return true;
}

async function guardarMultiplicador(interaction, guildId, channelId) {
    const multiplicador = leerMultiplicador(interaction.fields.getTextInputValue("multiplicador"));
    if (multiplicador === null) {
        await interaction.reply(efimero(`Valor inválido: un número entre 0 y ${MULTIPLICADOR_MAX} (1 = normal, 0 = canal ignorado).`));
        return true;
    }
    const items = itemsIgnorados(guildId);
    const coincide = (item) => item.tipo === "mult" && String(item.id) === String(channelId);
    // Si el multiplicador pasa a 1 la fila desaparece: la página se busca en la lista de antes de guardar.
    const pagina = paginaDe(items, coincide);
    xp.setMultiplicadorCanal(guildId, channelId, multiplicador);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "xp.channel_multiplier",
        details: { channelId, multiplicador },
    });
    const aviso = multiplicador === 1 ? `✅ <#${channelId}> vuelve a ×1.` : `✅ <#${channelId}> da ×${multiplicador} de XP.`;
    await responderFormulario(interaction, () => buildIgnorados(guildId, { pagina, aviso, gremio: gremioDe(interaction) }));
    return true;
}

async function modal(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    if (id === "paneladmin_levels_ignored_remove_modal") return quitarCanalModal(interaction);
    if (id === "paneladmin_levels_ignored_role_remove_modal") return quitarRolModal(interaction);
    const mult = /^paneladmin_levels_mult_modal_(\d+)$/.exec(id);
    if (mult) return guardarMultiplicador(interaction, guildId, mult[1]);
    return false;
}

async function selectCanal(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_levels_ignored_add_select") {
        const channelId = interaction.values[0];
        const ch = interaction.guild.channels.cache.get(channelId);
        xp.addIgnoredChannel(interaction.guildId, channelId, ch?.name || "");
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "xp.ignored.add",
            details: { channelId },
        });
        await interaction.reply(efimero(`✅ Canal ignorado: <#${channelId}>`));
        return true;
    }
    // El multiplicador se pide en un modal (se puede abrir desde un select): el canal va en su id.
    if (id === "paneladmin_levels_mult_select") {
        await interaction.showModal(
            simpleModal(`paneladmin_levels_mult_modal_${interaction.values[0]}`, "Multiplicador de XP del canal", [
                { id: "multiplicador", label: `Multiplicador (0 a ${MULTIPLICADOR_MAX}; 1 = normal)`, value: "1" },
            ]),
        );
        return true;
    }
    return false;
}

async function selectRol(interaction) {
    if (interaction.customId !== "paneladmin_levels_ignored_role_select") return false;
    const roleId = interaction.values[0];
    xp.addIgnoredRole(interaction.guildId, roleId, interaction.guild.roles.cache.get(roleId)?.name || "");
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "xp.ignored_role.add",
        details: { roleId },
    });
    await interaction.reply(efimero(`✅ <@&${roleId}> ya no gana XP.`));
    return true;
}

module.exports = { boton: botonIgnorados, modal, selectCanal, selectRol, pantallaIgnorados };
