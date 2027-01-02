// 📈 Panel admin → Niveles y XP (#1351): portada por secciones en Components V2, con cabecera dibujada, una fila por
// apartado (Configuración, Recompensas, Usuarios, Ignorados y Ventajas) con su resumen y «Abrir ▸», y vuelta al panel.
const { ButtonStyle } = require("discord.js");
const xp = require("../systems/xpSystem");
const ventajas = require("../systems/ventajas");
const { fmtNumero } = require("../core/formato");
const { pantallaAdmin, boton, fila, filaVolver, cabeceraSeccion } = require("./pantallaAdmin");

const SIN_RESUMEN = "Sin resumen disponible";
const plural = (n, singular, pluralForm) => `${fmtNumero(n)} ${Number(n) === 1 ? singular : pluralForm}`;

function resumenSeguro(calcular) {
    try {
        return calcular();
    } catch {
        return SIN_RESUMEN;
    }
}

function resumenConfig(guildId) {
    const cfg = xp.getAllConfig(guildId);
    const racha = cfg.streak_enabled === "0" ? "racha desactivada" : `racha +${cfg.streak_bonus_pct_per_day} %/día`;
    return (
        `XP mensaje ${cfg.xp_message_base} (+máx ${cfg.xp_message_len_bonus_max}) · voz ${cfg.xp_voice_per_min}/min · ` +
        `multiplicador ×${cfg.xp_multiplier} · ${racha}`
    );
}

function resumenRecompensas(guildId) {
    const recompensas = xp.getRewards(guildId);
    const conDescripcion = recompensas.filter((r) => r.descripcion).length;
    return `${plural(recompensas.length, "rol por nivel", "roles por nivel")} · ${plural(conDescripcion, "con descripción", "con descripción")}`;
}

function resumenIgnorados(guildId) {
    const canales = xp.getIgnoredChannels(guildId).length;
    const roles = xp.getIgnoredRoles(guildId).length;
    const mult = xp.getMultiplicadoresCanal(guildId).length;
    if (!canales && !roles && !mult) return "Sin canales ni roles ignorados ni multiplicadores";
    return `${plural(canales, "canal", "canales")} · ${plural(roles, "rol sin XP", "roles sin XP")} · ${plural(mult, "multiplicador", "multiplicadores")}`;
}

function entradasNiveles(guildId) {
    return [
        {
            customId: "paneladmin_levels_config",
            titulo: "⚙️ Configuración",
            resumen: resumenSeguro(() => resumenConfig(guildId)),
        },
        {
            customId: "paneladmin_levels_rewards",
            titulo: "🎭 Recompensas",
            resumen: resumenSeguro(() => resumenRecompensas(guildId)),
        },
        {
            customId: "paneladmin_levels_users",
            titulo: "👤 Usuarios",
            resumen: "Ajustar, resetear o ver el perfil XP de alguien",
        },
        {
            customId: "paneladmin_levels_ignored",
            titulo: "🚫 Ignorados",
            resumen: resumenSeguro(() => resumenIgnorados(guildId)),
        },
        {
            customId: "paneladmin_levels_ventajas",
            titulo: "🎁 Ventajas por nivel",
            resumen: resumenSeguro(
                () => `${plural(Object.keys(ventajas.VENTAJAS).length, "ventaja", "ventajas")} con escalones propios del servidor`,
            ),
        },
    ];
}

/** Portada de Niveles y XP en Components V2: cabecera dibujada, sección abierta y sus apartados con «Abrir ▸». */
function buildXpHome(guildId, { gremio = "" } = {}) {
    const elementos = [
        cabeceraSeccion({ titulo: "📈 Niveles / XP", customId: "paneladmin_niveles_pase_home" }),
        ...entradasNiveles(guildId).map((entrada) =>
            fila({
                titulo: entrada.titulo,
                resumen: entrada.resumen,
                boton: boton(entrada.customId, "Abrir ▸", ButtonStyle.Secondary),
            }),
        ),
    ];
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 📈 Niveles / XP",
        tituloDibujo: "NIVELES Y XP",
        detalle: "Configuración, recompensas y usuarios",
        gremio,
        elementos,
        filas: [filaVolver()],
    });
}

module.exports = { buildXpHome };
