// 🛡️ Guardia desde el panel /voz (#970): ponerla en tu canal o en uno elegido, moverla o dejarla, siempre en privado.
// Las reglas (ventaja de nivel 20, solo quien la puso o un admin) son las de systems/guardia.js, las mismas que /duende.
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelSelectMenuBuilder,
    ChannelType,
    LabelBuilder,
    MessageFlags,
    ModalBuilder,
} = require("discord.js");
const sistemaGuardia = require("../../systems/guardia");
const conectarVoz = require("../../systems/conectarVoz");
const { esAdmin } = require("../../core/permisos");
const { efimero } = require("../../discord/respuestas");
const { IDS } = require("./constantes");
const { limpio } = require("./comun");

const CAMPO_CANAL = "canal";
const NO_CANAL = "🛡️ Entra en un canal de voz o elige uno con 📍 Elegir canal.";
const CANAL_INVALIDO = "❌ Elige un canal de voz del servidor para la guardia.";
const SIN_GUARDIA = "Ahora mismo no estoy de guardia.";
const DEJADA = "🚪 He dejado la guardia y me he salido del canal.";

const sistemaDe = (deps) => deps.guardia || sistemaGuardia;
const adminDe = (interaction, deps) => (deps.esAdmin || esAdmin)(interaction);
const bloqueoDe = (interaction, deps) => (deps.conectarVoz || conectarVoz).bloqueo(interaction, deps);

/** Lo que contesta al intentar poner o mover la guardia. */
function textoPuesta(r) {
    if (r.aviso) return r.aviso;
    if (!r.ok) return `❌ ${r.motivo}`;
    if (r.ya) return `🛡️ Ya estoy de guardia en **${limpio(r.canal)}**.`;
    return `🛡️ De guardia en **${limpio(r.canal)}**. Me quedo hasta que pulses 🚪 Dejar la guardia.`;
}

/** Formulario para elegir el canal de voz. */
function modalGuardia() {
    const canal = new ChannelSelectMenuBuilder()
        .setCustomId(CAMPO_CANAL)
        .setChannelTypes(ChannelType.GuildVoice)
        .setMinValues(1)
        .setMaxValues(1)
        .setRequired(true)
        .setPlaceholder("Elige un canal de voz");
    return new ModalBuilder()
        .setCustomId(IDS.modalGuardia)
        .setTitle("🛡️ Guardia")
        .addLabelComponents(new LabelBuilder().setLabel("¿En qué canal de voz me quedo?").setChannelSelectMenuComponent(canal));
}

/** Botones privados de la guardia activa: mover a tu canal (si no es el mismo), elegir otro o dejarla. */
function botonesGuardia(g, canalPropio) {
    const fila = [];
    if (canalPropio && String(canalPropio.id) !== String(g.canalId)) {
        fila.push(new ButtonBuilder().setCustomId(IDS.guardiaMover).setLabel("🛡️ Mover a mi canal").setStyle(ButtonStyle.Primary));
    }
    fila.push(new ButtonBuilder().setCustomId(IDS.guardiaElegir).setLabel("📍 Elegir canal"));
    fila.push(new ButtonBuilder().setCustomId(IDS.guardiaDejar).setLabel("🚪 Dejar la guardia").setStyle(ButtonStyle.Danger));
    return [new ActionRowBuilder().addComponents(...fila)];
}

/** Pantalla privada de la guardia activa con el estado y qué se puede hacer. */
function menuGuardia(g, canalPropio) {
    const nombre = limpio(g.canalNombre ?? g.canalId ?? "un canal");
    const desde = Math.floor((g.desde ?? Date.now()) / 1000);
    return efimero({
        content: `🛡️ Estoy de guardia en **${nombre}** desde <t:${desde}:R>, la puso <@${g.porUserId}>. ¿La muevo o la dejo?`,
        components: botonesGuardia(g, canalPropio),
        allowedMentions: { parse: [] },
    });
}

// Pone la guardia tras diferir la respuesta en privado; si el canal no vale, lo dice sin conectar.
async function poner(interaction, deps, canal) {
    const s = sistemaDe(deps);
    const r = await s.ponerSiPuede(canal, {
        porUserId: interaction.user.id,
        esAdmin: adminDe(interaction, deps),
        deps: deps.guardiaDeps || {},
    });
    return interaction.editReply(textoPuesta(r));
}

// 🛡️ Guardia del panel: sin guardia la pone en tu canal (o abre el formulario); con guardia abre el menú privado.
async function abrir(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const s = sistemaDe(deps);
    const admin = adminDe(interaction, deps);
    const g = s.actual(interaction.guildId);
    const impedimento = s.avisoParaPoner(interaction.guildId, interaction.user.id, admin);
    if (impedimento) return interaction.reply(efimero(impedimento));
    if (g) return interaction.reply(menuGuardia(g, interaction.member?.voice?.channel ?? null));
    const canal = interaction.member?.voice?.channel;
    if (!canal) return interaction.showModal(modalGuardia());
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    return poner(interaction, deps, canal);
}

// 🛡️ Mover a mi canal desde el menú privado: sustituye el menú por el resultado sin dejar botones viejos.
async function mover(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const s = sistemaDe(deps);
    const impedimento = s.avisoParaPoner(interaction.guildId, interaction.user.id, adminDe(interaction, deps));
    if (impedimento) return interaction.reply(efimero(impedimento));
    const canal = interaction.member?.voice?.channel;
    if (!canal) return interaction.reply(efimero(NO_CANAL));
    await interaction.deferUpdate();
    const r = await s.ponerSiPuede(canal, {
        porUserId: interaction.user.id,
        esAdmin: adminDe(interaction, deps),
        deps: deps.guardiaDeps || {},
    });
    return interaction.editReply({ content: textoPuesta(r), components: [], allowedMentions: { parse: [] } });
}

// 📍 Elegir canal desde el menú privado: abre el formulario.
function abrirElegir(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const impedimento = sistemaDe(deps).avisoParaPoner(interaction.guildId, interaction.user.id, adminDe(interaction, deps));
    if (impedimento) return interaction.reply(efimero(impedimento));
    return interaction.showModal(modalGuardia());
}

// 📍 Envío del formulario: valida el canal de voz y pone o mueve la guardia en ese canal.
async function enviarModal(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const impedimento = sistemaDe(deps).avisoParaPoner(interaction.guildId, interaction.user.id, adminDe(interaction, deps));
    if (impedimento) return interaction.reply(efimero(impedimento));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const elegido = [...(interaction.fields?.getSelectedChannels?.(CAMPO_CANAL)?.keys() ?? [])][0];
    const canal = elegido ? await interaction.guild?.channels?.fetch?.(elegido).catch(() => null) : null;
    if (!canal || canal.isVoiceBased?.() === false) return interaction.editReply(CANAL_INVALIDO);
    return poner(interaction, deps, canal);
}

// 🚪 Dejar la guardia desde el menú privado: quita los botones y dice si la había o no.
function dejar(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const s = sistemaDe(deps);
    const r = s.quitarSiPuede(interaction.guildId, {
        porUserId: interaction.user.id,
        esAdmin: adminDe(interaction, deps),
    });
    const limpioPayload = (content) => ({ content, components: [], allowedMentions: { parse: [] } });
    if (r.sinGuardia) return interaction.update(limpioPayload(SIN_GUARDIA));
    if (!r.ok) return interaction.reply(efimero(r.aviso));
    return interaction.update(limpioPayload(DEJADA));
}

module.exports = {
    CAMPO_CANAL,
    NO_CANAL,
    CANAL_INVALIDO,
    SIN_GUARDIA,
    DEJADA,
    modalGuardia,
    menuGuardia,
    abrir,
    poner,
    mover,
    abrirElegir,
    enviarModal,
    dejar,
};
