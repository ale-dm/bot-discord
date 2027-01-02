// Panel admin → Niveles → 🎭 Recompensas: roles que se dan al llegar a un nivel (por selector, por
// búsqueda de nombre o por ID) y su descripción.
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    RoleSelectMenuBuilder,
    StringSelectMenuBuilder,
    MessageFlags,
} = require("discord.js");
const xp = require("../../systems/xpSystem");
const { simpleModal, modalConCampos, rolElegido, auditar } = require("../common");
const { paginaDeLista, paginaDeTexto, filaPaginasTexto, paginaDeId } = require("../../paneles/menuPaginado");
const { CacheLimitada } = require("../../core/cacheLimitada");

const rewardSearchSessions = new CacheLimitada({ max: 200 });

function buildRewardRoleSearchPayload(guild, userId, nivel, page = 0) {
    const key = `${guild.id}:${userId}:${nivel}`;
    const session = rewardSearchSessions.get(key);
    if (!session) {
        return { content: "Sesión caducada. Repite la búsqueda.", components: [], flags: MessageFlags.Ephemeral };
    }

    const allRoleIds = session.roleIds || [];
    const pageSize = 25;
    const pag = paginaDeLista(allRoleIds, page, { tamano: pageSize });
    const maxPage = pag.paginas - 1;
    const safePage = pag.pagina;
    const sliceIds = pag.items;
    const options = sliceIds
        .map((roleId) => guild.roles.cache.get(roleId))
        .filter(Boolean)
        .map((role) => ({ label: role.name.slice(0, 100), value: role.id }));

    const rows = [];
    if (options.length > 0) {
        rows.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId(`paneladmin_levels_reward_search_pick_${nivel}`)
                    .setPlaceholder(`Rol para LVL ${nivel} (${safePage + 1}/${maxPage + 1})`)
                    .setMinValues(1)
                    .setMaxValues(1)
                    .addOptions(options),
            ),
        );
    }

    rows.push(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`paneladmin_levels_reward_search_page_${nivel}_${safePage - 1}`)
                .setLabel("◀")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(safePage <= 0),
            new ButtonBuilder()
                .setCustomId(`paneladmin_levels_reward_search_page_${nivel}_${safePage + 1}`)
                .setLabel("▶")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(safePage >= maxPage),
        ),
    );

    if (options.length === 0) {
        return { content: `No encontré roles para "${session.query}"`, components: rows, flags: MessageFlags.Ephemeral };
    }

    return {
        content: `Resultados para "${session.query}" (LVL ${nivel})`,
        components: rows,
        flags: MessageFlags.Ephemeral,
    };
}

const PRESUPUESTO_RECOMPENSAS = 3300;
const LINEA_PAGINAS_RECOMPENSAS = "paneladmin_levels_rewards_p_";

async function vistaRecompensas(interaction, pagina = 0) {
    const rewards = xp.getRewards(interaction.guildId);
    const lines = rewards.length
        ? rewards
              .map((r) => `• **LVL ${r.nivel}** → <@&${r.roleId}>${r.descripcion ? ` — ${r.emoji || "🔓"} ${r.descripcion}` : ""}`)
              .join("\n")
        : "No hay recompensas configuradas.";
    const pag = paginaDeTexto(lines, PRESUPUESTO_RECOMPENSAS, pagina);
    const embed = new EmbedBuilder()
        .setTitle("🎭 Recompensas de niveles")
        .setDescription(pag.texto)
        .addFields({
            name: "No aparece un rol",
            value: "Usa **Añadir por ID** para asignarlo por mención/ID cuando no salga en el selector.",
        })
        .setColor(0x9b59b6);
    if (pag.paginas > 1) embed.setFooter({ text: `Página ${pag.pagina + 1}/${pag.paginas}` });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_levels_reward_add").setLabel("➕ Añadir/editar").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("paneladmin_levels_reward_search").setLabel("🔎 Buscar rol").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_levels_reward_add_manual").setLabel("🆔 Añadir por ID").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_levels_reward_remove").setLabel("🗑️ Quitar").setStyle(ButtonStyle.Danger),
    );
    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_levels_reward_desc").setLabel("📝 Descripción").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_levels_home").setLabel("◀ Niveles").setStyle(ButtonStyle.Secondary),
    );
    const paginas = filaPaginasTexto(LINEA_PAGINAS_RECOMPENSAS, pag);
    await interaction.update({ embeds: [embed], components: paginas ? [row, row2, paginas] : [row, row2] });
    return true;
}

// Los formularios que abren los botones de la vista de recompensas.
const MODALES_RECOMPENSAS = new Map([
    [
        "paneladmin_levels_reward_add",
        () => simpleModal("paneladmin_levels_reward_add_modal", "Añadir recompensa", [{ id: "nivel", label: "Nivel", placeholder: "30" }]),
    ],
    [
        "paneladmin_levels_reward_desc",
        () =>
            modalConCampos("paneladmin_levels_reward_desc_modal", "Descripción de una recompensa", [
                { id: "nivel", label: "Nivel", placeholder: "12" },
                { id: "role_id", label: "Rol", tipo: "rol" },
                { id: "emoji", label: "Emoji (opcional)", placeholder: "🚶", required: false },
                {
                    id: "descripcion",
                    label: "Qué desbloquea (vacío = es un rango)",
                    placeholder: "Mover usuarios entre canales de voz",
                    required: false,
                },
            ]),
    ],
    [
        "paneladmin_levels_reward_remove",
        () =>
            modalConCampos("paneladmin_levels_reward_remove_modal", "Quitar recompensa", [
                { id: "nivel", label: "Nivel", placeholder: "30" },
                { id: "role_id", label: "Rol a quitar (vacío = todos en ese nivel)", tipo: "rol", required: false },
            ]),
    ],
    [
        "paneladmin_levels_reward_search",
        () =>
            simpleModal("paneladmin_levels_reward_search_modal", "Buscar rol por nombre", [
                { id: "nivel", label: "Nivel", placeholder: "30" },
                { id: "query", label: "Texto del rol", placeholder: "moderador" },
            ]),
    ],
    [
        "paneladmin_levels_reward_add_manual",
        () =>
            modalConCampos("paneladmin_levels_reward_add_manual_modal", "Añadir recompensa por ID", [
                { id: "nivel", label: "Nivel", placeholder: "30" },
                { id: "role_id", label: "Rol", tipo: "rol" },
            ]),
    ],
]);

async function paginarBusqueda(interaction, id) {
    const parts = id.split("_");
    const nivel = parseInt(parts[parts.length - 2], 10);
    const page = parseInt(parts[parts.length - 1], 10);
    // Al editar no se mandan los flags (el mensaje ya es privado; lo privado no se puede cambiar).
    const { flags: _flags, ...payload } = buildRewardRoleSearchPayload(interaction.guild, interaction.user.id, nivel, page);
    await interaction.update(payload);
    return true;
}

async function boton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_levels_rewards") return vistaRecompensas(interaction, 0);
    const paginaRecompensas = paginaDeId(LINEA_PAGINAS_RECOMPENSAS, id);
    if (paginaRecompensas !== null) return vistaRecompensas(interaction, paginaRecompensas);
    const crearModal = MODALES_RECOMPENSAS.get(id);
    if (crearModal) {
        await interaction.showModal(crearModal());
        return true;
    }
    if (id.startsWith("paneladmin_levels_reward_search_page_")) return paginarBusqueda(interaction, id);
    return false;
}

/** Valida el nivel de un modal y contesta con `mensaje` si no sirve; devuelve null en ese caso. */
async function nivelValido(interaction, mensaje = "Nivel inválido.") {
    const nivel = parseInt(interaction.fields.getTextInputValue("nivel"), 10);
    if (!isNaN(nivel) && nivel >= 1) return nivel;
    await interaction.reply({ content: mensaje, flags: MessageFlags.Ephemeral });
    return null;
}

/** Lee el rol de un modal y contesta con `mensaje` si no es una mención o un ID válido. */
async function idRolValido(interaction, rawRole, mensaje) {
    const roleId = String(rawRole || "").replace(/[<@&>\s]/g, "");
    if (/^\d{17,20}$/.test(roleId)) return roleId;
    await interaction.reply({ content: mensaje, flags: MessageFlags.Ephemeral });
    return null;
}

/** Guarda la recompensa, la apunta en auditoría y contesta con el mismo texto de siempre. */
async function guardarRecompensa(interaction, guildId, nivel, roleId, roleName = "", via = null) {
    xp.setReward(guildId, nivel, roleId, roleName);
    auditar(interaction, "xp.reward.set", { nivel, roleId, ...(via ? { via } : {}) });
    await interaction.reply({ content: `✅ Recompensa guardada: LVL ${nivel} → <@&${roleId}>`, flags: MessageFlags.Ephemeral });
    return true;
}

async function accionAddModal(interaction, id, guildId) {
    const nivel = await nivelValido(interaction);
    if (!nivel) return true;
    const row = new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
            .setCustomId(`paneladmin_levels_reward_role_${nivel}`)
            .setPlaceholder(`Selecciona rol para LVL ${nivel}`)
            .setMinValues(1)
            .setMaxValues(1),
    );
    await interaction.reply({ content: `Selecciona rol para LVL ${nivel}:`, components: [row], flags: MessageFlags.Ephemeral });
    return true;
}

async function accionDescModal(interaction, id, guildId) {
    const nivel = parseInt(interaction.fields.getTextInputValue("nivel"), 10);
    const roleId = rolElegido(interaction.fields, "role_id");
    const emoji = interaction.fields.getTextInputValue("emoji").trim().slice(0, 16);
    const descripcion = interaction.fields.getTextInputValue("descripcion").trim().slice(0, 200);
    if (!xp.setRewardDescription(guildId, nivel, roleId, descripcion, emoji)) {
        await interaction.reply({
            content: `❌ No hay ninguna recompensa con el rol ${roleId} en el nivel ${nivel}.`,
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    auditar(interaction, "xp.reward.description", { nivel, roleId, emoji, descripcion });
    await interaction.reply({
        content: descripcion
            ? `✅ LVL ${nivel} · <@&${roleId}> — ${emoji || "🔓"} ${descripcion}`
            : `✅ Descripción quitada: <@&${roleId}> se muestra como rango.`,
        flags: MessageFlags.Ephemeral,
    });
    return true;
}

async function accionRemoveModal(interaction, id, guildId) {
    const nivel = await nivelValido(interaction);
    if (!nivel) return true;
    const rawRole = rolElegido(interaction.fields, "role_id");
    let roleId = null;
    if (rawRole) {
        roleId = await idRolValido(interaction, rawRole, "Rol inválido. Usa mención o ID numérico, o déjalo vacío para quitar todos.");
        if (!roleId) return true;
    }

    xp.removeReward(guildId, nivel, roleId);
    auditar(interaction, "xp.reward.remove", { nivel, roleId });
    await interaction.reply({
        content: roleId ? `✅ Recompensa <@&${roleId}> quitada en LVL ${nivel}.` : `✅ Todas las recompensas de LVL ${nivel} quitadas.`,
        flags: MessageFlags.Ephemeral,
    });
    return true;
}

async function accionSearchModal(interaction, id, guildId) {
    const nivel = await nivelValido(interaction, "Datos inválidos.");
    const query = interaction.fields.getTextInputValue("query").trim().toLowerCase();
    if (!nivel) return true;
    if (!query) {
        await interaction.reply({ content: "Datos inválidos.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const roles = [...interaction.guild.roles.cache.values()]
        .filter((r) => !r.name.startsWith("@"))
        .sort((a, b) => b.position - a.position)
        .filter((r) => r.name.toLowerCase().includes(query));

    const key = `${interaction.guildId}:${interaction.user.id}:${nivel}`;
    rewardSearchSessions.set(key, { query, roleIds: roles.map((r) => r.id), createdAt: Date.now() });
    await interaction.reply(buildRewardRoleSearchPayload(interaction.guild, interaction.user.id, nivel, 0));
    return true;
}

async function accionAddManualModal(interaction, id, guildId) {
    const nivel = await nivelValido(interaction);
    if (!nivel) return true;
    const rawRole = rolElegido(interaction.fields, "role_id");
    const roleId = await idRolValido(interaction, rawRole, "Rol inválido. Usa mención o ID numérico.");
    if (!roleId) return true;

    const role = interaction.guild.roles.cache.get(roleId) || (await interaction.guild.roles.fetch(roleId).catch(() => null));
    if (!role) {
        await interaction.reply({ content: "No encontré ese rol en este servidor.", flags: MessageFlags.Ephemeral });
        return true;
    }

    return guardarRecompensa(interaction, guildId, nivel, role.id, role.name || "");
}

const ACCIONES_RECOMPENSAS_MODAL = [
    [(id) => id === "paneladmin_levels_reward_add_modal", accionAddModal],
    [(id) => id === "paneladmin_levels_reward_desc_modal", accionDescModal],
    [(id) => id === "paneladmin_levels_reward_remove_modal", accionRemoveModal],
    [(id) => id === "paneladmin_levels_reward_search_modal", accionSearchModal],
    [(id) => id === "paneladmin_levels_reward_add_manual_modal", accionAddManualModal],
];

async function modal(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    for (const [encaja, accion] of ACCIONES_RECOMPENSAS_MODAL) {
        if (encaja(id)) return accion(interaction, id, guildId);
    }
    return false;
}

async function selectRol(interaction) {
    if (!interaction.customId.startsWith("paneladmin_levels_reward_role_")) return false;
    const nivel = parseInt(interaction.customId.replace("paneladmin_levels_reward_role_", ""), 10);
    const roleId = interaction.values[0];
    const role = interaction.guild.roles.cache.get(roleId);
    return guardarRecompensa(interaction, interaction.guildId, nivel, roleId, role?.name || "");
}

async function selectTexto(interaction) {
    if (!interaction.customId.startsWith("paneladmin_levels_reward_search_pick_")) return false;
    const nivel = parseInt(interaction.customId.replace("paneladmin_levels_reward_search_pick_", ""), 10);
    const roleId = interaction.values[0];
    const role = interaction.guild.roles.cache.get(roleId);
    return guardarRecompensa(interaction, interaction.guildId, nivel, roleId, role?.name || "", "search");
}

module.exports = { boton, modal, selectRol, selectTexto };
