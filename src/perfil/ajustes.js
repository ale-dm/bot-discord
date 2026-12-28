// ⚙️ Botones, desplegable y enlaces de ⚙️ Mis ajustes (#998), dentro de /perfil. Solo se ve y se cambia lo propio;
// si se pulsa desde un mensaje público, la pantalla se abre en un mensaje nuevo privado. Los avisos conservan su
// clave ACL `avisos` (como las salas de /casino) y el enlace a la privacidad de las reseñas de Plex solo abre la
// pantalla que ya existe. Las piezas de pantalla están en src/paneles/perfil/ajustes.js.
const { MessageFlags } = require("discord.js");
const avisoDomingo = require("../systems/clasificacion/avisoDomingo");
const privacidad = require("../systems/privacidadEconomia");
const plexTrofeos = require("../systems/plexTrofeos");
const xp = require("../systems/xpSystem");
const guildSettings = require("../systems/guildSettings");
const perfilPrivado = require("../systems/perfilPrivado");
const { buildAjustes } = require("../paneles/perfil/ajustes");
const { buildAvisos } = require("../paneles/avisos");
const { pantallaResenas } = require("../paneles/plexResenas");
const { efimero } = require("../discord/respuestas");
const { actualizar, responderPrivado } = require("./respuestaV2");

const ETIQUETA_AVISOS = "El panel de avisos";
const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

const esPropia = (interaction, ownerId, targetId) => ownerId === interaction.user.id && targetId === interaction.user.id;

function numeroFlags(flags) {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    if (typeof flags?.has === "function") return flags.has(MessageFlags.Ephemeral) ? MessageFlags.Ephemeral : 0;
    return Number(flags?.bitfield) || 0;
}

/** Si el mensaje desde el que se pulsa ya es privado (efímero o abierto desde un perfil privado). */
function esMensajePrivado(interaction) {
    const flags = interaction.message?.flags;
    if (flags !== undefined && flags !== null && (numeroFlags(flags) & MessageFlags.Ephemeral) === MessageFlags.Ephemeral) return true;
    return perfilPrivado.esDePerfilPrivado(interaction.message?.id);
}

/** Edita el mensaje si ya es privado; si no (un botón de un mensaje público), abre uno nuevo en privado. */
function enPrivado(interaction, payloadThunk) {
    if (esMensajePrivado(interaction)) return actualizar(interaction, payloadThunk);
    return responderPrivado(interaction, payloadThunk);
}

function idsDeBoton(id) {
    const parts = id.split("_");
    if (id.startsWith("perfil_ajustes_avisos_")) return { accion: "avisos", ownerId: parts[3], targetId: parts[4] };
    if (id.startsWith("perfil_ajustes_resenas_")) return { accion: "resenas", ownerId: parts[3], targetId: parts[4] };
    return { accion: "ajustes", ownerId: parts[2], targetId: parts[3] };
}

/** Alterna un ajuste de los cuatro del desplegable y devuelve el aviso que se enseña. */
function alternarAjuste(guildId, userId, valor) {
    if (valor === "domingo") {
        const activo = avisoDomingo.activo(guildId, userId);
        avisoDomingo.fijar(guildId, userId, !activo);
        return activo ? "🔕 Aviso del domingo desactivado." : "🔔 Aviso del domingo activado.";
    }
    if (valor === "niveles") {
        const sinAnuncios = xp.anunciosOff(guildId, userId);
        xp.setAnunciosOff(guildId, userId, !sinAnuncios);
        return sinAnuncios ? "📢 Vuelvo a anunciar tus subidas de nivel." : "🔕 Ya no anuncio tus subidas de nivel.";
    }
    if (valor === "economia") {
        const oculta = privacidad.oculta(userId);
        privacidad.fijar(userId, !oculta);
        return oculta
            ? "👁️ Tu economía vuelve a verse en tu perfil y en Economía."
            : "🙈 Tu economía queda oculta en tu perfil y en Economía.";
    }
    if (valor === "plex") {
        const oculto = plexTrofeos.oculto(guildId, userId);
        plexTrofeos.setOculto(guildId, userId, !oculto);
        return oculto
            ? "🍿 Tus logros de Plex vuelven a anunciarse y a verse en tu perfil."
            : "🙈 Tus logros de Plex ya no se anuncian ni los ven los demás en tu perfil.";
    }
    return null;
}

async function abrirAvisos(interaction, userId) {
    const acl = guildSettings.isCommandAllowed(interaction, "avisos", ETIQUETA_AVISOS);
    if (!acl.ok) return interaction.reply(avisoRapido(acl.message || "⛔ Acción no permitida aquí."));
    return enPrivado(interaction, () => buildAvisos(userId));
}

async function abrirResenas(interaction, userId) {
    const acl = guildSettings.isCommandAllowed(interaction, "plex");
    if (!acl.ok) return interaction.reply(avisoRapido(acl.message || "⛔ Acción no permitida aquí."));
    return interaction.reply(efimero(pantallaResenas(interaction.guildId, userId)));
}

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["perfil_ajustes"], method: "handleButton", acl: "perfil" },
        { types: ["stringSelect"], prefixes: ["perfil_ajustesel_"], method: "handleSelect", acl: "perfil" },
    ],

    /** Abre ⚙️ Mis ajustes (o vuelve desde avisos), siempre en privado. */
    async handleButton(client, interaction) {
        const { accion, ownerId, targetId } = idsDeBoton(interaction.customId);
        if (!esPropia(interaction, ownerId, targetId)) {
            return interaction.reply(avisoRapido("⛔ Solo puedes ver y cambiar tus propios ajustes."));
        }
        if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
        const userId = interaction.user.id;
        if (accion === "avisos") return abrirAvisos(interaction, userId);
        if (accion === "resenas") return abrirResenas(interaction, userId);
        return enPrivado(interaction, () => buildAjustes(interaction.guildId, userId));
    },

    /** El desplegable de interruptores: cambia el elegido y repinta Mis ajustes con el aviso. */
    async handleSelect(client, interaction) {
        const parts = interaction.customId.split("_");
        const [ownerId, targetId] = [parts[2], parts[3]];
        if (!esPropia(interaction, ownerId, targetId)) {
            return interaction.reply(avisoRapido("⛔ Solo puedes ver y cambiar tus propios ajustes."));
        }
        if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
        const valor = interaction.values?.[0];
        const aviso = alternarAjuste(interaction.guildId, interaction.user.id, valor);
        if (!aviso) return interaction.reply(avisoRapido("❌ Ese ajuste ya no existe."));
        return enPrivado(interaction, () => buildAjustes(interaction.guildId, interaction.user.id, aviso));
    },
};
