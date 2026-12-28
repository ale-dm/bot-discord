// 🔔 Panel de avisos por DM (#431), ahora dentro de /perfil → ⚙️ Mis ajustes (#998): un desplegable con todos los
// tipos de DM y un botón de «no molestar». Se pinta con el estado de systems/avisosDm.js. Cada desplegable admite 25
// tipos: los que sobran van en un segundo desplegable. Los ids avisos_* de los mensajes ya publicados no cambian.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const avisosDm = require("../systems/avisosDm");
const { pantalla } = require("./perfil/pantallaV2");

const MAX_OPCIONES = 25;

function filasSelect(e) {
    // Un desplegable admite 25 opciones: a partir de ahí, los avisos siguen en otro.
    const filas = [];
    for (let i = 0; i < e.tipos.length; i += MAX_OPCIONES) {
        const parte = e.tipos.slice(i, i + MAX_OPCIONES);
        const select = new StringSelectMenuBuilder()
            .setCustomId(i === 0 ? "avisos_sel" : `avisos_sel_${i / MAX_OPCIONES + 1}`)
            .setPlaceholder(i === 0 ? "Enciende o apaga un aviso" : "Más avisos")
            .addOptions(
                parte.map((t) => ({
                    label: t.nombre,
                    value: t.id,
                    emoji: t.emoji,
                    description: t.detalle.slice(0, 100),
                })),
            );
        filas.push(new ActionRowBuilder().addComponents(select));
    }
    return filas;
}

function buildAvisos(userId, { aviso = null } = {}) {
    const e = avisosDm.estado(userId);
    const lineas = e.tipos.map((t) => `${t.activo ? "🟢" : "⚪"} ${t.emoji} **${t.nombre}** — ${t.detalle}`);
    const bloques = [
        e.noMolestar ? "🌙 **No molestar está activado:** no te mando ningún aviso, aunque tengas los interruptores encendidos." : null,
        lineas.join("\n"),
        "Elige un aviso en el desplegable para encenderlo o apagarlo. Vale para todos los servidores. " +
            "Las alertas de administración no se pueden apagar desde aquí.",
    ];
    const filaBotones = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("avisos_nm")
            .setLabel(e.noMolestar ? "Quitar no molestar" : "No molestar")
            .setEmoji("🌙")
            .setStyle(e.noMolestar ? ButtonStyle.Danger : ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`perfil_ajustes_${userId}_${userId}`).setLabel("⚙️ Mis ajustes").setStyle(ButtonStyle.Secondary),
    );
    return pantalla({
        color: e.noMolestar ? 0x95a5a6 : 0x3498db,
        titulo: "## 🔔 Tus avisos por DM",
        aviso,
        bloques: bloques.filter(Boolean),
        filas: [...filasSelect(e), filaBotones],
        usuarioId: userId,
    });
}

module.exports = { buildAvisos };
