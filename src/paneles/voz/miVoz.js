// ⚙️ Mi voz (#698): guardar o quitar la voz favorita de quien pulsa en este servidor, siempre en privado.
const { LabelBuilder, ModalBuilder, StringSelectMenuBuilder } = require("discord.js");
const { VOCES_EDGE } = require("../../services/edgeTts");
const vozAjustes = require("../../systems/duende/vozAjustes");
const vozFavorita = require("../../systems/vozFavorita");
const { efimero } = require("../../discord/respuestas");
const { IDS } = require("./constantes");

const CAMPO_VOZ = "voz";
const VOZ_SERVIDOR = "sin-voz";
const AVISO_INVALIDA = "❌ Elige una voz de la lista.";

const nombre = (id) => VOCES_EDGE.find((v) => v.id === id)?.nombre || id;

/** Formulario de ⚙️ Mi voz: la voz guardada marcada o, si no hay, la del servidor (que quita la guardada). */
function modalMiVoz(guildId, userId, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const favorita = deps.vozFavorita || vozFavorita;
    const guardada = favorita.guardada(guildId, userId);
    const servidor = aj.vozGlobal(guildId).voz;
    const voces = new StringSelectMenuBuilder().setCustomId(CAMPO_VOZ).addOptions([
        {
            label: "La del servidor (quitar mi voz)",
            value: VOZ_SERVIDOR,
            description: `Ahora: ${nombre(servidor)}`,
            default: !guardada,
        },
        ...VOCES_EDGE.map((v) => ({ label: `${v.nombre} — ${v.detalle}`, value: v.id, default: v.id === guardada })),
    ]);
    return new ModalBuilder()
        .setCustomId(IDS.modalMiVoz)
        .setTitle("⚙️ Mi voz")
        .addLabelComponents(new LabelBuilder().setLabel("Voz que se usa en ✍️ Decir").setStringSelectMenuComponent(voces));
}

function valorElegido(interaction) {
    const valores =
        typeof interaction.fields?.getStringSelectValues === "function" ? interaction.fields.getStringSelectValues(CAMPO_VOZ) : [];
    return Array.isArray(valores) ? valores[0] : valores;
}

/** ⚙️ Mi voz: abre el formulario privado con la voz guardada (o la del servidor). */
function abrir(interaction, deps = {}) {
    return interaction.showModal(modalMiVoz(interaction.guildId, interaction.user?.id, deps));
}

/** Envío del formulario: guarda la voz elegida o quita la guardada; un valor manipulado no toca nada. */
function enviarModal(interaction, deps = {}) {
    const guildId = interaction.guildId;
    const userId = interaction.user?.id;
    const aj = deps.vozAjustes || vozAjustes;
    const favorita = deps.vozFavorita || vozFavorita;
    const servidor = nombre(aj.vozGlobal(guildId).voz);
    const valor = valorElegido(interaction);
    if (valor === VOZ_SERVIDOR) {
        const tenia = favorita.guardada(guildId, userId);
        favorita.quitar(guildId, userId);
        const texto = tenia
            ? `⚙️ He quitado tu voz guardada. Volverás a usar la del servidor (${servidor}).`
            : `⚙️ No tenías voz guardada; sigues usando la del servidor (${servidor}).`;
        return interaction.reply(efimero(texto));
    }
    if (!VOCES_EDGE.some((v) => v.id === valor)) return interaction.reply(efimero(AVISO_INVALIDA));
    favorita.guardar(guildId, userId, valor);
    return interaction.reply(efimero(`⚙️ Tu voz guardada es **${nombre(valor)}**. Se usará en ✍️ Decir salvo que elijas otra ahí.`));
}

module.exports = { CAMPO_VOZ, VOZ_SERVIDOR, AVISO_INVALIDA, modalMiVoz, abrir, enviarModal };
