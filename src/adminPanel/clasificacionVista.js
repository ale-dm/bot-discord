// Panel admin → Config Global → 🏆 Clasificación semanal (#1369): vistas en Components V2 con la cabecera dibujada,
// los mismos datos, botones y textos de siempre. La lógica, reglas, ids y auditoría viven en clasificacion.js.
const { ActionRowBuilder, ButtonStyle, ChannelSelectMenuBuilder, ChannelType } = require("discord.js");
const guildSettings = require("../systems/guildSettings");
const clasificacion = require("../systems/clasificacionSemanal");
const { fmtNumero } = require("../core/formato");
const { pantallaAdmin, pantallaResultadoAdmin, boton, filaBotones } = require("./pantallaAdmin");

const ID_HOME = "paneladmin_semanal_home";
const VOLVER_SEMANAL = "◀ Semanal";

const textoExplicacion = () =>
    "Cada lunes a las 10:00 (hora de Madrid) se publica en su canal y se paga el premio al efectivo de: 💰 el más rico " +
    "(efectivo + banco), 💬 el más activo (más XP ganada desde la anterior), ⚽ el mejor apostador (más beneficio en lo " +
    "resuelto la semana anterior, si ganó algo) y 📆 el más constante (más días con XP en la semana).";

function textosCampos(cfg, g) {
    const quien = (x, detalle) => (x ? `<@${x.userId}> (${detalle(x)})` : "nadie");
    const premios = clasificacion.CATEGORIAS.map((c) => `${c.emoji} ${fmtNumero(clasificacion.premioDe(cfg, c.id))}`).join(" · ");
    return [
        `**📢 Canal**\n${cfg.canal ? `<#${cfg.canal}>` : "Ninguno: no se publica ni se paga nada"}`,
        `**🪙 Premios**\nGeneral **${fmtNumero(cfg.premio)}** 🪙\n${premios}`,
        `**📅 Última**\n${cfg.ultima_semana ? `semana del ${cfg.ultima_semana}` : "todavía ninguna"}`,
        `**👀 Si fuera ahora**\n` +
            `💰 ${quien(g.rico, (x) => `${fmtNumero(x.total)} 🪙`)}\n` +
            `💬 ${quien(g.activo, (x) => `+${fmtNumero(x.xp)} XP`)}\n` +
            `⚽ ${quien(g.apostador, (x) => `+${fmtNumero(x.beneficio)} 🪙`)}\n` +
            `📆 ${quien(g.constante, (x) => `${x.dias} días`)}`,
    ];
}

/** Pantalla V2 de 🏆 Clasificación semanal con los mismos datos, aviso y botones de siempre. */
function buildClasificacionHome(guildId, aviso = "", presentes = null, { gremio = "", sinDibujo = false } = {}) {
    const cfg = guildSettings.getSettings(guildId).clasificacion;
    const semana = clasificacion.semanaAnterior();
    const g = clasificacion.ganadores(guildId, semana, presentes);
    const bloques = [...(aviso ? [aviso] : []), textoExplicacion(), ...textosCampos(cfg, g)];
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🏆 Clasificación semanal",
        tituloDibujo: "CLASIFICACIÓN SEMANAL",
        detalle: "Premios, canal y quién ganaría ahora",
        gremio,
        sinDibujo,
        color: 0xf1c40f,
        bloques,
        filas: [
            filaBotones(
                boton("paneladmin_semanal_canal", "📢 Canal", ButtonStyle.Primary),
                boton("paneladmin_semanal_canal_quitar", "🔕 Quitar canal", ButtonStyle.Secondary, !cfg.canal),
                boton("paneladmin_semanal_premio", "🪙 Premio general", ButtonStyle.Secondary),
                boton("paneladmin_semanal_premios", "🪙 Por categoría", ButtonStyle.Secondary),
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Prompt V2 para elegir el canal donde se publica la clasificación semanal. */
function buildPromptCanal({ gremio = "" } = {}) {
    const filaCanal = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId("paneladmin_semanal_canal_select")
            .setPlaceholder("Canal de la clasificación")
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 📢 Canal de la clasificación",
        detalle: "Dónde se publica cada lunes a las 10:00",
        gremio,
        sinDibujo: true,
        efimero: true,
        bloques: ["¿En qué canal se publica la clasificación semanal?"],
        filas: [filaCanal, filaBotones(boton(ID_HOME, VOLVER_SEMANAL, ButtonStyle.Secondary))],
    });
}

/** Resultado V2 al guardar el canal de la clasificación. */
function buildCanalGuardado(canalId, { gremio = "" } = {}) {
    return pantallaResultadoAdmin({
        titulo: "✅ Canal guardado",
        detalle: `La clasificación semanal se publicará en <#${canalId}> los lunes a las 10:00.`,
        volverId: ID_HOME,
        volverEtiqueta: VOLVER_SEMANAL,
        gremio,
    });
}

module.exports = {
    ID_HOME,
    VOLVER_SEMANAL,
    buildClasificacionHome,
    buildPromptCanal,
    buildCanalGuardado,
};
