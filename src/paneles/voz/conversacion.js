// 💬 Conversación de voz desde el panel /voz (#713, #971): un solo botón 💬 Conversación / 📞 Colgar.
// - Modo gratis por turnos (por defecto, también con DUENDE_LIVE_MODEL=desactivado): Vosk local + chat del Duende +
//   Edge TTS, con quien pulsa o con la persona elegida (lo que antes era 👂 Escuchar y 👂 Escuchar a…).
// - Modo en directo con Gemini Live solo si DUENDE_LIVE_MODEL no está desactivado; conserva sus opciones (modo,
//   «solo con» y tertulia). Los botones antiguos de paneles publicados siguen atendidos.
const { LabelBuilder, MessageFlags, ModalBuilder, StringSelectMenuBuilder, UserSelectMenuBuilder } = require("discord.js");
const liveVoz = require("../../services/duende/liveVoz");
const { liveDesactivado } = require("../../services/duende/liveVoz/constantes");
const conectarVoz = require("../../systems/conectarVoz");
const conversacionVoz = require("../../systems/conversacionVoz");
const escucharVoz = require("../../systems/escucharVoz");
const { esAdmin } = require("../../core/permisos");
const { createLogger } = require("../../core/logger");
const { efimero } = require("../../discord/respuestas");
const { IDS } = require("./constantes");
const { limpio } = require("./comun");
const repintado = require("./repintado");

const log = createLogger("VozConversacion");
const CAMPO_MODO = "modo";
const CAMPO_CON = "con";
const CAMPO_TERTULIA = "tertulia";
const CAMPO_USUARIO = "usuario";
const NO_SERVIDOR = "Esto solo funciona en un servidor.";
const COLGADA = "🔴 Conversación terminada.";
const YA_ACTIVA = "Ya hay una conversación en este servidor.";
const TERTULIA_CON = "La tertulia escucha a todo el canal: no se puede combinar con «con».";
const MOTIVO_COLGAR = "pedido desde /voz";

const liveDe = (deps) => deps.liveVoz || liveVoz;
const gratisDe = (deps) => deps.escucharVoz || escucharVoz;
const estadoDe = (deps) => deps.conversacionVoz || conversacionVoz;
const adminDe = (deps, interaction) => (deps.esAdmin || esAdmin)(interaction);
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

function selectorUsuario() {
    return new UserSelectMenuBuilder()
        .setCustomId(CAMPO_USUARIO)
        .setPlaceholder("A ti (por defecto)")
        .setMinValues(0)
        .setMaxValues(1)
        .setRequired(false);
}

/** Formulario de la conversación en directo: modo, solo con y tertulia. */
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

/** Formulario de la conversación gratis por turnos: a quién escucha (vacío = a quien pulsa). */
function modalConversacionGratis() {
    return new ModalBuilder()
        .setCustomId(IDS.modalConversacion)
        .setTitle("💬 Conversación por turnos")
        .addLabelComponents(new LabelBuilder().setLabel("¿A quién escucho?").setUserSelectMenuComponent(selectorUsuario()));
}

function valores(interaction, campo) {
    const campos = interaction.fields;
    const v = typeof campos?.getStringSelectValues === "function" ? campos.getStringSelectValues(campo) : [];
    return Array.isArray(v) ? v : [v];
}

function personaElegida(interaction, campo = CAMPO_CON) {
    const seleccionados = typeof interaction.fields?.getSelectedUsers === "function" ? interaction.fields.getSelectedUsers(campo) : null;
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

function textoInicioGratis(r) {
    const nombre = limpio(r.usuario?.username || "esa persona");
    return `💬 Conversación por turnos empezada: escucho a **${nombre}** en su próxima intervención de voz. Púlsame 📞 Colgar en /voz para terminarla (corta tras 5 min sin hablar y a los 30 min como máximo).`;
}

function avisarFin(interaction, motivo) {
    interaction.channel
        ?.send(`🔴 Conversación en directo terminada${motivo ? ` (${motivo})` : ""}.`)
        .catch((e) => log.debug(`No se pudo avisar de que terminó la conversación: ${e.message}`));
    refrescar(interaction);
}

/** Estado de la conversación activa (gratis o en directo), o null si no hay ninguna. */
function estadoActivo(guildId, deps) {
    const info = estadoDe(deps).obtener(guildId);
    if (info) return info;
    if (liveDe(deps).hayConversacionActiva(guildId)) return { modo: "directo" };
    if (gratisDe(deps).estaEscuchando?.(guildId)) return { modo: "gratis" };
    return null;
}

function colgar(interaction, estado, deps) {
    if (estado.modo === "directo") liveDe(deps).pararConversacion(interaction.guildId, MOTIVO_COLGAR);
    else gratisDe(deps).detener(interaction.guildId, MOTIVO_COLGAR);
    refrescar(interaction);
    return interaction.reply(efimero(COLGADA));
}

/** 💬 Conversación: si ya hay una activa la cuelga; si no, abre el formulario del modo que toque. */
function abrir(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    if (!interaction.guildId) return interaction.reply(efimero(NO_SERVIDOR));
    const estado = estadoActivo(interaction.guildId, deps);
    if (estado) {
        const sistema = estadoDe(deps);
        const puede = sistema.puedeColgar(interaction.guildId, interaction.user?.id, { esAdmin: adminDe(deps, interaction) });
        if (!puede) return interaction.reply(efimero(sistema.AVISO_SOLO_OPENER || conversacionVoz.AVISO_SOLO_OPENER));
        return colgar(interaction, estado, deps);
    }
    return interaction.showModal(desactivadaDe(deps) ? modalConversacionGratis() : modalConversacion());
}

/** Empieza la conversación gratis por turnos (también la usan los botones antiguos del panel). */
async function empezarGratis(interaction, deps = {}, usuario = null) {
    const sistema = gratisDe(deps);
    const iniciar = sistema.iniciarConversacion || sistema.iniciarEscucha;
    const r = await iniciar.call(sistema, interaction, { usuario, onTerminada: () => refrescar(interaction) }, deps.escuchaDeps || {});
    if (!r.ok) return interaction.reply(efimero(r.aviso));
    refrescar(interaction);
    return interaction.reply(efimero(textoInicioGratis(r)));
}

async function iniciarDirecto(interaction, deps = {}) {
    if (estadoActivo(interaction.guildId, deps)) return interaction.reply(efimero(YA_ACTIVA));
    const elegidas = opcionesElegidas(interaction);
    if (elegidas.tertulia && elegidas.soloEscuchaA) return interaction.reply(efimero(TERTULIA_CON));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const r = await liveDe(deps).empezarConversacion(interaction, {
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

/** Envío del formulario: usa el modo gratis o el directo según DUENDE_LIVE_MODEL. */
async function enviarModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    if (!interaction.guildId) return interaction.reply(efimero(NO_SERVIDOR));
    if (desactivadaDe(deps)) return empezarGratis(interaction, deps, personaElegida(interaction, CAMPO_USUARIO));
    return iniciarDirecto(interaction, deps);
}

module.exports = {
    CAMPO_MODO,
    CAMPO_CON,
    CAMPO_TERTULIA,
    CAMPO_USUARIO,
    NO_SERVIDOR,
    COLGADA,
    YA_ACTIVA,
    TERTULIA_CON,
    AVISO_SOLO_OPENER: conversacionVoz.AVISO_SOLO_OPENER,
    modalConversacion,
    modalConversacionGratis,
    opcionesElegidas,
    estadoActivo,
    empezarGratis,
    abrir,
    enviarModal,
};
