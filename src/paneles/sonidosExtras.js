// 🔊 Lo de cada persona en /sonidos: la elección del sonido de entrada (#636), escuchar en privado (#757) y los formularios
// de proponer (#637) y decir (#753).
const fs = require("fs");
const path = require("path");
const {
    ActionRowBuilder,
    AttachmentBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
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

const filaVolver = () =>
    new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("sonido_menu_volver").setLabel("↩️ Volver").setStyle(ButtonStyle.Primary),
    );

/** El menú para elegir el sonido de entrada, solo con los que esa persona puede usar. */
function pantallaEntrada(guildId, miembro, pagina = 0, { prefijo = "sonido_entrada", volver = false } = {}) {
    const elegido = entrada.actual(guildId, miembro.id);
    const usables = sonidos.listar(guildId).filter((s) => ajustes.puedeUsar(s.id, miembro).ok);
    const content =
        `🚪 **Tu sonido de entrada**: ${elegido ? `**${elegido.nombre}**` : "ninguno"}.\n` +
        "Suena cuando entras al canal de voz en el que ya está el bot (con /conectar o de guardia).";
    if (!usables.length) return { content: `${content}\n\nTodavía no hay sonidos para elegir.`, components: volver ? [filaVolver()] : [] };

    const pag = paginaDeLista(usables, pagina);
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`${prefijo}_select`)
        .setPlaceholder("Elige tu sonido")
        .addOptions(pag.items.map((s) => ({ label: s.nombre.slice(0, 100), value: String(s.id), default: s.id === elegido?.id })));
    const components = [new ActionRowBuilder().addComponents(menu)];
    const paginas = filaPaginas(`${prefijo}_p_`, pag);
    if (paginas) components.push(paginas);
    if (elegido) {
        components.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`${prefijo}_quitar`).setLabel("Quitar").setStyle(ButtonStyle.Danger),
            ),
        );
    }
    if (volver) components.push(filaVolver());
    return { content, components };
}

/** El menú para escuchar un sonido en privado (#757), solo con los que esa persona puede usar. */
function pantallaEscuchar(guildId, miembro, pagina = 0, { prefijo = "sonido_oir", volver = false } = {}) {
    const usables = sonidos.listar(guildId).filter((s) => ajustes.puedeUsar(s.id, miembro).ok);
    const content = "👂 **Escuchar en privado**: elige un sonido y te llega aquí mismo; no suena en ningún canal ni cuenta como uso.";
    if (!usables.length)
        return { content: `${content}\n\nTodavía no hay sonidos para escuchar.`, components: volver ? [filaVolver()] : [] };
    const pag = paginaDeLista(usables, pagina);
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`${prefijo}_select`)
        .setPlaceholder("Elige un sonido")
        .addOptions(pag.items.map((s) => ({ label: s.nombre.slice(0, 100), value: String(s.id) })));
    const components = [new ActionRowBuilder().addComponents(menu)];
    const paginas = filaPaginas(`${prefijo}_p_`, pag);
    if (paginas) components.push(paginas);
    if (volver) components.push(filaVolver());
    return { content, components };
}

/** El audio adjunto de un sonido para el mensaje privado (#757), o null si no se puede leer el archivo. */
function vistaEscuchar(sonido, { volver = false } = {}) {
    try {
        const datos = fs.readFileSync(sonidos.rutaDe(sonido));
        const ext = path.extname(sonido.archivo) || ".mp3";
        const nombre = `${sonido.nombre.replace(/[^\p{L}\p{N}]+/gu, "-") || "sonido"}${ext}`;
        return {
            content: `👂 **${sonido.nombre}**`,
            files: [new AttachmentBuilder(datos, { name: nombre })],
            components: volver ? [filaVolver()] : [],
        };
    } catch {
        return null;
    }
}

/** El formulario de «Decir» (#753): la frase y la voz, con la del servidor marcada. `estado` es la vista del panel. */
function modalDecir(vozActual, estado = "", maximo = MAX_FRASE) {
    const actual = vozEdge(vozActual);
    const voces = new StringSelectMenuBuilder()
        .setCustomId("voz")
        .addOptions(VOCES_EDGE.map((v) => ({ label: `${v.nombre} — ${v.detalle}`, value: v.id, default: v.id === actual })));
    return new ModalBuilder()
        .setCustomId(`sonido_modal_decir${estado}`)
        .setTitle("🗣️ Decir algo")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Qué digo")
                .setTextInputComponent(
                    new TextInputBuilder().setCustomId("frase").setStyle(TextInputStyle.Short).setMaxLength(maximo).setRequired(true),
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

module.exports = { pantallaEntrada, pantallaEscuchar, vistaEscuchar, modalProponer, modalDecir };
