// 📝 Formularios del panel nuevo (#860): Decir y Proponer archivo, con los ids propios de Opciones.
const {
    FileUploadBuilder,
    LabelBuilder,
    MessageFlags,
    ModalBuilder,
    StringSelectMenuBuilder,
    TextInputBuilder,
    TextInputStyle,
} = require("discord.js");
const { VOCES_EDGE, vozEdge } = require("../../services/edgeTts");
const { efimero } = require("../../discord/respuestas");
const vozAjustes = require("../../systems/duende/vozAjustes");
const frases = require("../../systems/sonidos/decir");
const propuestas = require("../../systems/sonidos/propuestas");
const sonando = require("../../systems/sonidos/sonando");
const { registrarEspera } = require("../../systems/sonidos/latencia");
const { PANEL_ANTIGUO } = require("../constantes");
const { quienDe } = require("./comun");

/** Formulario de Decir: la frase (con el máximo de la persona) y la voz global marcada. */
function modalDecir(guildId, userId, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const fr = deps.frases || frases;
    const actual = vozEdge(aj.vozGlobal(guildId).voz);
    const voces = new StringSelectMenuBuilder()
        .setCustomId("voz")
        .addOptions(VOCES_EDGE.map((v) => ({ label: `${v.nombre} — ${v.detalle}`, value: v.id, default: v.id === actual })));
    return new ModalBuilder()
        .setCustomId("snd_modal_decir")
        .setTitle("🗣️ Decir algo")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Qué digo")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("frase")
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(fr.maximoDe(guildId, userId))
                        .setRequired(true),
                ),
            new LabelBuilder().setLabel("Voz").setStringSelectMenuComponent(voces),
        );
}

/** 🗣️ Decir algo: sin mensaje si suena bien; la frase sale en «Sonando ahora» sin dar XP. */
async function decir(interaction, deps = {}) {
    if (!interaction.guildId) return interaction.reply(efimero(PANEL_ANTIGUO));
    await interaction.deferUpdate();
    const texto = String(interaction.fields.getTextInputValue("frase") ?? "");
    const voz = interaction.fields.getStringSelectValues("voz")?.[0];
    const resumen = texto.length > 40 ? `${texto.slice(0, 40)}…` : texto;
    let dejaDeSonar = null;
    const anunciar = deps.sonando || sonando;
    const r = await (deps.frases || frases).decir(
        interaction.guildId,
        interaction.member?.voice?.channel ?? null,
        { texto, voz, userId: interaction.user.id, autor: quienDe(interaction) },
        {
            alEmpezar: (info) => {
                registrarEspera(interaction, info);
                dejaDeSonar = anunciar.anunciar({
                    guildId: interaction.guildId,
                    sonidoId: null,
                    nombre: `🗣️ «${resumen}»`,
                    quien: quienDe(interaction),
                });
            },
        },
    );
    dejaDeSonar?.();
    if (r.ok) return;
    const motivo = String(r.motivo ?? "");
    return interaction.followUp(efimero(/^[^\p{L}\p{N}\s]/u.test(motivo) ? motivo : `❌ ${motivo}`));
}

/** Formulario para proponer un sonido: nombre y archivo. */
function modalProponer() {
    return new ModalBuilder()
        .setCustomId("snd_modal_proponer")
        .setTitle("➕ Proponer un sonido")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Cómo se llama")
                .setTextInputComponent(
                    new TextInputBuilder().setCustomId("nombre").setStyle(TextInputStyle.Short).setMaxLength(32).setRequired(true),
                ),
            new LabelBuilder()
                .setLabel("Archivo (mp3, ogg o wav, 1 MB)")
                .setFileUploadComponent(new FileUploadBuilder().setCustomId("archivo").setMinValues(1).setMaxValues(1).setRequired(true)),
        );
}

/** 📁 Proponer archivo: valida y responde en privado con el mismo mensaje que el clásico. */
async function enviarPropuesta(interaction, deps = {}) {
    if (!interaction.guildId) return interaction.reply(efimero(PANEL_ANTIGUO));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const subido = interaction.fields.getUploadedFiles("archivo")?.first?.();
    if (!subido) return interaction.editReply("❌ No llegó ningún archivo.");
    const r = await (deps.propuestas || propuestas).proponer(interaction.guildId, {
        nombre: interaction.fields.getTextInputValue("nombre"),
        archivo: { nombreArchivo: subido.name, url: subido.url, tamano: subido.size },
        userId: interaction.user.id,
    });
    return interaction.editReply(
        r.ok ? `📥 **${r.propuesta.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.` : `❌ ${r.motivo}`,
    );
}

module.exports = { modalDecir, decir, modalProponer, enviarPropuesta };
