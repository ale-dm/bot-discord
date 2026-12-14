// Panel admin → Niveles → 🎁 Ventajas: ver y cambiar los escalones (nivel:valor) de cada ventaja por nivel (#789).
const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const ventajas = require("../../systems/ventajas");
const adminAudit = require("../../systems/adminAudit");
const { simpleModal } = require("../common");

const ID_SELECT = "paneladmin_levels_ventaja_sel";
const PREFIJO_MODAL = "paneladmin_levels_ventaja_modal_";
const COLOR = 0xe67e22;
const MAX_DESCRIPCION = 4096;
const efimero = (content) => ({ content, flags: MessageFlags.Ephemeral });
const textoPlano = (escalones) => escalones.map(([nivel, valor]) => `${nivel}:${valor}`).join(", ");

function vistaVentajas(guildId) {
    const lineas = Object.entries(ventajas.VENTAJAS).map(
        ([clave, ventaja]) => `• **${ventaja.nombre}** — ${ventajas.describirEscalones(clave, ventajas.escalonesDe(guildId, clave))}`,
    );
    const descripcion = `${lineas.join("\n")}\n\nElige una ventaja para cambiar sus escalones. Se escriben como \`nivel:valor\` separados por comas; si lo dejas vacío, vuelve a los valores por defecto.`;
    const embed = new EmbedBuilder()
        .setTitle("🎁 Ventajas por nivel")
        .setDescription(descripcion.slice(0, MAX_DESCRIPCION))
        .setColor(COLOR);
    const select = new StringSelectMenuBuilder()
        .setCustomId(ID_SELECT)
        .setPlaceholder("Elige una ventaja")
        .addOptions(
            Object.entries(ventajas.VENTAJAS).map(([clave, ventaja]) => ({
                label: ventaja.nombre.slice(0, 100),
                value: clave,
                description: ventajas.describirEscalones(clave, ventajas.escalonesDe(guildId, clave)).slice(0, 100),
            })),
        );
    const row = new ActionRowBuilder().addComponents(select);
    return { embeds: [embed], components: [row] };
}

async function boton(interaction) {
    if (interaction.customId !== "paneladmin_levels_ventajas") return false;
    await interaction.update(vistaVentajas(interaction.guildId));
    return true;
}

/** Al elegir una ventaja en el selector se abre su formulario con los escalones actuales. */
async function selectTexto(interaction) {
    if (interaction.customId !== ID_SELECT) return false;
    const clave = interaction.values[0];
    const ventaja = ventajas.VENTAJAS[clave];
    if (!ventaja) {
        await interaction.reply(efimero("Esa ventaja no existe."));
        return true;
    }
    const actuales = textoPlano(ventajas.escalonesDe(interaction.guildId, clave));
    await interaction.showModal(
        simpleModal(`${PREFIJO_MODAL}${clave}`, `🎁 ${ventaja.nombre}`.slice(0, 45), [
            {
                id: "escalones",
                label: "Escalones: nivel:valor (vacío = defecto)",
                placeholder: "12:5, 20:10",
                value: actuales,
                paragraph: true,
                maxLength: 200,
            },
        ]),
    );
    return true;
}

async function modal(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO_MODAL)) return false;
    const clave = id.slice(PREFIJO_MODAL.length);
    const ventaja = ventajas.VENTAJAS[clave];
    if (!ventaja) {
        await interaction.reply(efimero("Esa ventaja no existe."));
        return true;
    }
    const guildId = interaction.guildId;
    const texto = interaction.fields.getTextInputValue("escalones").trim();
    if (!texto) {
        ventajas.restablecerEscalones(guildId, clave);
        adminAudit.logAdminAction({
            guildId,
            actorId: interaction.user.id,
            action: "xp.ventaja.reset",
            details: { ventaja: clave },
        });
        await interaction.reply(efimero(`✅ **${ventaja.nombre}** vuelve a sus escalones por defecto.`));
        return true;
    }
    const escalones = ventajas.parsearEscalones(texto);
    if (!escalones) {
        await interaction.reply(
            efimero("❌ Escalones inválidos. Usa `nivel:valor` enteros positivos, con niveles crecientes (ejemplo: `12:5, 20:10`)."),
        );
        return true;
    }
    ventajas.guardarEscalones(guildId, clave, escalones);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "xp.ventaja.set",
        details: { ventaja: clave, escalones },
    });
    await interaction.reply(efimero(`✅ **${ventaja.nombre}**: ${ventajas.describirEscalones(clave, escalones)}.`));
    return true;
}

module.exports = { boton, modal, selectTexto };
