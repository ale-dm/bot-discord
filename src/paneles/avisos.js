// 🔔 Panel de avisos por DM (#431/#1261), dentro de /perfil → ⚙️ Mis ajustes: un desplegable con todos los
// tipos de DM y un botón de «no molestar». Se pinta con el estado de systems/avisosDm.js. Cada desplegable admite 25
// tipos: los que sobran van en un segundo desplegable. Los ids avisos_* de los mensajes ya publicados no cambian.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const avisosDm = require("../systems/avisosDm");
const { texto } = require("./v2Comun");
const { conOrigen } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");

const MAX_OPCIONES = 25;
const EXPLICACION =
    "Elige un aviso en el desplegable para encenderlo o apagarlo. Vale para todos los servidores. Las alertas de " +
    "administración no se pueden apagar desde aquí. 🌙 No molestar los silencia todos sin apagar tus interruptores.";

function filasSelect(e, origen) {
    // Un desplegable admite 25 opciones: a partir de ahí, los avisos siguen en otro.
    const filas = [];
    for (let i = 0; i < e.tipos.length; i += MAX_OPCIONES) {
        const parte = e.tipos.slice(i, i + MAX_OPCIONES);
        const base = i === 0 ? "avisos_sel" : `avisos_sel_${i / MAX_OPCIONES + 1}`;
        const select = new StringSelectMenuBuilder()
            .setCustomId(conOrigen(base, origen))
            .setPlaceholder(i === 0 ? "Enciende o apaga un aviso" : "Más avisos")
            .addOptions(
                parte.map((t) => ({
                    label: `${t.activo ? "🟢" : "⚪"} ${t.nombre}`.slice(0, 100),
                    value: t.id,
                    description: t.detalle.slice(0, 100),
                })),
            );
        filas.push(new ActionRowBuilder().addComponents(select));
    }
    return filas;
}

function filaBotones(e, userId, origen) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(conOrigen("avisos_nm", origen))
            .setLabel(e.noMolestar ? "Quitar no molestar" : "No molestar")
            .setEmoji("🌙")
            .setStyle(e.noMolestar ? ButtonStyle.Danger : ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(conOrigen(`perfil_ajustes_${userId}_${userId}`, origen))
            .setLabel("⚙️ Mis ajustes")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`perfil_avisosinfo_${userId}_${userId}`).setLabel("ℹ️").setStyle(ButtonStyle.Secondary),
    );
}

/** La pantalla de avisos por DM; `origen` (avisos) hace que ⚙️ Mis ajustes vuelva a su sección. */
function buildAvisos(userId, { aviso = null, origen = null } = {}) {
    const e = avisosDm.estado(userId);
    const activos = e.tipos.filter((t) => t.activo).length;
    const lineas = e.tipos.map((t) => `${t.activo ? "🟢" : "⚪"} ${t.emoji} **${t.nombre}**`);
    const elementos = [texto(`-# 🔔 **${activos} de ${e.tipos.length} encendidos**`)];
    if (e.noMolestar) {
        elementos.push(texto("-# 🌙 **No molestar está activado:** no te mando ningún aviso, aunque tengas los interruptores encendidos."));
    }
    elementos.push(texto(lineas.join("\n")));
    return pantalla({
        color: e.noMolestar ? 0x95a5a6 : 0x3498db,
        titulo: "## 🔔 Tus avisos por DM",
        aviso,
        elementos,
        filas: [...filasSelect(e, origen), filaBotones(e, userId, origen)],
        usuarioId: userId,
    });
}

module.exports = { EXPLICACION, buildAvisos };
