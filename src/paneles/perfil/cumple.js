// 🎂 Pantalla de tu cumpleaños dentro de ⚙️ Mis ajustes (#427/#1072): tu fecha, los próximos cinco del servidor
// y los botones para guardarlo, cambiarlo o borrarlo. Es por servidor.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const cumpleanos = require("../../systems/cumpleanos");
const { momentoMadrid } = require("../../core/zonaMadrid");
const { pantalla } = require("./pantallaV2");

const COLOR = 0xe67e22;

/** «<@id> · 14 de octubre (hoy)» / «(mañana)» / «(en 5 días)». */
function lineaProximo(p) {
    const cuando = p.enDias === 0 ? "hoy" : p.enDias === 1 ? "mañana" : `en ${p.enDias} días`;
    return `<@${p.userId}> · ${cumpleanos.textoFecha(p.dia, p.mes)} (${cuando})`;
}

function resumenPropio(actual) {
    return actual
        ? `🎂 **Tu cumpleaños:** ${cumpleanos.textoFecha(actual.dia, actual.mes)}. Te felicitaré ese día en el canal de avisos del servidor.`
        : "🎂 **Tu cumpleaños:** todavía no lo has guardado en este servidor.";
}

function bloqueProximos(guildId) {
    const lista = cumpleanos.proximos(guildId, momentoMadrid(Date.now()), 5);
    if (!lista.length) return "🎉 **Próximos cumpleaños del servidor:** nadie ha guardado su cumpleaños todavía.";
    return `🎉 **Próximos cumpleaños del servidor**\n${lista.map(lineaProximo).join("\n")}`;
}

function filas(userId, actual) {
    return [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`perfil_ajustes_cumplefecha_${userId}_${userId}`)
                .setLabel(actual ? "📝 Cambiar mi cumpleaños" : "📝 Guardar mi cumpleaños")
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId(`perfil_ajustes_cumpleborrar_${userId}_${userId}`)
                .setLabel("🗑️ Borrar mi cumpleaños")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(!actual),
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`perfil_ajustes_${userId}_${userId}`)
                .setLabel("⚙️ Mis ajustes")
                .setStyle(ButtonStyle.Secondary),
        ),
    ];
}

/** La pantalla de 🎂 Cumpleaños, siempre de la persona que la abre y en su servidor. */
function buildCumpleanos(guildId, userId, aviso = null) {
    const actual = cumpleanos.de(userId, guildId);
    return pantalla({
        color: COLOR,
        titulo: "## 🎂 Tu cumpleaños",
        aviso,
        bloques: [resumenPropio(actual), "Es por servidor: puedes guardar una fecha distinta en cada uno.", bloqueProximos(guildId)],
        filas: filas(userId, actual),
        usuarioId: userId,
    });
}

module.exports = { COLOR, buildCumpleanos };
