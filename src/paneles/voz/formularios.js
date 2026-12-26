// 📝 Formulario ✍️ Decir del panel /voz (#965) y envío a la cola compartida con origen `tts`.
const { LabelBuilder, MessageFlags, ModalBuilder, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const { VOCES_EDGE, vozEdge } = require("../../services/edgeTts");
const vozAjustes = require("../../systems/duende/vozAjustes");
const tts = require("../../systems/tts");
const { createLogger } = require("../../core/logger");
const { IDS } = require("./constantes");
const { quienDe } = require("./comun");

const log = createLogger("Voz");

/** Formulario de Decir: texto hasta 500 caracteres y la voz con la global del servidor marcada. */
function modalDecir(guildId, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const aEdge = deps.vozEdge || vozEdge;
    const actual = aEdge(aj.vozGlobal(guildId).voz);
    const voces = new StringSelectMenuBuilder()
        .setCustomId("voz")
        .addOptions(VOCES_EDGE.map((v) => ({ label: `${v.nombre} — ${v.detalle}`, value: v.id, default: v.id === actual })));
    return new ModalBuilder()
        .setCustomId(IDS.modalDecir)
        .setTitle("✍️ Decir en voz alta")
        .addLabelComponents(
            new LabelBuilder().setLabel("Qué digo").setTextInputComponent(
                new TextInputBuilder()
                    .setCustomId("texto")
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength((deps.tts || tts).MAX_TEXTO)
                    .setRequired(true),
            ),
            new LabelBuilder().setLabel("Voz").setStringSelectMenuComponent(voces),
        );
}

function vozElegida(interaction, deps) {
    const valores = typeof interaction.fields?.getStringSelectValues === "function" ? interaction.fields.getStringSelectValues("voz") : [];
    const valor = valores?.[0];
    return VOCES_EDGE.some((v) => v.id === valor) ? valor : null;
}

/** Encola la lectura con la voz elegida o la global, avisando en privado del resultado o de un fallo posterior. */
async function decir(interaction, deps = {}) {
    const guildId = interaction.guildId;
    const sistema = deps.tts || tts;
    const aj = deps.vozAjustes || vozAjustes;
    const texto = String(interaction.fields?.getTextInputValue("texto") ?? "");
    const elegida = vozElegida(interaction, deps);
    const global = aj.vozGlobal(guildId);
    const voz = elegida ? { ...global, voz: elegida } : global;
    let respondida = null;
    const avisar = (content) =>
        Promise.resolve(respondida)
            .then(() => interaction.followUp({ content, flags: MessageFlags.Ephemeral }))
            .catch((e) => log.warn(`No pude avisar de una lectura de /voz en ${guildId}: ${e.message}`));
    const r = sistema.encolar(
        guildId,
        {
            texto,
            voz,
            usuarioId: interaction.user?.id,
            autor: quienDe(interaction),
            canal: interaction.member?.voice?.channel ?? null,
            origen: "tts",
            avisar,
        },
        deps.ttsDeps || {},
    );
    if (!r.ok) {
        await interaction.reply({ content: r.motivo, flags: MessageFlags.Ephemeral });
        return;
    }
    const etiqueta = aj.describir(voz);
    const content = r.arranca
        ? `🔊 Reproduciendo con voz **${etiqueta}**...`
        : `🔁 Añadido a la cola (posición ${r.posicion}) — voz: **${etiqueta}**`;
    respondida = interaction.reply({ content, flags: MessageFlags.Ephemeral });
    await respondida;
}

module.exports = { modalDecir, decir };
