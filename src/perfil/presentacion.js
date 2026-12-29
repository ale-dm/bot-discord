// 💬 La presentación personal (#430/#1072): vive en /perfil → ⚙️ Mis ajustes y en ✏️ Presentación de 👤 Perfil.
// Conserva los ids ya publicados (`presentacion_editar_*` y `presentacion_modal`) y la clave ACL `presentacion`.
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags } = require("discord.js");
const presentaciones = require("../systems/presentaciones");
const { buildAjustes } = require("../paneles/perfil/ajustes");
const { conOrigen, origenDeId } = require("../paneles/perfil/secciones");
const { efimero } = require("../discord/respuestas");
const { enPrivado } = require("./ajustesComun");
const { actualizar } = require("./respuestaV2");

const PREFIJO_MODAL_AJUSTES = "perfil_ajustes_presentacionmodal_";
const MODAL_SOBREMI = "presentacion_modal_sec_sobremi";
const ORIGENES = ["personal"];
const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

function crearFormulario(userId, customId) {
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
        .setCustomId(customId)
        .setTitle("💬 Tu presentación")
        .addComponents(new ActionRowBuilder().addComponents(texto));
}

function formulario(userId, origen = null) {
    return crearFormulario(userId, origen === "sobremi" ? MODAL_SOBREMI : "presentacion_modal");
}

function formularioAjustes(ownerId, targetId, origen = null) {
    return crearFormulario(ownerId, conOrigen(`${PREFIJO_MODAL_AJUSTES}${ownerId}_${targetId}`, origen));
}

function avisoGuardado(r) {
    return r.texto ? `✅ Presentación guardada: «${presentaciones.escapar(r.texto)}»` : "🗑️ Presentación borrada.";
}

function esPropia(interaction) {
    const parts = interaction.customId.split("_");
    return parts[3] === interaction.user.id && parts[4] === interaction.user.id;
}

module.exports = {
    formulario,
    componentHandlers: [
        { types: ["modal"], prefixes: ["presentacion_modal"], method: "handleModal", acl: "presentacion" },
        { types: ["modal"], prefixes: [PREFIJO_MODAL_AJUSTES], method: "handleModalAjustes", acl: "presentacion" },
        { types: ["button"], prefixes: ["presentacion_editar_"], method: "handleButton", acl: "presentacion" },
        { types: ["button"], prefixes: ["perfil_ajustes_presentacion_"], method: "handleAjustes", acl: "presentacion" },
    ],

    // presentacion_editar_{userId}[_sec_sobremi]: el ✏️ Editar del perfil propio. Solo abre el formulario a su dueño.
    async handleButton(client, interaction) {
        const parts = interaction.customId.split("_");
        const dueno = parts[2];
        if (dueno !== interaction.user.id) return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia presentación."));
        const origen = parts[3] === "sec" && parts[4] === "sobremi" ? "sobremi" : null;
        return interaction.showModal(formulario(interaction.user.id, origen));
    },

    // perfil_ajustes_presentacion_{owner}_{target}[_sec_personal]: el botón de ⚙️ Mis ajustes.
    async handleAjustes(client, interaction) {
        if (!esPropia(interaction)) return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia presentación."));
        const parts = interaction.customId.split("_");
        return interaction.showModal(formularioAjustes(parts[3], parts[4], origenDeId(interaction.customId, ORIGENES)));
    },

    // Modal ya publicado: sigue contestando con la confirmación sin tocar el mensaje; el abierto desde la sección
    // «Sobre mí» repinta esa sección con el aviso (no la portada).
    async handleModal(client, interaction) {
        const r = presentaciones.guardar(interaction.user.id, interaction.fields.getTextInputValue("texto"));
        if (!r.ok) return interaction.reply(efimero(r.mensaje));
        if (interaction.customId === MODAL_SOBREMI && interaction.guild && interaction.guildId) {
            const perfil = require("../paneles/perfil/ficha");
            return actualizar(interaction, () =>
                perfil.buildPerfil(interaction.guild, interaction.user.id, interaction.user.id, avisoGuardado(r), {
                    tarjeta: true,
                    seccion: "sobremi",
                }),
            );
        }
        return interaction.reply(efimero(avisoGuardado(r)));
    },

    // Modal de ⚙️ Mis ajustes: guarda y repinta la sección de lo personal (en privado) con el aviso.
    async handleModalAjustes(client, interaction) {
        if (!esPropia(interaction)) return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia presentación."));
        if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
        const r = presentaciones.guardar(interaction.user.id, interaction.fields.getTextInputValue("texto"));
        if (!r.ok) return interaction.reply(efimero(r.mensaje));
        const seccion = origenDeId(interaction.customId, ORIGENES) || "personal";
        return enPrivado(interaction, () => buildAjustes(interaction.guildId, interaction.user.id, avisoGuardado(r), { seccion }));
    },
};
