// Piezas comunes de las pantallas en Components V2 del casino y sus pestañas: el contenedor con color, los textos,
// los separadores, las secciones con su botón al lado y las filas de botones.
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType,
    ContainerBuilder,
    MessageFlags,
    SectionBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
} = require("discord.js");

const { recortar } = require("../core/formato");

const FLAG_V2 = MessageFlags.IsComponentsV2;

const COLOR_APUESTAS = 0x2ecc71;
const COLOR_QUINIELA = 0xd9a62e;
const COLOR_COMBINADA = 0x9b59b6;
const COLOR_EXCHANGE = 0x16a085;
const COLOR_ERROR = 0xe74c3c;

const texto = (contenido) => new TextDisplayBuilder().setContent(contenido);
const separador = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
const contenedor = (color) => new ContainerBuilder().setAccentColor(color);

/** El valor numérico de `flags` (número, bigint o BitField con `bitfield`). */
function numeroFlags(flags) {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    return Number(flags?.bitfield) || 0;
}

/** Si `flags` (número, bigint o BitField, también si solo tiene `has`) incluye `flag`. */
function tieneFlag(flags, flag) {
    if (flags === undefined || flags === null) return false;
    if (typeof flags?.has === "function") return Boolean(flags.has(flag));
    return (numeroFlags(flags) & flag) === flag;
}

/** El JSON de un componente (o el componente si ya es un objeto plano). */
function datoDe(componente) {
    return componente && typeof componente.toJSON === "function" ? componente.toJSON() : componente;
}

/** Cuenta las etiquetas de botones y opciones (cuentan para el límite de caracteres de V2). */
function contarEtiquetas(componentes) {
    let total = 0;
    const visitar = (dato) => {
        if (!dato || typeof dato !== "object") return;
        if (dato.type === ComponentType.Button) total += String(dato.label ?? "").length;
        for (const opcion of Array.isArray(dato.options) ? dato.options : []) total += String(opcion?.label ?? "").length;
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
        if (dato.accessory) visitar(dato.accessory);
    };
    for (const componente of Array.isArray(componentes) ? componentes : [componentes]) visitar(datoDe(componente));
    return total;
}

/** Cuenta todos los componentes V2 de `componentes` (anidados y accesorios incluidos). */
function contarNodos(componentes) {
    let total = 0;
    const visitar = (dato) => {
        if (!dato || typeof dato !== "object") return;
        if (typeof dato.type === "number") total++;
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
        if (dato.accessory) visitar(dato.accessory);
    };
    for (const componente of Array.isArray(componentes) ? componentes : [componentes]) visitar(datoDe(componente));
    return total;
}

function boton(customId, label, style = ButtonStyle.Secondary, disabled = false) {
    return new ButtonBuilder().setCustomId(customId).setLabel(String(label).slice(0, 80)).setStyle(style).setDisabled(disabled);
}

const fila = (...botones) => new ActionRowBuilder().addComponents(...botones);

function filasBotones(botones, porFila = 5) {
    const filas = [];
    for (let i = 0; i < botones.length; i += porFila) filas.push(fila(...botones.slice(i, i + porFila)));
    return filas;
}

/** Una sección de texto con un botón a su derecha (o sin botón, si no hay). */
function seccion(contenido, accessory = null) {
    const s = new SectionBuilder().addTextDisplayComponents(texto(contenido));
    if (accessory) s.setButtonAccessory(accessory);
    return s;
}

/** Un botón de enlace (ábre una URL, no manda customId). */
const botonEnlace = (label, url) => new ButtonBuilder().setLabel(String(label).slice(0, 80)).setStyle(ButtonStyle.Link).setURL(url);

/** El payload V2 de un contenedor; con `efimero`, solo lo ve quien pulsó. */
function v2(contenedorFinal, efimero = false) {
    return {
        components: [contenedorFinal],
        flags: FLAG_V2 | (efimero ? MessageFlags.Ephemeral : 0),
        allowedMentions: { parse: [] },
    };
}

/**
 * Copia un payload V2 listo para editar un mensaje: vacía el contenido y los embeds que pudiera tener el mensaje viejo.
 * Por defecto también los adjuntos; con `conservarAdjuntos`, respeta la lista `{ id, filename }` que pida quien llama.
 */
function edicionV2(payload, { conservarAdjuntos = false } = {}) {
    const attachments =
        conservarAdjuntos && Array.isArray(payload.attachments)
            ? payload.attachments.map((a) => (a && typeof a === "object" ? { ...a } : a))
            : [];
    return { ...payload, content: null, embeds: [], attachments };
}

/** El aviso de error en V2, con el mismo texto de título y descripción que antes. */
function pantallaError(titulo, descripcion) {
    const c = contenedor(COLOR_ERROR);
    c.addTextDisplayComponents(texto(`## ${titulo}\n\n${descripcion}`));
    return v2(c, true);
}

/** Recorta un texto ya con markdown por líneas completas hasta `max` caracteres, sin partir negritas ni menciones. */
function recortarLineas(valor, max) {
    const s = String(valor ?? "");
    if (s.length <= max) return s;
    const lineas = s.split("\n");
    const salida = [];
    let largo = 0;
    for (const linea of lineas) {
        const suma = largo + (salida.length ? 1 : 0) + linea.length;
        if (suma > max - 2) break;
        salida.push(linea);
        largo = suma;
    }
    if (!salida.length) return "…";
    return `${salida.join("\n")}\n…`;
}

const sinComa = (s) => s.replace(/,\s/g, " ");

/** La hora de un partido como en la muestra: «sáb 21:00». */
function fechaCorta(iso) {
    return sinComa(new Date(iso).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" }));
}

/** La hora de un partido con el día entero: «Sábado 21:00». */
function fechaLarga(iso) {
    const s = sinComa(new Date(iso).toLocaleString("es-ES", { weekday: "long", hour: "2-digit", minute: "2-digit" }));
    return s.charAt(0).toUpperCase() + s.slice(1);
}

module.exports = {
    FLAG_V2,
    COLOR_APUESTAS,
    COLOR_QUINIELA,
    COLOR_COMBINADA,
    COLOR_EXCHANGE,
    COLOR_ERROR,
    texto,
    separador,
    contenedor,
    numeroFlags,
    tieneFlag,
    datoDe,
    contarEtiquetas,
    contarNodos,
    boton,
    botonEnlace,
    seccion,
    fila,
    filasBotones,
    v2,
    edicionV2,
    pantallaError,
    recortar,
    recortarLineas,
    fechaCorta,
    fechaLarga,
};
