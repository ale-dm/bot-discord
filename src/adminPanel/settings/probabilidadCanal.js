// 🎯 Config Global → 🤖 Duende → 🎯 Prob. por canal (#670): ajusta la probabilidad de que el Duende conteste sin que
// le hablen en cada canal (0-100 %) o quita el ajuste para que vuelva a la probabilidad global. Sin ajuste no cambia nada.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const probabilidadCanal = require("../../systems/duende/probabilidadCanal");
const { DUENDE_TEXT_REPLY_PROB, DUENDE_ACTIVE_TEXT_REPLY_PROB, DUENDE_ACTIVE_WINDOW_MS } = require("../../systems/duende/config");
const { modalConCampos, canalElegido } = require("../common");
const { guardarAuditado } = require("./guardar");

const MAX_VALOR = 1024;
const pct = (prob) => `${Math.round(prob * 100)} %`;
const minutos = Math.round(DUENDE_ACTIVE_WINDOW_MS / 60000);

/** La lista de canales ajustados para el campo del embed, recortada para no pasar de 1024 caracteres. */
function listaCanales(entradas) {
    if (!entradas.length) return "Ninguno: todos los canales usan la probabilidad global.";
    const lineas = [];
    let largo = 0;
    for (const e of entradas) {
        const nota = e.porcentaje === 0 ? " (solo si le hablan)" : "";
        const linea = `• <#${e.canalId}> — **${e.porcentaje} %**${nota}`;
        if (largo + linea.length + 1 > MAX_VALOR - 32) break;
        lineas.push(linea);
        largo += linea.length + 1;
    }
    const omitidos = entradas.length - lineas.length;
    if (omitidos > 0) lineas.push(`… y ${omitidos} más.`);
    const texto = lineas.join("\n");
    return texto.length > MAX_VALOR ? `${texto.slice(0, MAX_VALOR - 1)}…` : texto;
}

function buildProbabilidadCanalPanel(guildId) {
    const entradas = probabilidadCanal.listar(guildId);
    const embed = new EmbedBuilder()
        .setTitle("🎯 Probabilidad por canal")
        .setDescription(
            `Sin ajuste, el Duende usa la probabilidad global: **${pct(DUENDE_TEXT_REPLY_PROB)}** para cualquier mensaje y ` +
                `**${pct(DUENDE_ACTIVE_TEXT_REPLY_PROB)}** durante los ${minutos} min de conversación activa.\n` +
                "Un ajuste **N %** sustituye a la global en ese canal; en conversación activa vale la mayor entre N y la activa. " +
                "**0 %** solo contesta si le hablan (mención o «duende»), sin ventana activa, reacciones, intervenciones ni mensajes espontáneos.",
        )
        .addFields({ name: `Canales ajustados (${entradas.length})`, value: listaCanales(entradas) })
        .setColor(0x6c5ce7)
        .setTimestamp();
    const acciones = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_cfg_duende_prob_set").setLabel("➕ Ajustar canal").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("paneladmin_cfg_duende_prob_remove").setLabel("🗑️ Quitar ajuste").setStyle(ButtonStyle.Danger),
    );
    const nav = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_cfg_duende").setLabel("◀ Duende").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_cfg_home").setLabel("⚙️ Config Global").setStyle(ButtonStyle.Secondary),
    );
    return { embeds: [embed], components: [acciones, nav], allowedMentions: { parse: [] } };
}

async function accionProbabilidad(interaction, id, guildId) {
    await interaction.update(buildProbabilidadCanalPanel(guildId));
    return true;
}

async function accionAjustar(interaction) {
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_duende_prob_set_modal", "Probabilidad en un canal", [
            { id: "canal", label: "Canal", tipo: "canal" },
            { id: "porcentaje", label: "Porcentaje (0 a 100)", placeholder: "0 = solo si le hablan", maxLength: 3 },
        ]),
    );
    return true;
}

async function accionQuitar(interaction) {
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_duende_prob_remove_modal", "Quitar probabilidad del canal", [
            { id: "canal", label: "Canal (vuelve a la global)", tipo: "canal" },
        ]),
    );
    return true;
}

function leerPorcentaje(texto) {
    const t = String(texto ?? "").trim();
    if (!/^\d{1,3}$/.test(t)) return null;
    const n = Number(t);
    return n >= 0 && n <= 100 ? n : null;
}

async function responderTrasGuardar(interaction, guildId, content) {
    if (interaction.isFromMessage?.()) await interaction.update(buildProbabilidadCanalPanel(guildId));
    else await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    return true;
}

async function modalAjustar(interaction, id, guildId) {
    const canal = canalElegido(interaction.fields, "canal");
    const porcentaje = leerPorcentaje(interaction.fields.getTextInputValue("porcentaje"));
    if (!canal || !probabilidadCanal.esIdCanal(canal) || porcentaje === null) {
        await interaction.reply({
            content: "❌ Elige un canal y un porcentaje entero de 0 a 100.",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    const actual = guildSettings.getSettings(guildId).duende.canales_probabilidad;
    const nuevo = probabilidadCanal.textoConAjuste(actual, canal, porcentaje);
    guardarAuditado(guildId, interaction.user.id, "settings.duende.canal_prob", { "duende.canales_probabilidad": nuevo });
    const aviso =
        porcentaje === 0
            ? `✅ En <#${canal}> el Duende solo contestará si le hablan (0 %).`
            : `✅ En <#${canal}> el Duende contestará sin que le hablen con un **${porcentaje} %**.`;
    return responderTrasGuardar(interaction, guildId, aviso);
}

async function modalQuitar(interaction, id, guildId) {
    const canal = canalElegido(interaction.fields, "canal");
    if (!canal || !probabilidadCanal.esIdCanal(canal)) {
        await interaction.reply({ content: "❌ Elige un canal.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const actual = guildSettings.getSettings(guildId).duende.canales_probabilidad;
    if (probabilidadCanal.porcentajeEnCsv(actual, canal) === null) {
        await interaction.reply({
            content: `❌ <#${canal}> no tiene ajuste: ya usa la probabilidad global.`,
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    const nuevo = probabilidadCanal.textoSinAjuste(actual, canal);
    guardarAuditado(guildId, interaction.user.id, "settings.duende.canal_prob", { "duende.canales_probabilidad": nuevo });
    return responderTrasGuardar(interaction, guildId, `✅ <#${canal}> vuelve a usar la probabilidad global.`);
}

const BOTONES = [
    ["paneladmin_cfg_duende_prob", accionProbabilidad],
    ["paneladmin_cfg_duende_prob_set", accionAjustar],
    ["paneladmin_cfg_duende_prob_remove", accionQuitar],
];
const MODALES = [
    ["paneladmin_cfg_duende_prob_set_modal", modalAjustar],
    ["paneladmin_cfg_duende_prob_remove_modal", modalQuitar],
];

module.exports = {
    BOTONES,
    MODALES,
    buildProbabilidadCanalPanel,
    listaCanales,
    modalAjustar,
    modalQuitar,
};
