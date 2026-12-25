// /duende: hablar con el Duende y gestionar sus personalidades y lo que recuerda de la gente.
// Las piezas están en systems/duende (config, memoria, personas) y services/duende (gemini,
// herramientas, voz); aquí queda el comando y la construcción del prompt.

const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const recuerdosAuto = require("../../systems/duende/recuerdosAuto");
const { hablar } = require("../../services/duende/chat/hablar");
const acciones = require("../../paneles/duendeAcciones");
const { formularioEdicion } = require("../../discord/mensajes/recuerdos");
const silencio = require("../../systems/duende/silencio");

// 🔇 Silencio temporal en este canal (#668): cualquiera puede callar o levantar al Duende; las respuestas son públicas.
async function callarCanal(interaction, minutos) {
    const r = silencio.silenciar(interaction.channelId, minutos);
    return interaction.reply({ content: silencio.textoCallado(r.hasta), allowedMentions: { parse: [] } });
}

async function levantarCanal(interaction) {
    if (!silencio.levantar(interaction.channelId)) {
        return interaction.reply({ content: "🔊 No estaba callado en este canal.", flags: MessageFlags.Ephemeral });
    }
    return interaction.reply({ content: silencio.TEXTO_HABLAR, allowedMentions: { parse: [] } });
}

module.exports = {
    async handleRecuerdoAuto(client, interaction) {
        const [, decision, id] = /^recuerdo_auto_(ok|no|edit)_(\d+)$/.exec(interaction.customId) || [];
        if (!decision) return;
        // ✏️ Editar (#386): solo un admin; abre un formulario con el texto para corregirlo antes de guardarlo.
        if (decision === "edit") {
            const p = recuerdosAuto.puedeDecidir(id, interaction.user.id);
            if (!p.ok) return interaction.reply({ content: `⚠️ ${p.mensaje}`, flags: MessageFlags.Ephemeral });
            return interaction.showModal(formularioEdicion(id, p.texto));
        }
        const r = recuerdosAuto.resolver(id, interaction.user.id, decision === "ok");
        if (!r.ok) return interaction.reply({ content: `⚠️ ${r.mensaje}`, flags: MessageFlags.Ephemeral });
        return interaction.update({ content: r.mensaje, embeds: [], components: [] });
    },

    // El formulario de ✏️ Editar: guarda el texto corregido (un texto de menos de 3 caracteres se rechaza y la propuesta sigue pendiente).
    async handleRecuerdoAutoModal(client, interaction) {
        const id = interaction.customId.replace("recuerdo_auto_modal_", "");
        const r = recuerdosAuto.resolver(id, interaction.user.id, true, interaction.fields.getTextInputValue("texto"));
        if (!r.ok) return interaction.reply({ content: `⚠️ ${r.mensaje}`, flags: MessageFlags.Ephemeral });
        return interaction.update({ content: r.mensaje, embeds: [], components: [] });
    },

    componentHandlers: [
        // 🧠 Recuerdos automáticos (#15): ✅ Guardar / ✏️ Editar / ❌ Descartar de la propuesta (llega por DM a los admins).
        { types: ["button"], prefixes: ["recuerdo_auto_"], method: "handleRecuerdoAuto", acl: "duende" },
        { types: ["modal"], prefixes: ["recuerdo_auto_modal_"], method: "handleRecuerdoAutoModal", acl: "duende" },
        { types: ["button"], prefixes: ["duendepanel_"], method: "handleButton", acl: "duende" },
        { types: ["stringSelect"], prefixes: ["duendepanel_"], method: "handleSelect", acl: "duende" },
        { types: ["userSelect"], prefixes: ["duendepanel_"], method: "handleUserSelect", acl: "duende" },
        { types: ["modal"], prefixes: ["duendepanel_"], method: "handleModal", acl: "duende" },
    ],
    data: new SlashCommandBuilder()
        .setName("duende")
        .setDescription("🤖 El Duende: habla con él, sus recuerdos y sus personalidades")
        .addStringOption((o) =>
            o
                .setName("silencio")
                .setDescription("🔇 Callarlo en este canal unos minutos o que vuelva a hablar")
                .setRequired(false)
                .addChoices({ name: "callar", value: "callar" }, { name: "levantar", value: "levantar" }),
        )
        .addIntegerOption((o) =>
            o
                .setName("minutos")
                .setDescription("Minutos que se calla (1-60; por defecto 10)")
                .setMinValue(1)
                .setMaxValue(60)
                .setRequired(false),
        ),
    hablar,

    // /duende: sin opciones abre el panel (solo lo ve quien lo abre); con silencio, calla o levanta en este canal.
    async run(client, interaction) {
        const opciones = interaction.options;
        const accion = typeof opciones?.getString === "function" ? opciones.getString("silencio") : null;
        if (accion === "callar") return callarCanal(interaction, opciones.getInteger?.("minutos") ?? null);
        if (accion === "levantar") return levantarCanal(interaction);
        await interaction.reply({ ...acciones.vistaInicio(interaction), flags: MessageFlags.Ephemeral });
    },

    handleButton: acciones.handleButton,
    handleSelect: acciones.handleSelect,
    handleUserSelect: acciones.handleUserSelect,
    handleModal: acciones.handleModal,
};
