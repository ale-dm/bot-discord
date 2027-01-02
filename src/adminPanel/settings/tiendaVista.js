// 🛒 Config Global → Tienda (#1356): pantalla V2 por filas de ajustes con su botón de editar (estado, cooldown, límite
// diario y canal de notificaciones) y vuelta a Config Global y al panel. Mismos ids, formulario, permisos y auditoría.
const { ButtonStyle } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const { recortar } = require("../../core/formato");
const { pantallaAdmin, responderPantallaAdmin, boton, fila, filaBotones } = require("../pantallaAdmin");

const gremioDe = (interaction) => interaction.guild?.name || "";
const canalNotif = (id) => (id ? `<#${recortar(id, 40)}>` : "No configurado");

function filaTienda(t) {
    return fila({
        titulo: t.enabled ? "🛒 Tienda activa" : "🛒 Tienda desactivada",
        resumen: [
            `Estado: ${t.enabled ? "**Activa**" : "**Desactivada**: no se puede comprar"}`,
            `Cooldown compra: **${t.buy_cooldown_sec}s** · Límite diario: **${t.daily_limit || "∞"}**`,
            `Canal de notificaciones: ${canalNotif(t.notif_channel_id)}`,
        ],
        boton: boton("paneladmin_cfg_tienda_edit", "✏️ Editar tienda", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 🛒 Tienda: sus ajustes en una fila con el botón que abre el formulario de siempre. */
function buildTiendaPanel(guildId, { gremio = "", aviso = "" } = {}) {
    const t = guildSettings.getSettings(guildId).tienda;
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🛒 Tienda",
        tituloDibujo: "TIENDA",
        detalle: "Estado, cooldown, límite y avisos",
        gremio,
        bloques: [aviso, "Configura estado de la tienda, cooldown, límite diario y canal de notificaciones."].filter(Boolean),
        elementos: [filaTienda(t)],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Abre la pantalla de la Tienda editando el panel, con su cabecera dibujada. */
async function mostrarTienda(interaction) {
    await responderPantallaAdmin(interaction, () => buildTiendaPanel(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

module.exports = { buildTiendaPanel, mostrarTienda };
