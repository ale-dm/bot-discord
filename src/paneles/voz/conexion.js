// 🔌 Conectar, alargar y salir desde el panel /voz (#969): estado, entradas privadas, formulario de canal y duración.
// Conserva las reglas de /voz (guardia, permisos, canal lleno, duración por nivel y aviso de salida).
const { ChannelSelectMenuBuilder, ChannelType, LabelBuilder, MessageFlags, ModalBuilder, StringSelectMenuBuilder } = require("discord.js");
const presencia = require("../../systems/presencia");
const conectarVoz = require("../../systems/conectarVoz");
const ventajas = require("../../systems/ventajas");
const { avisarDeSalida, botones } = require("../conectar");
const { efimero } = require("../../discord/respuestas");
const { recortar } = require("../../panelSonidos/v2");
const { IDS } = require("./constantes");

const CAMPO_CANAL = "canal";
const CAMPO_DURACION = "duracion";
const NO_CONECTADO = "🔌 Ya no estoy en ningún canal.";
const AVISO_ENTRANDO = "🔌 Estoy entrando en un canal de voz. Espera un momento.";
const AVISO_CANAL = "❌ Elige un canal de voz del servidor.";
const AVISO_DURACION = "❌ Elige una duración válida.";
const entrando = new Set();

const sistemaDe = (deps) => deps.conectarVoz || conectarVoz;
const presenciaDe = (deps) => deps.presencia || presencia;

/** Lo que impide usar la acción (mantenimiento o ACL de voz), o null si se puede. */
function bloqueoDe(interaction, deps) {
    return sistemaDe(deps).bloqueo(interaction, deps);
}

/** Una entrada (canal y minutos) se hace tras validar, con respuesta privada; evita dos conexiones a la vez. */
async function unir(interaction, canal, minutos, deps) {
    const guildId = String(interaction.guildId);
    if (entrando.has(guildId)) return interaction.reply(efimero(AVISO_ENTRANDO));
    entrando.add(guildId);
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const r = await sistemaDe(deps).entrar(canal, {
            minutos,
            alAvisar: avisarDeSalida(interaction.channel),
            deps: deps.voz,
        });
        if (!r.ok) return interaction.editReply({ content: `❌ ${r.motivo}` });
        return interaction.editReply({
            content: `🔌 Conectado a **${r.canal}**. Me quedo hasta ${conectarVoz.hasta(r.expira)} (${conectarVoz.etiquetaDuracion(minutos)}): ya puedes usar /sonidos.`,
        });
    } finally {
        entrando.delete(guildId);
    }
}

/** 🔌 Entrar: al canal de quien pulsa, 30 minutos, de una pulsación. */
async function entrar(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const pres = presenciaDe(deps);
    const p = pres.actual(interaction.guildId);
    if (p?.guardia) return interaction.reply(efimero(pres.avisoGuardia(p)));
    const canal = interaction.member?.voice?.channel ?? null;
    if (!canal) return interaction.reply(efimero(conectarVoz.NO_CANAL_BOTON));
    if (p && String(p.canalId) === String(canal.id))
        return interaction.reply(efimero(`🔌 Ya estoy en **${p.canalNombre}** hasta ${conectarVoz.hasta(p.expira)}.`));
    const revisado = sistemaDe(deps).revisarEntrada(canal, {
        guildId: interaction.guildId,
        userId: interaction.user?.id,
        minutos: presencia.MINUTOS,
        presencia: pres,
    });
    if (!revisado.ok) return interaction.reply(efimero(revisado.aviso));
    return unir(interaction, canal, presencia.MINUTOS, deps);
}

const opcionDuracion = (m, maximo, nivel) => ({
    label: recortar(`${conectarVoz.etiquetaDuracion(m)}${m > maximo ? ` — 🔒 nivel ${nivel}` : ""}`, 100),
    value: String(m),
    default: m === presencia.MINUTOS,
});

/** Las duraciones de presencia.DURACIONES, marcando con su nivel las que dependen de la ventaja. */
function opcionesDuracion(guildId, userId, deps = {}) {
    const vent = deps.ventajas || ventajas;
    const maximo = vent.valor(guildId, userId, "conectar", conectarVoz.MAX_SIN_VENTAJA);
    const nivel = vent.nivelMinimo(guildId, "conectar");
    return presencia.DURACIONES.map((m) => opcionDuracion(m, maximo, nivel));
}

/** Formulario 📍 Elegir: canal de voz del servidor y duración (con la ventaja por nivel). */
function modalElegir(guildId, userId, deps = {}) {
    const canal = new ChannelSelectMenuBuilder()
        .setCustomId(CAMPO_CANAL)
        .setChannelTypes(ChannelType.GuildVoice)
        .setMinValues(1)
        .setMaxValues(1)
        .setRequired(true)
        .setPlaceholder("Elige un canal de voz");
    const duracion = new StringSelectMenuBuilder()
        .setCustomId(CAMPO_DURACION)
        .setRequired(true)
        .addOptions(opcionesDuracion(guildId, userId, deps));
    return new ModalBuilder()
        .setCustomId(IDS.modalElegir)
        .setTitle("📍 Elegir canal y duración")
        .addLabelComponents(
            new LabelBuilder().setLabel("Canal de voz").setChannelSelectMenuComponent(canal),
            new LabelBuilder().setLabel("Cuánto tiempo me quedo").setStringSelectMenuComponent(duracion),
        );
}

function minutosElegidos(interaction) {
    const campos = interaction.fields;
    const valores = typeof campos?.getStringSelectValues === "function" ? campos.getStringSelectValues(CAMPO_DURACION) : [];
    const valor = Array.isArray(valores) ? Number(valores[0]) : Number(valores);
    return presencia.DURACIONES.includes(valor) ? valor : null;
}

async function canalElegido(interaction) {
    const campos = interaction.fields;
    const seleccionados = typeof campos?.getSelectedChannels === "function" ? campos.getSelectedChannels(CAMPO_CANAL) : null;
    const id = seleccionados ? [...seleccionados.keys()][0] : null;
    if (!id) return null;
    try {
        return await interaction.guild?.channels?.fetch?.(id);
    } catch {
        return null;
    }
}

/** Envío de 📍 Elegir: valida canal, duración y reglas, y entra con la respuesta en privado. */
async function enviarElegir(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const pres = presenciaDe(deps);
    const p = pres.actual(interaction.guildId);
    if (p?.guardia) return interaction.reply(efimero(pres.avisoGuardia(p)));
    const minutos = minutosElegidos(interaction);
    if (!minutos) return interaction.reply(efimero(AVISO_DURACION));
    const canal = await canalElegido(interaction);
    if (!canal || canal.isVoiceBased?.() === false) return interaction.reply(efimero(AVISO_CANAL));
    const revisado = sistemaDe(deps).revisarEntrada(canal, {
        guildId: interaction.guildId,
        userId: interaction.user?.id,
        minutos,
        presencia: pres,
    });
    if (!revisado.ok) return interaction.reply(efimero(revisado.aviso));
    return unir(interaction, canal, minutos, deps);
}

/** +30 min o +2 h: se suman a lo que quede; una guardia no se toca y sin estancia avisa en privado. */
function alargar(interaction, mas, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const pres = presenciaDe(deps);
    const p = pres.actual(interaction.guildId);
    if (p?.guardia) return interaction.reply(efimero(pres.avisoGuardia(p)));
    if (!p) return interaction.reply(efimero(NO_CONECTADO));
    const quedan = Math.max(0, Math.ceil((p.expira - Date.now()) / 60000));
    const r = pres.renovar(interaction.guildId, quedan + mas);
    if (!r.ok) return interaction.reply(efimero(r.motivo || NO_CONECTADO));
    return interaction.reply(efimero(`🔌 Me quedo hasta ${conectarVoz.hasta(r.expira)}.`));
}

/** Salir: deja la estancia sin tocar una guardia ni cortar una lectura, un sonido o una conversación. */
function salir(interaction, deps = {}) {
    const bloqueo = bloqueoDe(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    const pres = presenciaDe(deps);
    const p = pres.actual(interaction.guildId);
    if (p?.guardia) return interaction.reply(efimero(pres.avisoGuardia(p)));
    if (!p) return interaction.reply(efimero(NO_CONECTADO));
    const r = sistemaDe(deps).salir(interaction.guildId, {
        presencia: pres,
        ocupacion: deps.ocupacion,
        getConnection: deps.getConnection,
    });
    if (!r.ok) return interaction.reply(efimero(r.aviso || "🔌 Ahora mismo no puedo salir del canal."));
    return interaction.reply(efimero("🔌 Me he salido del canal."));
}

/** Botones conectar_* de mensajes antiguos y del aviso de salida: siguen respondiendo como antes. */
function cambiarAntiguo(interaction, deps = {}) {
    const pres = presenciaDe(deps);
    const presente = pres.actual(interaction.guildId);
    if (presente?.guardia) return interaction.reply(efimero(pres.avisoGuardia(presente)));
    if (!presente) return interaction.update({ content: "🔌 Ya no estoy en ningún canal.", components: botones({ conectado: false }) });
    if (interaction.customId === "conectar_salir") {
        const r = sistemaDe(deps).salir(interaction.guildId, {
            presencia: pres,
            ocupacion: deps.ocupacion,
            getConnection: deps.getConnection,
        });
        if (!r.ok) return interaction.reply(efimero(r.aviso || "🔌 Ahora mismo no puedo salir del canal."));
        return interaction.update({ content: "🔌 Me he salido del canal.", components: botones({ conectado: false }) });
    }
    const mas = Number(String(interaction.customId).split("_").at(-1));
    const quedan = Math.max(0, Math.ceil((presente.expira - Date.now()) / 60000));
    const r = pres.renovar(interaction.guildId, quedan + mas);
    if (!r.ok) return interaction.reply(efimero(r.motivo || NO_CONECTADO));
    return interaction.update({ content: `🔌 Me quedo hasta ${conectarVoz.hasta(r.expira)}.`, components: botones() });
}

module.exports = {
    CAMPO_CANAL,
    CAMPO_DURACION,
    AVISO_ENTRANDO,
    AVISO_CANAL,
    AVISO_DURACION,
    opcionesDuracion,
    modalElegir,
    entrar,
    enviarElegir,
    alargar,
    salir,
    cambiarAntiguo,
};
