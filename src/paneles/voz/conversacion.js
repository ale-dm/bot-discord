// 💬 Conversación de voz en directo desde el panel /voz (#971): modo, «solo con», tertulia y colgar.
// Con DUENDE_LIVE_MODEL=desactivado el panel no enseña su botón y este módulo tampoco arranca la conversación.
const { LabelBuilder, MessageFlags, ModalBuilder, StringSelectMenuBuilder, UserSelectMenuBuilder } = require("discord.js");
const liveVoz = require("../../services/duende/liveVoz");
const { liveDesactivado } = require("../../services/duende/liveVoz/constantes");
const conectarVoz = require("../../systems/conectarVoz");
const { createLogger } = require("../../core/logger");
const { efimero } = require("../../discord/respuestas");
const { IDS } = require("./constantes");
const { limpio } = require("./comun");
const repintado = require("./repintado");

const log = createLogger("VozEnVivo");
const CAMPO_MODO = "modo";
const CAMPO_CON = "con";
const CAMPO_TERTULIA = "tertulia";

const DESACTIVADA =
    "🔇 La conversación en directo está desactivada (gasta mucho saldo de Gemini). Puedes hablar con el Duende por escrito o usar 👂 Escuchar en /voz.";
const NO_SERVIDOR = "Esto solo funciona en un servidor.";
const COLGADA = "🔴 Conversación en directo terminada.";
const YA_ACTIVA = "Ya hay una conversación en directo en este servidor.";
const TERTULIA_CON = "La tertulia escucha a todo el canal: no se puede combinar con «con».";
const MOTIVO_COLGAR = "pedido desde /voz";

const liveDe = (deps) => deps.liveVoz || liveVoz;
const bloqueoDe = (interaction, deps) => (deps.conectarVoz || conectarVoz).bloqueo(interaction, deps);
const desactivadaDe = (deps) => (deps.liveDesactivado || liveDesactivado)();

function selectorModo() {
    return new StringSelectMenuBuilder()
        .setCustomId(CAMPO_MODO)
        .setRequired(true)
        .addOptions(
            { label: "Solo si le llamas por su nombre (por defecto)", value: "mencion", default: true },
            { label: "Siempre responde", value: "siempre" },
        );
}

function selectorTertulia() {
    return new StringSelectMenuBuilder()
        .setCustomId(CAMPO_TERTULIA)
        .setRequired(true)
        .addOptions(
            { label: "No: por turnos", value: "no", default: true },
            { label: "Sí: todo el canal a la vez (tertulia)", value: "si" },
        );
}

function selectorCon() {
    return new UserSelectMenuBuilder()
        .setCustomId(CAMPO_CON)
        .setPlaceholder("Cualquiera del canal (por turnos)")
        .setMinValues(0)
        .setMaxValues(1)
        .setRequired(false);
}

/** Formulario con las opciones que tenía la conversación en directo: modo, solo con y tertulia. */
function modalConversacion() {
    return new ModalBuilder()
        .setCustomId(IDS.modalConversacion)
        .setTitle("💬 Conversación en directo")
        .addLabelComponents(
            new LabelBuilder().setLabel("Cuándo contesta").setStringSelectMenuComponent(selectorModo()),
            new LabelBuilder().setLabel("Solo con (opcional)").setUserSelectMenuComponent(selectorCon()),
            new LabelBuilder().setLabel("Tertulia").setStringSelectMenuComponent(selectorTertulia()),
        );
}

function valores(interaction, campo) {
    const campos = interaction.fields;
    const v = typeof campos?.getStringSelectValues === "function" ? campos.getStringSelectValues(campo) : [];
    return Array.isArray(v) ? v : [v];
}

function personaElegida(interaction) {
    const seleccionados =
        typeof interaction.fields?.getSelectedUsers === "function" ? interaction.fields.getSelectedUsers(CAMPO_CON) : null;
    return seleccionados ? [...seleccionados.values()][0] || null : null;
}

function opcionesElegidas(interaction) {
    const soloSiLeLlaman = valores(interaction, CAMPO_MODO)[0] !== "siempre";
    const tertulia = valores(interaction, CAMPO_TERTULIA)[0] === "si";
    const con = personaElegida(interaction);
    return { soloSiLeLlaman, tertulia, con, soloEscuchaA: con?.id || null };
}

/** Repinta los paneles del servidor para que el botón de conversación diga 💬 Conversación o 📞 Colgar. */
function refrescar(interaction) {
    const client = interaction?.client;
    if (!client || typeof client.channels?.fetch !== "function") return;
    repintado.actualizar(client, interaction.guildId).catch((e) => log.debug(`No pude repintar el panel de voz: ${e.message}`));
}

function textoInicio(r, { soloSiLeLlaman, tertulia, con }) {
    const comoContesta = soloSiLeLlaman ? "Solo te contestará si dices «Duende» al hablar." : "Te contestará a todo lo que digas.";
    const aQuien = con ? ` Solo escuchará a **${limpio(con.username || "esa persona")}**.` : "";
    const comoEscucha = tertulia ? " Escucho a todo el canal a la vez (tertulia)." : "";
    return `🟢 Conversación en directo empezada en **${limpio(r.voiceChannel.name)}**. ${comoContesta}${aQuien}${comoEscucha} Dile que cuelgue o púlsame 📞 Colgar en /voz para terminarla.`;
}

function avisarFin(interaction, motivo) {
    interaction.channel
        ?.send(`🔴 Conversación en directo terminada${motivo ? ` (${motivo})` : ""}.`)
        .catch((e) => log.debug(`No se pudo avisar de que terminó la conversación: ${e.message}`));
    refrescar(interaction);
}

/** 💬 Conversación: si ya hay una en directo la cuelga; si no, abre el formulario de opciones. */
function abrir(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    if (desactivadaDe(deps)) return interaction.reply(efimero(DESACTIVADA));
    if (!interaction.guildId) return interaction.reply(efimero(NO_SERVIDOR));
    const live = liveDe(deps);
    if (live.hayConversacionActiva(interaction.guildId)) {
        live.pararConversacion(interaction.guildId, MOTIVO_COLGAR);
        refrescar(interaction);
        return interaction.reply(efimero(COLGADA));
    }
    return interaction.showModal(modalConversacion());
}

/** Envío del formulario: empieza la conversación en directo con las opciones elegidas. */
async function enviarModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    if (desactivadaDe(deps)) return interaction.reply(efimero(DESACTIVADA));
    if (!interaction.guildId) return interaction.reply(efimero(NO_SERVIDOR));
    const live = liveDe(deps);
    if (live.hayConversacionActiva(interaction.guildId)) return interaction.reply(efimero(YA_ACTIVA));
    const elegidas = opcionesElegidas(interaction);
    if (elegidas.tertulia && elegidas.soloEscuchaA) return interaction.reply(efimero(TERTULIA_CON));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const r = await live.empezarConversacion(interaction, {
        soloSiLeLlaman: elegidas.soloSiLeLlaman,
        soloEscuchaA: elegidas.soloEscuchaA,
        tertulia: elegidas.tertulia,
        onTerminada: (motivo) => avisarFin(interaction, motivo),
    });
    if (!r.ok) return interaction.editReply(r.error);
    log.info(
        `Conversación en directo empezada en ${r.voiceChannel.name} (pedida por ${interaction.user?.tag || interaction.user?.id} desde /voz)`,
    );
    refrescar(interaction);
    return interaction.editReply(textoInicio(r, elegidas));
}

module.exports = {
    CAMPO_MODO,
    CAMPO_CON,
    CAMPO_TERTULIA,
    DESACTIVADA,
    NO_SERVIDOR,
    COLGADA,
    YA_ACTIVA,
    TERTULIA_CON,
    modalConversacion,
    opcionesElegidas,
    abrir,
    enviarModal,
};
