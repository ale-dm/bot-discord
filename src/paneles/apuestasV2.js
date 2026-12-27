// Piezas comunes de las pantallas de ⚽ Apuestas y 🧾 Quiniela en Components V2 (#1011): el contenedor con color,
// los textos, los separadores, las secciones con su botón al lado y las filas de botones.
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    MessageFlags,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
} = require("discord.js");
const { aV2 } = require("./v2");

const COLOR_APUESTAS = 0x2ecc71;
const COLOR_QUINIELA = 0xd9a62e;
const COLOR_COMBINADA = 0x9b59b6;
const COLOR_EXCHANGE = 0x16a085;
const COLOR_ERROR = 0xe74c3c;

const texto = (contenido) => new TextDisplayBuilder().setContent(contenido);
const separador = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
const contenedor = (color) => new ContainerBuilder().setAccentColor(color);

function boton(customId, label, style = ButtonStyle.Secondary, disabled = false) {
    return new ButtonBuilder().setCustomId(customId).setLabel(String(label).slice(0, 80)).setStyle(style).setDisabled(disabled);
}

const fila = (...botones) => new ActionRowBuilder().addComponents(...botones);

function filasBotones(botones, porFila = 5) {
    const filas = [];
    for (let i = 0; i < botones.length; i += porFila) filas.push(fila(...botones.slice(i, i + porFila)));
    return filas;
}

/** El payload V2 de un contenedor; con `efimero`, solo lo ve quien pulsó. */
function v2(contenedorFinal, efimero = false) {
    const payload = { components: [contenedorFinal], allowedMentions: { parse: [] } };
    if (efimero) payload.flags = MessageFlags.Ephemeral;
    return aV2(payload);
}

/** El aviso de error de una apuesta en V2, con el mismo texto de título y descripción que antes. */
function pantallaError(titulo, descripcion) {
    const c = contenedor(COLOR_ERROR);
    c.addTextDisplayComponents(texto(`## ${titulo}\n\n${descripcion}`));
    return v2(c, true);
}

function recortar(valor, max = 100) {
    const s = String(valor ?? "");
    return s.length > max ? `${s.slice(0, max - 1)}…` : s;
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
    COLOR_APUESTAS,
    COLOR_QUINIELA,
    COLOR_COMBINADA,
    COLOR_EXCHANGE,
    COLOR_ERROR,
    texto,
    separador,
    contenedor,
    boton,
    fila,
    filasBotones,
    v2,
    pantallaError,
    recortar,
    fechaCorta,
    fechaLarga,
};
