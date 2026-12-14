// 🔊 Lo personal de /sonidos (solo lo ve quien pulsa): el ranking con sus botones y la elección del sonido de entrada (#636).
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
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const entrada = require("../systems/sonidos/entrada");
const { paginaDeLista, filaPaginas } = require("./menuPaginado");

/** El mensaje privado de «🏆 Más usados»: el ranking y lo que cada uno puede configurar. */
function menuMas(guildId) {
    const fila = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("sonido_azar").setLabel("🎲 Aleatorio").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("sonido_entrada").setLabel("🚪 Mi entrada").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("sonido_proponer").setLabel("➕ Proponer un sonido").setStyle(ButtonStyle.Secondary),
    );
    return {
        content: `🏆 **Los sonidos más usados**\n${ajustes.textoRanking(guildId)}`,
        components: [fila],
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

module.exports = { menuMas, pantallaEntrada, modalProponer };
