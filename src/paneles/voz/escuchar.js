// 👂 Escuchar desde el panel /voz (#971): escuchar a quien pulsa o a otra persona de su canal de voz,
// con el permiso `voz` y las mismas reglas que la escucha anterior (canal, a quién y re-escucha tras contestar).
const { LabelBuilder, ModalBuilder, UserSelectMenuBuilder } = require("discord.js");
const conectarVoz = require("../../systems/conectarVoz");
const escucharVoz = require("../../systems/escucharVoz");
const { efimero } = require("../../discord/respuestas");
const { IDS } = require("./constantes");

const CAMPO_USUARIO = "usuario";
const SIN_USUARIO = "❌ Elige a quién quiero escuchar.";

const sistemaDe = (deps) => deps.escucharVoz || escucharVoz;
const bloqueoDe = (interaction, deps) => (deps.conectarVoz || conectarVoz).bloqueo(interaction, deps);

function selectorUsuario() {
    return new UserSelectMenuBuilder()
        .setCustomId(CAMPO_USUARIO)
        .setPlaceholder("Elige a una persona")
        .setMinValues(1)
        .setMaxValues(1)
        .setRequired(true);
}

/** Formulario para escuchar a otra persona del canal. */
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

async function iniciar(interaction, opciones, deps) {
    const r = await sistemaDe(deps).iniciarEscucha(interaction, opciones, deps.escuchaDeps || {});
    if (!r.ok) return interaction.reply(efimero(r.aviso));
    return interaction.reply(efimero(`Escuchando a **${r.usuario.username}** en su próxima intervención de voz...`));
}

/** 👂 Escuchar: escucha a quien pulsa en su canal de voz, de una pulsación. */
function aMi(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    return iniciar(interaction, {}, deps);
}

/** 👂 Escuchar a…: abre el formulario con un selector de personas. */
function abrirModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    return interaction.showModal(modalEscuchar());
}

/** Envío del formulario: escucha a la persona elegida, si está en tu mismo canal de voz. */
function enviarModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const usuario = usuarioElegido(interaction);
    if (!usuario?.id) return interaction.reply(efimero(SIN_USUARIO));
    return iniciar(interaction, { usuario }, deps);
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
