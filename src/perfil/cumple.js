// 🎂 Cumpleaños dentro de ⚙️ Mis ajustes (#427/#1072/#1261): ver el tuyo, guardarlo con día y mes, borrarlo y ver
// los próximos cinco del servidor. Conserva la clave ACL `cumpleaños` también en sus botones y formularios, y el
// origen `_sec_personal` para que ⚙️ Mis ajustes vuelva a su sección.
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const cumpleanos = require("../systems/cumpleanos");
const { buildCumpleanos } = require("../paneles/perfil/cumple");
const { conOrigen, origenDeId } = require("../paneles/perfil/secciones");
const { avisoRapido, esPropia, enPrivado } = require("./ajustesComun");

const PREFIJO = "perfil_ajustes_cumple";
const ORIGENES = ["personal"];

function datos(interaction) {
    const parts = interaction.customId.split("_");
    return {
        accion: parts[2],
        ownerId: parts[3],
        targetId: parts[4],
        origen: origenDeId(interaction.customId, ORIGENES),
    };
}

function campo(id, label, placeholder, valor) {
    const input = new TextInputBuilder()
        .setCustomId(id)
        .setLabel(label)
        .setStyle(TextInputStyle.Short)
        .setPlaceholder(placeholder)
        .setMaxLength(2)
        .setRequired(true);
    if (valor) input.setValue(String(valor));
    return new ActionRowBuilder().addComponents(input);
}

function formulario(ownerId, targetId, actual, origen = null) {
    return new ModalBuilder()
        .setCustomId(conOrigen(`${PREFIJO}modal_${ownerId}_${targetId}`, origen))
        .setTitle("🎂 Tu cumpleaños")
        .addComponents(campo("dia", "Día (1-31)", "14", actual?.dia), campo("mes", "Mes (1-12)", "10", actual?.mes));
}

/** Un número entero de uno o dos dígitos, o null si no es solo cifras. */
function leerNumero(valor) {
    const s = String(valor ?? "").trim();
    return /^\d{1,2}$/.test(s) ? Number(s) : null;
}

module.exports = {
    formulario,
    componentHandlers: [
        { types: ["button"], prefixes: [PREFIJO], method: "handleButton", acl: "cumpleaños" },
        { types: ["modal"], prefixes: [PREFIJO], method: "handleModal", acl: "cumpleaños" },
    ],

    async handleButton(client, interaction) {
        const { accion, ownerId, targetId, origen } = datos(interaction);
        if (!esPropia(interaction, ownerId, targetId)) {
            return interaction.reply(avisoRapido("⛔ Solo puedes ver y cambiar tus propios ajustes."));
        }
        if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
        const userId = interaction.user.id;
        if (accion === "cumplefecha") {
            return interaction.showModal(formulario(userId, userId, cumpleanos.de(userId, interaction.guildId), origen));
        }
        if (accion === "cumpleborrar") {
            const habia = cumpleanos.borrar(userId, interaction.guildId);
            const aviso = habia ? "🗑️ He borrado tu cumpleaños." : "No tenías ningún cumpleaños guardado.";
            return enPrivado(interaction, () => buildCumpleanos(interaction.guildId, userId, aviso, { origen }));
        }
        return enPrivado(interaction, () => buildCumpleanos(interaction.guildId, userId, null, { origen }));
    },

    async handleModal(client, interaction) {
        const { ownerId, targetId, origen } = datos(interaction);
        if (!esPropia(interaction, ownerId, targetId)) {
            return interaction.reply(avisoRapido("⛔ Solo puedes ver y cambiar tus propios ajustes."));
        }
        if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
        const userId = interaction.user.id;
        const dia = leerNumero(interaction.fields.getTextInputValue("dia"));
        const mes = leerNumero(interaction.fields.getTextInputValue("mes"));
        if (dia === null || mes === null) {
            const aviso = "❌ Escribe el día y el mes con números (por ejemplo, 14 y 10).";
            return enPrivado(interaction, () => buildCumpleanos(interaction.guildId, userId, aviso, { origen }));
        }
        const r = cumpleanos.guardar(userId, interaction.guildId, dia, mes);
        const aviso = r.ok ? `🎂 Guardado: tu cumpleaños es el **${cumpleanos.textoFecha(dia, mes)}**. Te felicitaré ese día.` : r.mensaje;
        return enPrivado(interaction, () => buildCumpleanos(interaction.guildId, userId, aviso, { origen }));
    },
};
