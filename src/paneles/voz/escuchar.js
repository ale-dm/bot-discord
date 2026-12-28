// 👂 Botones antiguos de Escuchar y 👂 Escuchar a… de paneles /voz ya publicados (#971, #713): ya no salen en el
// panel nuevo (todo va en 💬 Conversación), pero siguen funcionando y empiezan la conversación gratis por turnos.
const { LabelBuilder, ModalBuilder, UserSelectMenuBuilder } = require("discord.js");
const conectarVoz = require("../../systems/conectarVoz");
const { efimero } = require("../../discord/respuestas");
const { IDS } = require("./constantes");
const { empezarGratis } = require("./conversacion");

const CAMPO_USUARIO = "usuario";
const SIN_USUARIO = "❌ Elige a quién quiero escuchar.";

const bloqueoDe = (interaction, deps) => (deps.conectarVoz || conectarVoz).bloqueo(interaction, deps);

function selectorUsuario() {
    return new UserSelectMenuBuilder()
        .setCustomId(CAMPO_USUARIO)
        .setPlaceholder("Elige a una persona")
        .setMinValues(1)
        .setMaxValues(1)
        .setRequired(true);
}

/** Formulario antiguo para escuchar a otra persona del canal. */
function modalEscuchar() {
    return new ModalBuilder()
        .setCustomId(IDS.modalEscuchar)
        .setTitle("👂 Escuchar en tu canal de voz")
        .addLabelComponents(new LabelBuilder().setLabel("¿A quién escucho?").setUserSelectMenuComponent(selectorUsuario()));
}

function usuarioElegido(interaction) {
    const seleccionados =
        typeof interaction.fields?.getSelectedUsers === "function" ? interaction.fields.getSelectedUsers(CAMPO_USUARIO) : null;
    if (!seleccionados) return null;
    return [...seleccionados.values()][0] || null;
}

/** 👂 Escuchar antiguo: escucha a quien pulsa en su canal de voz. */
function aMi(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    return empezarGratis(interaction, deps, null);
}

/** 👂 Escuchar a… antiguo: abre el formulario con un selector de personas. */
function abrirModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    return interaction.showModal(modalEscuchar());
}

/** Envío del formulario antiguo: escucha a la persona elegida, si está en tu mismo canal de voz. */
function enviarModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const usuario = usuarioElegido(interaction);
    if (!usuario?.id) return interaction.reply(efimero(SIN_USUARIO));
    return empezarGratis(interaction, deps, usuario);
}

module.exports = {
    CAMPO_USUARIO,
    SIN_USUARIO,
    modalEscuchar,
    usuarioElegido,
    aMi,
    abrirModal,
    enviarModal,
};
