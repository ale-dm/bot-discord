// Pantalla del 🛡️ seguro antirrobo (#526), dentro de /perfil → 💰 Economía. Enseña si está activo, lo
// que le queda, la prima y los límites, y deja comprarlo o renovarlo. Las reglas, en systems/seguroAntirrobo.
const { ActionRowBuilder, ButtonStyle } = require("discord.js");
const seguro = require("../systems/seguroAntirrobo");
const dinero = require("../systems/dinero");
const { fmtNumero } = require("../core/formato");
const { boton, texto } = require("./v2Comun");
const { bloque, conOrigen } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { ABIERTAS } = require("./economiaSecciones");

const EXPLICACION =
    "Mientras está activo, los robos contra ti fallan el **60 %** de las veces; si aciertan, se llevan **la mitad**. " +
    "No se acumula: renovar extiende desde el vencimiento. Se cobra del dinero gastable (🥷 negro primero y luego 💵 efectivo).";

function lineasSeguro(e, cfg, gastable) {
    const vence = e.activo ? Math.floor(e.vencimiento / 1000) : 0;
    const estado = e.activo ? `**Activo** hasta <t:${vence}:f> (<t:${vence}:R>)` : "**Sin seguro**";
    return [
        `Estado: ${estado}`,
        `Prima: **${fmtNumero(cfg.precio)}** 🪙 · duración: **${cfg.horas} h**`,
        `Límites: una compra cada **${cfg.cooldownMs / seguro.HORA_MS} h** · como mucho **${cfg.topeMs / seguro.DIA_MS} días** por delante`,
        `Tu dinero gastable: **${fmtNumero(gastable)}** 🪙`,
    ];
}

/** Pantalla del seguro. `aviso` es lo que ha pasado al comprar o renovar (o el motivo de que no se pueda). */
function buildSeguro(userId, guildId, aviso = null, { origen = null } = {}) {
    const cfg = seguro.config(guildId);
    const e = seguro.estado(userId);
    const gastable = dinero.efectivo(userId) + dinero.negro(userId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const seccion = origenValido || "seguridad";
    const elementos = [bloque("🛡️ Tu seguro", lineasSeguro(e, cfg, gastable))];
    if (aviso) elementos.unshift(texto(aviso));
    const row = new ActionRowBuilder().addComponents(
        boton(
            conOrigen("dinero_seguro_comprar", origenValido),
            e.activo ? "🔁 Renovar seguro" : "🛡️ Comprar seguro",
            ButtonStyle.Success,
            gastable < cfg.precio,
        ),
        boton(`perfil_ecosec_${userId}_${userId}_${seccion}`, "◀ Economía", ButtonStyle.Secondary),
        boton(`perfil_seguroinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
    );
    return pantalla({
        color: 0x2ecc71,
        titulo: "## 🛡️ Seguro antirrobo",
        elementos,
        filas: [row],
        usuarioId: userId,
    });
}

module.exports = { EXPLICACION, buildSeguro };
