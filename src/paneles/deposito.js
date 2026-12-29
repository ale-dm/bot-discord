// Pantalla del 📈 depósito a plazo (#518), dentro de /perfil → 💰 Economía: abrir uno con el dinero del
// banco (7, 30 o 90 días), ver el que está activo y cancelarlo antes de tiempo. Las reglas, en systems/depositos.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const depositos = require("../systems/depositos");
const dinero = require("../systems/dinero");
const { fmtNumero } = require("../core/formato");
const { pantalla, textoCampos } = require("./perfil/pantallaV2");

const volver = (userId) =>
    new ButtonBuilder().setCustomId(`perfil_ecosec_${userId}_${userId}_seguridad`).setLabel("◀ Economía").setStyle(ButtonStyle.Secondary);

function datosActivo(e, cfg, aviso) {
    const vence = Math.floor(e.vencimiento / 1000);
    const campos = [
        { name: "Importe", value: `**${fmtNumero(e.importe)}** 🪙`, inline: true },
        { name: "Interés", value: `+**${fmtNumero(e.interes)}** 🪙 (${cfg.pct[e.dias]} %)`, inline: true },
        { name: "Al vencer", value: `**${fmtNumero(e.total)}** 🪙`, inline: true },
        { name: "Vence", value: `<t:${vence}:f> (<t:${vence}:R>)`, inline: true },
        { name: "Plazo", value: `${e.dias} días`, inline: true },
    ];
    return {
        color: 0x3498db,
        titulo: "## 📈 Depósito a plazo",
        aviso,
        bloques: [
            e.vencido
                ? "Ha vencido: vuelve solo al banco con el interés en el próximo chequeo (cada 5 minutos)."
                : "El dinero está bloqueado hasta el vencimiento. Si lo cancelas antes, recuperas el principal y pierdes el interés.",
            textoCampos(campos),
        ],
    };
}

function datosNuevo(cfg, userId, aviso) {
    const plazos = depositos.PLAZOS.map(
        (d) =>
            `**${d} días** · ${cfg.pct[d]} % · interés **${fmtNumero(Math.floor((cfg.min * cfg.pct[d]) / 100))}** 🪙 por cada ${fmtNumero(cfg.min)}`,
    );
    return {
        color: 0x3498db,
        titulo: "## 📈 Depósito a plazo",
        aviso,
        bloques: [
            "Guarda dinero del **banco** durante un plazo y recupéralo con intereses. El efectivo no se toca. " +
                "Al vencer vuelve solo al banco; si lo cancelas antes, recuperas el principal pero pierdes el interés. " +
                "Solo un depósito activo por persona.",
            plazos.join("\n"),
            textoCampos([
                { name: "Límites", value: `De **${fmtNumero(cfg.min)}** a **${fmtNumero(cfg.max)}** 🪙`, inline: true },
                { name: "Tienes en el banco", value: `**${fmtNumero(dinero.banco(userId))}** 🪙`, inline: true },
            ]),
        ],
    };
}

/** Botones del depósito activo: cancelar (con confirmación) y volver. */
function filaActiva(e, userId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("dinero_deposito_cancelar")
            .setLabel("❌ Cancelar depósito")
            .setStyle(ButtonStyle.Danger)
            .setDisabled(e.vencido),
        volver(userId),
    );
}

/** Botones para abrir un depósito: un plazo por botón, desactivados si no llega el banco para el mínimo. */
function filaNuevo(cfg, userId) {
    return new ActionRowBuilder().addComponents(
        ...depositos.PLAZOS.map((d) =>
            new ButtonBuilder()
                .setCustomId(`dinero_deposito_abrir_${d}`)
                .setLabel(`${d} días · ${cfg.pct[d]} %`)
                .setStyle(ButtonStyle.Primary)
                .setDisabled(dinero.banco(userId) < cfg.min),
        ),
        volver(userId),
    );
}

/** Pantalla del depósito. `aviso` es el resultado de abrir o cancelar (o el motivo de que no se pueda). */
function buildDeposito(userId, guildId, aviso = null) {
    const cfg = depositos.config(guildId);
    const e = depositos.estado(userId);
    if (e) return pantalla({ ...datosActivo(e, cfg, aviso), filas: [filaActiva(e, userId)], usuarioId: userId });
    return pantalla({ ...datosNuevo(cfg, userId, aviso), filas: [filaNuevo(cfg, userId)], usuarioId: userId });
}

/** Confirmación antes de cancelar: enseña lo que se pierde de interés. */
function buildConfirmar(userId, guildId) {
    const e = depositos.estado(userId);
    const cfg = depositos.config(guildId);
    if (!e) return buildDeposito(userId, guildId, "❌ No tienes ningún depósito activo.");
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("dinero_deposito_confirmar").setLabel("✅ Sí, cancelar").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("dinero_deposito").setLabel("◀ No, seguir").setStyle(ButtonStyle.Secondary),
    );
    return pantalla({
        color: 0xe74c3c,
        titulo: "## ❌ Cancelar depósito",
        bloques: [
            `Si lo cancelas ahora, vuelven **${fmtNumero(e.importe)}** 🪙 al banco y pierdes **${fmtNumero(e.interes)}** 🪙 de interés ` +
                `(${cfg.pct[e.dias]} %). El depósito acabaría el <t:${Math.floor(e.vencimiento / 1000)}:f>.`,
        ],
        filas: [row],
        usuarioId: userId,
    });
}

module.exports = { buildDeposito, buildConfirmar };
