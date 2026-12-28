// Respuestas de los botones y menús de /perfil en Components V2: la navegación edita el mismo mensaje (también los
// mensajes antiguos en embed) y solo un botón de otro panel V2 (la portada del casino) abre el perfil en uno nuevo
// privado. Todas las ediciones pasan por `edicionV2` (adjuntos del payload o vacío) y difieren antes del trabajo lento.
const { MessageFlags } = require("discord.js");
const perfilPrivado = require("../systems/perfilPrivado");
const { FLAG_V2 } = require("../paneles/v2");
const { edicionV2 } = require("../paneles/v2Comun");
const { enviarConImagen } = require("../paneles/perfil/imagen");

const V2 = MessageFlags.IsComponentsV2;
const numeroFlags = (flags) => {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    return Number(flags?.bitfield) || 0;
};

/** Si el mensaje de la interacción es Components V2 (flags como número, bigint, BitField o `has`). */
function esMensajeV2(interaction) {
    const flags = interaction?.message?.flags;
    if (flags === undefined || flags === null) return false;
    if (typeof flags.has === "function") return Boolean(flags.has(V2));
    return (numeroFlags(flags) & V2) === V2;
}

const datoDe = (componente) => (componente && typeof componente.toJSON === "function" ? componente.toJSON() : componente);

/** Todos los customId de un mensaje (recorriendo filas, contenedores y accesorios). */
function idsDelMensaje(message) {
    const ids = [];
    const visitar = (componente) => {
        const dato = datoDe(componente);
        if (!dato || typeof dato !== "object") return;
        if (typeof dato.custom_id === "string") ids.push(dato.custom_id);
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
        if (dato.accessory) visitar(dato.accessory);
    };
    for (const componente of Array.isArray(message?.components) ? message.components : []) visitar(componente);
    return ids;
}

// Paneles V2 ajenos a /perfil: si traen un botón hacia el perfil, no se editan con una pantalla suya.
const PANELES_AJENOS = ["casino_", "plex_"];

/** Un mensaje V2 de otro panel (la portada del casino, Plex...): no se edita con una pantalla de perfil. */
function esDeOtroPanelV2(interaction) {
    if (!esMensajeV2(interaction)) return false;
    return idsDelMensaje(interaction.message).some((id) => PANELES_AJENOS.some((prefijo) => id.startsWith(prefijo)));
}

/** Si la interacción se está atendiendo sobre un mensaje (botón, menú o modal abierto desde él). */
function esDeMensaje(interaction) {
    if (typeof interaction?.isFromMessage === "function") {
        try {
            return interaction.isFromMessage();
        } catch {
            // Sigue con la otra pista.
        }
    }
    return Boolean(interaction?.message) || typeof interaction?.reply !== "function";
}

async function idDeRespuesta(resultado, interaction) {
    const directo = resultado?.resource?.message?.id || resultado?.interaction?.responseMessageId || resultado?.id;
    if (directo) return directo;
    if (typeof interaction.fetchReply === "function") {
        try {
            return (await interaction.fetchReply())?.id || null;
        } catch {
            return null;
        }
    }
    return null;
}

async function resolver(payloadOThunk) {
    return typeof payloadOThunk === "function" ? await payloadOThunk() : await payloadOThunk;
}

function payloadV2(payload) {
    return { ...payload, flags: numeroFlags(payload?.flags) | FLAG_V2 };
}

/** Cuerpo de una edición V2: conserva la lista `attachments` del payload (vacía o con el adjunto reutilizado). */
function cuerpoEdicion(payload) {
    return edicionV2(payloadV2(payload), { conservarAdjuntos: true });
}

/** Responde en un mensaje nuevo privado V2 (difiere antes de construir) y marca su id en el árbol privado. */
async function responderPrivado(interaction, payloadOThunk, { marcar = true } = {}) {
    if (typeof interaction.deferReply === "function" && typeof interaction.editReply === "function") {
        const diferido = await interaction.deferReply({ flags: MessageFlags.Ephemeral, withResponse: true });
        const payload = payloadV2(await resolver(payloadOThunk));
        const editado = await enviarConImagen(interaction, "editReply", payload, {
            animada: true,
            cuerpo: (p) => payloadV2(p),
        });
        const id = await idDeRespuesta(editado ?? diferido, interaction);
        if (marcar && id) perfilPrivado.marcar(id);
        return editado ?? diferido;
    }
    const payload = payloadV2(await resolver(payloadOThunk));
    const cuerpo = (p) => ({
        ...payloadV2(p),
        flags: numeroFlags(p?.flags) | FLAG_V2 | MessageFlags.Ephemeral,
        withResponse: true,
    });
    const respuesta = await enviarConImagen(interaction, "reply", payload, { animada: true, cuerpo });
    const id = await idDeRespuesta(respuesta, interaction);
    if (marcar && id) perfilPrivado.marcar(id);
    return respuesta;
}

/** Edita el mensaje pulsado en Components V2 (difiriendo antes de construir la pantalla). */
async function editarMismo(interaction, payloadOThunk, { animada = false } = {}) {
    if (typeof interaction.deferUpdate === "function" && typeof interaction.editReply === "function") {
        await interaction.deferUpdate();
        const payload = payloadV2(await resolver(payloadOThunk));
        return enviarConImagen(interaction, "editReply", payload, { animada, cuerpo: cuerpoEdicion });
    }
    const payload = payloadV2(await resolver(payloadOThunk));
    return enviarConImagen(interaction, "update", payload, { animada, cuerpo: cuerpoEdicion });
}

/** Edita el mensaje actual; si es un V2 de otro panel (casino), abre el perfil en un mensaje nuevo privado. */
async function actualizar(interaction, payloadOThunk, opciones = {}) {
    if (esDeOtroPanelV2(interaction)) return responderPrivado(interaction, payloadOThunk);
    return editarMismo(interaction, payloadOThunk, opciones);
}

/** Respuesta inicial (comando o menú contextual): difiere antes de construir y respeta el privado si toca. */
async function responderInicial(interaction, payloadOThunk, { privado = false, marcar = privado } = {}) {
    if (typeof interaction.deferReply === "function" && typeof interaction.editReply === "function") {
        const opciones = privado ? { flags: MessageFlags.Ephemeral, withResponse: true } : undefined;
        const diferido = await (opciones ? interaction.deferReply(opciones) : interaction.deferReply());
        const payload = payloadV2(await resolver(payloadOThunk));
        const editado = await enviarConImagen(interaction, "editReply", payload, {
            animada: true,
            cuerpo: (p) => payloadV2(p),
        });
        const id = await idDeRespuesta(editado ?? diferido, interaction);
        if (marcar && id) perfilPrivado.marcar(id);
        return editado ?? diferido;
    }
    const payload = payloadV2(await resolver(payloadOThunk));
    const cuerpo = (p) => ({
        ...payloadV2(p),
        flags: numeroFlags(p?.flags) | FLAG_V2 | (privado ? MessageFlags.Ephemeral : 0),
        ...(privado ? { withResponse: true } : {}),
    });
    const respuesta = await enviarConImagen(interaction, "reply", payload, { animada: true, cuerpo });
    const id = await idDeRespuesta(respuesta, interaction);
    if (marcar && id) perfilPrivado.marcar(id);
    return respuesta;
}

/** Marca un payload V2 como efímero para responderlo directamente en un mensaje nuevo. */
function conEfimeroV2(payload) {
    return { ...payloadV2(payload), flags: numeroFlags(payload?.flags) | FLAG_V2 | MessageFlags.Ephemeral };
}

module.exports = {
    esMensajeV2,
    esDeMensaje,
    esDeOtroPanelV2,
    responderPrivado,
    responderInicial,
    editarMismo,
    actualizar,
    conEfimeroV2,
};
