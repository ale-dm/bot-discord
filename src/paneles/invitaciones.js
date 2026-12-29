// 📨 La pantalla de invitaciones (#522/#1073), dentro de 💰 Economía de /perfil y en privado: tus invitados por
// estado, lo cobrado, el próximo hito y los 10 que más invitan. Solo construye el mensaje; las reglas están en
// systems/invitaciones.js.
const { ActionRowBuilder, ButtonStyle } = require("discord.js");
const invitaciones = require("../systems/invitaciones");
const { fmtNumero } = require("../core/formato");
const { boton, recortar } = require("./v2Comun");
const { bloque } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { ABIERTAS } = require("./economiaSecciones");

const ESTADO = { pendiente: "⏳", madurada: "✅", invalida: "🚫", salio: "🚪" };
const COLOR = 0x3498db;
const EXPLICACION =
    `Invita con un enlace tuyo (no el del servidor). Cuando tu invitado lleve **${invitaciones.DIAS_MADURAR} días** y llegue al ` +
    `**nivel ${invitaciones.NIVEL_MADURAR}**, cobras **${fmtNumero(invitaciones.RECOMPENSA)}** 🪙, y hay premios extra al llegar a ` +
    `${invitaciones.HITOS.map((h) => `${h.invitados} (${fmtNumero(h.premio)})`).join(", ")} invitados. Las cuentas nuevas, las invitaciones cruzadas y quien sale y vuelve no cuentan.`;

function lineasInvitados(r) {
    const ultimos = r.filas.slice(0, 10).map((f) => `${ESTADO[f.estado] || "•"} <@${f.invitadoId}>${f.motivo ? ` (${f.motivo})` : ""}`);
    return ultimos.length ? ultimos.map((linea) => recortar(linea, 140)) : ["Todavía nadie."];
}

function resumenInvitaciones(r) {
    const hito = r.proximoHito ? ` · próximo hito: **${r.proximoHito.invitados}** (${fmtNumero(r.proximoHito.premio)} 🪙)` : "";
    return [
        `✅ ${r.maduradas} madurados · ⏳ ${r.pendientes} pendientes · 🚪 ${r.salieron} se fueron · 🚫 ${r.invalidas} no cuentan`,
        `💰 Cobrado: **${fmtNumero(r.cobrado)}** 🪙${hito}`,
    ];
}

function pantallaInvitaciones(guildId, userId, presentes = null, { origen = null } = {}) {
    const r = invitaciones.resumen(guildId, userId);
    const top = invitaciones.ranking(guildId, 10, presentes);
    const hitos = invitaciones.HITOS.map((h) => `${h.invitados} (${fmtNumero(h.premio)})`).join(", ");
    const recompensa = `**${fmtNumero(invitaciones.RECOMPENSA)}** 🪙 a los ${invitaciones.DIAS_MADURAR} días y nivel ${invitaciones.NIVEL_MADURAR} · hitos: ${hitos}`;
    const lineasTop = top.length ? top.map((t, n) => recortar(`${n + 1}. <@${t.userId}> · ${t.invitados}`, 140)) : ["Nadie todavía."];
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const seccion = origenValido || "retos";
    const fila = new ActionRowBuilder().addComponents(
        boton(`perfil_ecosec_${userId}_${userId}_${seccion}`, "◀ Economía", ButtonStyle.Secondary),
        boton(`perfil_invitacionesinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
    );
    return pantalla({
        color: COLOR,
        titulo: "## 📨 Tus invitaciones",
        elementos: [
            bloque("📊 Resumen", resumenInvitaciones(r)),
            bloque("🎁 Recompensa", recompensa),
            bloque("👥 Tus últimos invitados", lineasInvitados(r)),
            bloque("🏆 Los que más invitan", lineasTop),
        ],
        filas: [fila],
        usuarioId: userId,
    });
}

module.exports = { EXPLICACION, pantallaInvitaciones };
