// 🔊 Lo personal de /sonidos (solo lo ve quien pulsa): las opciones, la elección del sonido de entrada (#636) y proponer (#637).
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    MessageFlags,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
    FileUploadBuilder,
} = require("discord.js");
const { VOCES_EDGE, vozEdge } = require("../services/edgeTts");
const { MAX_FRASE } = require("../systems/sonidos/decir");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const entrada = require("../systems/sonidos/entrada");
const { paginaDeLista, filaPaginas } = require("./menuPaginado");

/**
 * El mensaje privado de «⚙️ Opciones»: lo que es de cada persona. Sin sonidos en el servidor solo se puede proponer.
 * `conRanking` enseña además los más usados (#297).
 */
function menuOpciones(guildId, { conRanking = false } = {}) {
    const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
    const proponer = boton("sonido_proponer", "➕ Proponer un sonido");
    const decir = boton("sonido_decir", "🗣️ Decir algo");
    const botones = sonidos.listar(guildId).length
        ? [
              boton("sonido_azar", "🎲 Aleatorio", ButtonStyle.Success),
              boton("sonido_entrada", "🚪 Mi entrada", ButtonStyle.Primary),
              boton("sonido_ranking", "🏆 Más usados"),
              proponer,
              decir,
          ]
        : [proponer, decir];
    return {
        content: conRanking ? `🏆 **Los sonidos más usados**\n${ajustes.textoRanking(guildId)}` : "⚙️ **Opciones de sonidos**",
        components: [new ActionRowBuilder().addComponents(...botones)],
        flags: MessageFlags.Ephemeral,
    };
}

/** El menú para elegir el sonido de entrada, solo con los que esa persona puede usar. */
function pantallaEntrada(guildId, miembro, pagina = 0) {
    const elegido = entrada.actual(guildId, miembro.id);
    const usables = sonidos.listar(guildId).filter((s) => ajustes.puedeUsar(s.id, miembro).ok);
    const content =
        `🚪 **Tu sonido de entrada**: ${elegido ? `**${elegido.nombre}**` : "ninguno"}.\n` +
        "Suena cuando entras al canal de voz en el que ya está el bot (con /conectar o de guardia).";
    if (!usables.length) return { content: `${content}\n\nTodavía no hay sonidos para elegir.`, components: [] };

    const pag = paginaDeLista(usables, pagina);
    const menu = new StringSelectMenuBuilder()
        .setCustomId("sonido_entrada_select")
        .setPlaceholder("Elige tu sonido")
        .addOptions(pag.items.map((s) => ({ label: s.nombre.slice(0, 100), value: String(s.id), default: s.id === elegido?.id })));
    const components = [new ActionRowBuilder().addComponents(menu)];
    const paginas = filaPaginas("sonido_entrada_p_", pag);
    if (paginas) components.push(paginas);
    if (elegido) {
        components.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("sonido_entrada_quitar").setLabel("Quitar").setStyle(ButtonStyle.Danger),
            ),
        );
    }
    return { content, components };
}

/** El formulario de «Decir algo» (#753): la frase y la voz, con la del servidor marcada. */
function modalDecir(vozActual) {
    const actual = vozEdge(vozActual);
    const voces = new StringSelectMenuBuilder()
        .setCustomId("voz")
        .addOptions(VOCES_EDGE.map((v) => ({ label: `${v.nombre} — ${v.detalle}`, value: v.id, default: v.id === actual })));
    return new ModalBuilder()
        .setCustomId("sonido_modal_decir")
        .setTitle("🗣️ Decir algo")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Qué digo")
                .setTextInputComponent(
                    new TextInputBuilder().setCustomId("frase").setStyle(TextInputStyle.Short).setMaxLength(MAX_FRASE).setRequired(true),
                ),
            new LabelBuilder().setLabel("Voz").setStringSelectMenuComponent(voces),
        );
}

/** El formulario para proponer un sonido (#637): nombre y archivo. */
function modalProponer() {
    return new ModalBuilder()
        .setCustomId("sonido_modal_proponer")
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

module.exports = { menuOpciones, pantallaEntrada, modalProponer, modalDecir };
