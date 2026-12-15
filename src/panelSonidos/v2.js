// 🧩 Ayudantes puros de Components V2 para el panel nuevo de sonidos (#857).
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType,
    ContainerBuilder,
    MessageFlags,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    escapeMarkdown: escaparMarkdownDiscord,
} = require("discord.js");

const FLAG_V2 = MessageFlags.IsComponentsV2;
const SIN_MENCIONES = { parse: [] };

/** Recorta un texto a `max` caracteres, con «…» cuando no cabe. */
function recortar(texto, max = 80) {
    const t = String(texto ?? "");
    if (max <= 0) return "";
    if (t.length <= max) return t;
    if (max === 1) return "…";
    return `${t.slice(0, max - 1)}…`;
}

/** Escapa el markdown de un texto que enseña el panel. */
function escapeMarkdown(texto) {
    return escaparMarkdownDiscord(String(texto ?? ""));
}

/** Quita del texto las menciones de usuario, rol, canal, `@everyone` y `@here`. */
function quitarMenciones(texto) {
    return String(texto ?? "")
        .replace(/<@!?\d+>|<@&\d+>|<#\d+>/g, "")
        .replace(/(^|[^\w])@(everyone|here)\b/gi, "$1");
}

/** Un contenedor V2 con color de acento y sus hijos (texto, separador, fila, sección o fichero). */
function contenedor(color, ...hijos) {
    const c = new ContainerBuilder().setAccentColor(color);
    for (const hijo of hijos) {
        const tipo = (hijo?.toJSON?.() ?? hijo)?.type;
        if (tipo === ComponentType.TextDisplay) c.addTextDisplayComponents(hijo);
        else if (tipo === ComponentType.Separator) c.addSeparatorComponents(hijo);
        else if (tipo === ComponentType.ActionRow) c.addActionRowComponents(hijo);
        else if (tipo === ComponentType.Section) c.addSectionComponents(hijo);
        else if (tipo === ComponentType.File) c.addFileComponents(hijo);
        else throw new TypeError(`Tipo de componente no admitido en el contenedor: ${tipo}`);
    }
    return c;
}

/** Mensaje privado en V2: conserva componentes, ficheros y allowedMentions y añade los flags. */
function privadoV2(payload = {}) {
    return { ...payload, flags: FLAG_V2 | MessageFlags.Ephemeral };
}

const texto = (md) => new TextDisplayBuilder().setContent(String(md ?? ""));
const separador = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
const fila = (...componentes) => new ActionRowBuilder().addComponents(...componentes);

const boton = (id, etiqueta, estilo = ButtonStyle.Secondary) =>
    new ButtonBuilder().setCustomId(String(id)).setLabel(recortar(etiqueta, 80)).setStyle(estilo);

module.exports = {
    FLAG_V2,
    SIN_MENCIONES,
    recortar,
    escapeMarkdown,
    quitarMenciones,
    contenedor,
    privadoV2,
    texto,
    separador,
    fila,
    boton,
};
