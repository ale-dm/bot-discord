// 📈 Config Global → Cripto (#1356): pantalla V2 por filas de ajustes, cada una con su botón (pausa, comisiones y
// límites), estado claro del mercado cuando está en pausa y vuelta a Config Global y al panel. Se conservan los mismos
// ids, formularios, permisos y auditoría.
const { ButtonStyle } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const { recortar } = require("../../core/formato");
const { pantallaAdmin, responderPantallaAdmin, boton, fila, filaBotones } = require("../pantallaAdmin");

const gremioDe = (interaction) => interaction.guild?.name || "";
const canalAvisos = (id) => (id ? `<#${recortar(id, 40)}>` : "solo DM");

function resumenMercado(c) {
    return c.pausa ? ["⏸️ **En pausa**: nadie puede comprar ni vender TTCL."] : ["▶️ **Abierto**: se puede comprar y vender TTCL."];
}

function filaMercado(c) {
    return fila({
        titulo: c.pausa ? "⏸️ Mercado en pausa" : "▶️ Mercado abierto",
        resumen: resumenMercado(c),
        boton: boton(
            "paneladmin_cfg_cripto_pausa",
            c.pausa ? "▶️ Reanudar mercado" : "⏸️ Pausar mercado",
            c.pausa ? ButtonStyle.Success : ButtonStyle.Danger,
        ),
    });
}

function filaComisiones(c) {
    const impacto = c.max_impacto_pct > 0 ? `**${c.max_impacto_pct} %**` : "sin tope";
    return fila({
        titulo: "💸 Comisiones y avisos",
        resumen: [
            `Fees: compra **${c.fee_buy_pct} %** · venta **${c.fee_sell_pct} %**`,
            `Impacto máx.: ${impacto} · Eventos: ${canalAvisos(c.eventos_canal)}`,
        ],
        boton: boton("paneladmin_cfg_cripto_market", "✏️ Editar", ButtonStyle.Primary),
    });
}

function filaLimites(c) {
    return fila({
        titulo: "💱 Límites y cooldowns",
        resumen: [
            `Compra: **${c.min_buy} – ${c.max_buy}** · Cooldown **${c.cooldown_buy_sec}s**`,
            `Venta: **${c.min_sell} – ${c.max_sell}** · Cooldown **${c.cooldown_sell_sec}s**`,
        ],
        boton: boton("paneladmin_cfg_cripto_limits", "✏️ Editar", ButtonStyle.Secondary),
    });
}

/** Pantalla V2 de 📈 Cripto: una fila por apartado con su botón y el estado del mercado bien visible. */
function buildCriptoPanel(guildId, { gremio = "", aviso = "" } = {}) {
    const c = guildSettings.getSettings(guildId).cripto;
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 📈 Cripto",
        tituloDibujo: "CRIPTO",
        detalle: "Mercado, comisiones y límites de TTCL",
        gremio,
        bloques: [aviso, "Configura comisiones y límites/cooldowns de compra-venta. El precio de TTCL sale del pool de liquidez."].filter(
            Boolean,
        ),
        elementos: [
            filaMercado(c),
            filaComisiones(c),
            filaLimites(c),
            fila({ titulo: "🪙 TTCL", resumen: "Pool de liquidez: reservas fijas en el código" }),
        ],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Abre la pantalla de Cripto editando el panel, con su cabecera dibujada. */
async function mostrarCripto(interaction) {
    await responderPantallaAdmin(interaction, () => buildCriptoPanel(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

module.exports = { buildCriptoPanel, mostrarCripto };
