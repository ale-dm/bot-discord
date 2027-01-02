// Panel admin → Niveles → ⚙️ Configuración (#1351): vista V2 por filas y vista previa paginada de la curva de XP.
// Los manejadores, formularios, validaciones y auditoría viven en config.js.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelSelectMenuBuilder, ChannelType } = require("discord.js");
const xp = require("../../systems/xpSystem");
const { fmtNumero } = require("../../core/formato");
const {
    COLOR_EXITO,
    pantallaAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    paginarFilasAdmin,
    textoFilaAdmin,
    filaPaginasTexto,
} = require("../pantallaAdmin");

const PAGINAS_PREVIEW = "paneladmin_levels_formula_preview_p_";
const OPCIONES_PREVIEW = { tamano: 8, presupuesto: 2200, textoDe: textoFilaAdmin };

function textoCanalAnuncio(channelId, guild) {
    if (!channelId) return "No configurado";
    const cache = guild?.channels?.cache;
    const existe = !cache || typeof cache.has !== "function" || cache.has(channelId);
    return existe ? `<#${channelId}>` : `<#${channelId}> · el canal ya no existe`;
}

function formulaVisible(cfg) {
    return `${cfg.xp_formula_base} × (N+1)^${cfg.xp_formula_exp} × ${cfg.xp_level_cost_multiplier} × ${cfg.xp_level_requirement_multiplier}`;
}

function filaConfig(titulo, resumen, customId, etiqueta, estilo = ButtonStyle.Primary) {
    return fila({ titulo, resumen, boton: boton(customId, etiqueta, estilo) });
}

function buildConfig(guildId, guild, gremio = "") {
    const cfg = xp.getAllConfig(guildId);
    const reaccion =
        Number(cfg.xp_reaction_base) > 0 ? `${cfg.xp_reaction_base} (cada ${cfg.xp_reaction_cooldown_sec} s por autor)` : "Desactivada";
    const racha =
        cfg.streak_enabled === "0"
            ? "Desactivada"
            : `+${cfg.streak_bonus_pct_per_day} %/día (máx +${cfg.streak_bonus_cap_pct} %) · gracia: ${cfg.streak_grace_per_month} al mes`;
    const tope = Number(cfg.xp_daily_cap) > 0 ? `${fmtNumero(cfg.xp_daily_cap)} XP al día` : "Sin tope";
    const elementos = [
        filaConfig(
            "📝 XP por mensaje",
            [
                `Base: **${cfg.xp_message_base}** · bonus máx. longitud: **${cfg.xp_message_len_bonus_max}**`,
                `Cooldown: **${cfg.xp_message_cooldown_sec} s** · reacción recibida: **${reaccion}**`,
            ],
            "paneladmin_levels_cfg_msg",
            "✏️ Editar",
        ),
        filaConfig("🎙️ XP por voz", `**${cfg.xp_voice_per_min}** XP por minuto`, "paneladmin_levels_cfg_voice", "✏️ Editar"),
        filaConfig("⚡ Multiplicador", `**x${cfg.xp_multiplier}**`, "paneladmin_levels_cfg_mult", "✏️ Editar"),
        filaConfig("🧮 Fórmula", `**${formulaVisible(cfg)}**`, "paneladmin_levels_cfg_formula", "✏️ Editar", ButtonStyle.Secondary),
        filaConfig(
            "📢 Canal de anuncios",
            textoCanalAnuncio(cfg.xp_announce_channel_id, guild),
            "paneladmin_levels_cfg_channel",
            "📢 Elegir",
            ButtonStyle.Secondary,
        ),
        filaConfig("🔥 Racha diaria", racha, "paneladmin_levels_cfg_streak", "✏️ Editar", ButtonStyle.Secondary),
        filaConfig("🧢 Tope diario", tope, "paneladmin_levels_cfg_cap", "✏️ Editar", ButtonStyle.Secondary),
        filaConfig(
            "📈 Vista previa de la curva",
            "Coste de cada nivel y XP acumulado hasta los títulos",
            "paneladmin_levels_formula_preview",
            "📈 Ver",
            ButtonStyle.Secondary,
        ),
    ];
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## ⚙️ Configuración XP",
        tituloDibujo: "CONFIGURACIÓN XP",
        detalle: "XP por mensaje y voz, fórmula, racha y anuncios",
        gremio,
        bloques: ["Ajusta parámetros base del sistema de niveles."],
        elementos,
        filas: [
            filaBotones(
                boton("paneladmin_levels_home", "◀ Niveles", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Filas de la tabla de la curva: un nivel con título por fila (coste y XP acumulado). */
function filasCurva(guildId) {
    const titles = xp.getTitles(guildId);
    const levels = [...new Set([5, ...titles.map((t) => t.nivel)])].sort((a, b) => a - b);
    const filas = [];
    let cumulative = 0;
    let nextTitleIdx = 0;
    for (let lvl = 0; lvl < Math.max(...levels); lvl++) {
        cumulative += xp.xpForNextLevel(lvl, guildId);
        if (levels[nextTitleIdx] === lvl + 1) {
            const info = xp.titleForLevel(guildId, lvl + 1);
            const cost = xp.xpForNextLevel(lvl, guildId);
            filas.push({
                titulo: `${info.emoji || "▫️"} LVL ${lvl + 1}${info.title ? ` · ${info.title}` : ""}`,
                resumen: [`**${fmtNumero(cost)}** XP para subir · **${fmtNumero(cumulative)}** XP acumulado`],
            });
            nextTitleIdx++;
        }
    }
    return filas;
}

/** Pantalla V2 de la vista previa de la curva, paginada con ◀ / ▶ y vuelta a Configuración y a Niveles. */
function buildPreview(guildId, pagina = 0, { gremio = "" } = {}) {
    const cfg = xp.getAllConfig(guildId);
    const filas = filasCurva(guildId);
    const pag = paginarFilasAdmin(filas, pagina, OPCIONES_PREVIEW);
    const bloques = [`Fórmula actual: **${formulaVisible(cfg)}**`, ...(filas.length ? [] : ["No hay niveles configurados."])];
    const salida = [
        filaBotones(
            boton("paneladmin_levels_config", "◀ Configuración", ButtonStyle.Secondary),
            boton("paneladmin_levels_home", "◀ Niveles", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_PREVIEW, pag);
    if (paginas) salida.push(paginas);
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 📈 Vista previa de la curva de XP",
        tituloDibujo: "CURVA DE XP",
        detalle: "Coste por nivel y XP acumulado",
        gremio,
        bloques,
        elementos: pag.items.map((item) => fila({ titulo: item.titulo, resumen: item.resumen })),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas: salida,
    });
}
/** Prompt V2 para elegir el canal de anuncios de subida de nivel (o quitarlo). */
function buildPromptCanal({ gremio = "" } = {}) {
    const filaCanal = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId("paneladmin_levels_cfg_channel_select")
            .setPlaceholder("Selecciona canal de anuncios")
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );
    const filaQuitar = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_levels_cfg_channel_clear").setLabel("Quitar canal").setStyle(ButtonStyle.Danger),
    );
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 📢 Canal de anuncios",
        gremio,
        sinDibujo: true,
        efimero: true,
        bloques: ["Configura el canal de anuncios:"],
        filas: [filaCanal, filaQuitar, filaBotones(boton("paneladmin_levels_config", "◀ Configuración", ButtonStyle.Secondary))],
    });
}

/** Resultado V2 al quitar el canal de anuncios. */
function buildCanalEliminado({ gremio = "" } = {}) {
    return pantallaResultadoAdmin({
        titulo: "✅ Canal de anuncios eliminado",
        detalle: "Ya no se anuncian las subidas de nivel.",
        color: COLOR_EXITO,
        volverId: "paneladmin_levels_config",
        volverEtiqueta: "◀ Configuración",
        gremio,
    });
}

module.exports = { PAGINAS_PREVIEW, formulaVisible, buildConfig, buildPreview, buildPromptCanal, buildCanalEliminado };
