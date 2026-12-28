// 💬 La presentación personal (#430/#1072): vive en /perfil → ⚙️ Mis ajustes y en ✏️ Presentación de 👤 Perfil.
// Conserva los ids ya publicados (`presentacion_editar_*` y `presentacion_modal`) y la clave ACL `presentacion`.
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags } = require("discord.js");
const presentaciones = require("../systems/presentaciones");
const { efimero } = require("../discord/respuestas");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

function formulario(userId) {
    const actual = presentaciones.obtener(userId);
    const texto = new TextInputBuilder()
        .setCustomId("texto")
        .setLabel("Tu presentación (vacío = borrarla)")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Betis, cine de terror y mala suerte en la ruleta")
        .setMaxLength(presentaciones.MAX_PRESENTACION)
        .setRequired(false);
    if (actual) texto.setValue(actual);
    return new ModalBuilder()
        .setCustomId("presentacion_modal")
        .setTitle("💬 Tu presentación")
        .addComponents(new ActionRowBuilder().addComponents(texto));
}

function esPropia(interaction) {
    const parts = interaction.customId.split("_");
    return parts[3] === interaction.user.id && parts[4] === interaction.user.id;
}

module.exports = {
    formulario,
    componentHandlers: [
        { types: ["modal"], prefixes: ["presentacion_modal"], method: "handleModal", acl: "presentacion" },
        { types: ["button"], prefixes: ["presentacion_editar_"], method: "handleButton", acl: "presentacion" },
        { types: ["button"], prefixes: ["perfil_ajustes_presentacion_"], method: "handleAjustes", acl: "presentacion" },
    ],

    // presentacion_editar_{userId}: el ✏️ Presentación del perfil propio. Solo abre el formulario a su dueño.
    async handleButton(client, interaction) {
        const dueno = interaction.customId.slice("presentacion_editar_".length);
        if (dueno !== interaction.user.id) return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia presentación."));
        return interaction.showModal(formulario(interaction.user.id));
    },

    // perfil_ajustes_presentacion_{owner}_{target}: el botón de ⚙️ Mis ajustes.
    async handleAjustes(client, interaction) {
        if (!esPropia(interaction)) return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia presentación."));
        return interaction.showModal(formulario(interaction.user.id));
    },

    async handleModal(client, interaction) {
        const r = presentaciones.guardar(interaction.user.id, interaction.fields.getTextInputValue("texto"));
        if (!r.ok) return interaction.reply(efimero(r.mensaje));
        return interaction.reply(
            efimero(r.texto ? `✅ Presentación guardada: «${presentaciones.escapar(r.texto)}»` : "🗑️ Presentación borrada."),
        );
    },
};
