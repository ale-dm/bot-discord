// ⚙️ Config Global / 🏦 Banco → 🛡️ Economía (#526, #518 y #1349): seguro antirrobo (prima, duración, cooldown y
// tope), depósito a plazo (importes e interés de cada plazo) y acceso a 🎟️ Más economía. Pantalla V2 por filas con
// cabecera dibujada y vuelta al banco, a Config Global y al panel; los formularios y la auditoría siguen igual.
const { ButtonStyle } = require("discord.js");
const seguro = require("../../systems/seguroAntirrobo");
const depositos = require("../../systems/depositos");
const { fmtNumero } = require("../../core/formato");
const { modalConCampos } = require("../common");
const { guardarAuditado } = require("./guardar");
const { pantallaAdmin, responderPantallaAdmin, responderFormulario, boton, fila, filaBotones } = require("../pantallaAdmin");

const INTRO =
    "El **seguro antirrobo** y el **depósito a plazo** se usan desde `/perfil` → 💰 Economía. Aquí se ajusta lo que " +
    "cuestan, lo que duran y lo que pagan.";
const gremioDe = (interaction) => interaction.guild?.name || "";
const entero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

function filaSeguro(cfg) {
    return fila({
        titulo: "🛡️ Seguro antirrobo",
        resumen: [
            `Prima: **${fmtNumero(cfg.precio)}** 🪙 · duración **${cfg.horas} h**`,
            `Cooldown entre compras: **${cfg.cooldownMs / seguro.HORA_MS} h** · tope por delante: **${cfg.topeMs / seguro.DIA_MS} días**`,
        ],
        boton: boton("paneladmin_cfg_economia_seguro_edit", "✏️ Editar", ButtonStyle.Primary),
    });
}

function filaDeposito(dep) {
    return fila({
        titulo: "📈 Depósito a plazo",
        resumen: [
            `Importes: de **${fmtNumero(dep.min)}** a **${fmtNumero(dep.max)}** 🪙`,
            `Interés: 7 días **${dep.pct[7]} %** · 30 días **${dep.pct[30]} %** · 90 días **${dep.pct[90]} %**`,
        ],
        boton: boton("paneladmin_cfg_economia_deposito_edit", "✏️ Editar", ButtonStyle.Primary),
    });
}

function filaMasEconomia() {
    return fila({
        titulo: "🎟️ Más economía",
        resumen: "Lotería, torneo de casino, carreras y bingo",
        boton: boton("paneladmin_ecox_home", "Abrir ▸", ButtonStyle.Secondary),
    });
}

function buildEconomiaPanel(guildId, aviso = "", gremio = "") {
    const cfg = seguro.config(guildId);
    const dep = depositos.config(guildId);
    return pantallaAdmin({
        seccion: "banco",
        titulo: "## 🛡️ Economía y depósito",
        tituloDibujo: "ECONOMÍA Y DEPÓSITO",
        detalle: "Seguro antirrobo y depósito a plazo",
        gremio,
        bloques: [aviso, INTRO].filter(Boolean),
        elementos: [filaSeguro(cfg), filaDeposito(dep), filaMasEconomia()],
        filas: [
            filaBotones(
                boton("paneladmin_bank_home", "◀ Banco", ButtonStyle.Secondary),
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Abre la pantalla de 🛡️ Economía y depósito en el mismo mensaje, con su cabecera dibujada. */
async function mostrarPanelEconomia(interaction) {
    await responderPantallaAdmin(interaction, () => buildEconomiaPanel(interaction.guildId, "", gremioDe(interaction)), {
        edicion: true,
    });
    return true;
}

/** Pinta en el panel (o en privado si el formulario no viene de su mensaje) el resultado de guardar, con aviso. */
async function responderEconomia(interaction, guildId, aviso) {
    await responderFormulario(interaction, () => buildEconomiaPanel(guildId, aviso, gremioDe(interaction)));
    return true;
}

async function abrirModalSeguro(interaction, guildId) {
    const cfg = seguro.config(guildId);
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_economia_seguro_modal", "Seguro antirrobo", [
            { id: "precio", label: "Prima (monedas)", value: String(cfg.precio) },
            { id: "horas", label: "Duración (horas)", value: String(cfg.horas) },
            { id: "cooldown", label: "Cooldown entre compras (h)", value: String(cfg.cooldownMs / seguro.HORA_MS) },
            { id: "tope", label: "Tope por delante (días)", value: String(cfg.topeMs / seguro.DIA_MS) },
        ]),
    );
    return true;
}

async function guardarSeguro(interaction, id, guildId) {
    const campo = (nombre) => Number(interaction.fields.getTextInputValue(nombre).trim());
    const precio = campo("precio");
    const horas = campo("horas");
    const cooldown = campo("cooldown");
    const tope = campo("tope");
    if (!entero(precio, 1, 1_000_000) || !entero(horas, 1, 720) || !entero(cooldown, 0, 720) || !entero(tope, 1, 365)) {
        return responderEconomia(interaction, guildId, "❌ Prima 1-1.000.000, horas 1-720, cooldown 0-720 y tope 1-365 (números enteros).");
    }
    guardarAuditado(guildId, interaction.user.id, "settings.economia.update", {
        "economia.seguro_precio": precio,
        "economia.seguro_horas": horas,
        "economia.seguro_cooldown_h": cooldown,
        "economia.seguro_tope_dias": tope,
    });
    return responderEconomia(interaction, guildId, "✅ Seguro antirrobo actualizado.");
}

async function abrirModalDeposito(interaction, guildId) {
    const cfg = depositos.config(guildId);
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_economia_deposito_modal", "Depósito a plazo", [
            { id: "min", label: "Importe mínimo", value: String(cfg.min) },
            { id: "max", label: "Importe máximo", value: String(cfg.max) },
            { id: "pct7", label: "Interés a 7 días (%)", value: String(cfg.pct[7]) },
            { id: "pct30", label: "Interés a 30 días (%)", value: String(cfg.pct[30]) },
            { id: "pct90", label: "Interés a 90 días (%)", value: String(cfg.pct[90]) },
        ]),
    );
    return true;
}

async function guardarDeposito(interaction, id, guildId) {
    const campo = (nombre) => Number(interaction.fields.getTextInputValue(nombre).trim());
    const min = campo("min");
    const max = campo("max");
    const pct = { 7: campo("pct7"), 30: campo("pct30"), 90: campo("pct90") };
    if (!entero(min, 1, 1_000_000) || !entero(max, min, 1_000_000) || !Object.values(pct).every((p) => entero(p, 0, 100))) {
        return responderEconomia(
            interaction,
            guildId,
            "❌ Mínimo 1-1.000.000, máximo mayor o igual que el mínimo (hasta 1.000.000) e intereses 0-100 %.",
        );
    }
    guardarAuditado(guildId, interaction.user.id, "settings.economia.deposito.update", {
        "economia.deposito_min": min,
        "economia.deposito_max": max,
        "economia.deposito_pct_7": pct[7],
        "economia.deposito_pct_30": pct[30],
        "economia.deposito_pct_90": pct[90],
    });
    return responderEconomia(interaction, guildId, "✅ Depósito a plazo actualizado.");
}

module.exports = {
    buildEconomiaPanel,
    mostrarPanelEconomia,
    abrirModalSeguro,
    guardarSeguro,
    abrirModalDeposito,
    guardarDeposito,
};
