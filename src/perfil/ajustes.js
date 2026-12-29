// ⚙️ Botones, desplegables y enlaces de ⚙️ Mis ajustes (#998/#1261), dentro de /perfil. Solo se ve y se cambia lo
// propio; si se pulsa desde un mensaje público, la pantalla se abre en un mensaje nuevo privado. Las secciones y las
// subpantallas conservan el origen `_sec_<sección>` en el customId. Los avisos conservan su clave ACL `avisos` y el
// enlace a la privacidad de las reseñas de Plex solo abre la pantalla que ya existe. La presentación, el cumpleaños y
// los equipos favoritos están en sus ficheros con sus claves ACL.
const avisoDomingo = require("../systems/clasificacion/avisoDomingo");
const privacidad = require("../systems/privacidadEconomia");
const plexTrofeos = require("../systems/plexTrofeos");
const xp = require("../systems/xpSystem");
const guildSettings = require("../systems/guildSettings");
const { ABIERTAS, buildAjustes } = require("../paneles/perfil/ajustes");
const { buildAvisos } = require("../paneles/avisos");
const { pantallaResenas } = require("../paneles/plexResenas");
const { origenDeId } = require("../paneles/perfil/secciones");
const { efimero } = require("../discord/respuestas");
const { avisoRapido, esPropia, enPrivado } = require("./ajustesComun");

const ETIQUETA_AVISOS = "El panel de avisos";

function idsDeBoton(id) {
    const parts = id.split("_");
    const origen = origenDeId(id, ABIERTAS);
    if (id.startsWith("perfil_ajustes_sec_")) {
        return { accion: "seccion", ownerId: parts[3], targetId: parts[4], seccion: parts[5] };
    }
    if (id.startsWith("perfil_ajustes_avisos_")) return { accion: "avisos", ownerId: parts[3], targetId: parts[4], origen };
    if (id.startsWith("perfil_ajustes_resenas_")) return { accion: "resenas", ownerId: parts[3], targetId: parts[4], origen };
    return { accion: "ajustes", ownerId: parts[2], targetId: parts[3], origen };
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
            ? "👁️ Tu economía vuelve a verse en tu perfil, en Economía y en los rankings de dinero."
            : "🙈 Tu economía queda oculta en tu perfil, en Economía y en los rankings de dinero.";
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

async function abrirAvisos(interaction, userId, origen) {
    const acl = guildSettings.isCommandAllowed(interaction, "avisos", ETIQUETA_AVISOS);
    if (!acl.ok) return interaction.reply(avisoRapido(acl.message || "⛔ Acción no permitida aquí."));
    return enPrivado(interaction, () => buildAvisos(userId, { origen }));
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

    /** Abre ⚙️ Mis ajustes o una de sus secciones (o vuelve desde avisos), siempre en privado. */
    async handleButton(client, interaction) {
        const datos = idsDeBoton(interaction.customId);
        if (!esPropia(interaction, datos.ownerId, datos.targetId)) {
            return interaction.reply(avisoRapido("⛔ Solo puedes ver y cambiar tus propios ajustes."));
        }
        if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
        const userId = interaction.user.id;
        if (datos.accion === "avisos") return abrirAvisos(interaction, userId, datos.origen);
        if (datos.accion === "resenas") return abrirResenas(interaction, userId);
        const seccion = datos.accion === "seccion" ? datos.seccion : datos.origen;
        return enPrivado(interaction, () => buildAjustes(interaction.guildId, userId, null, { seccion }));
    },

    /** El desplegable de interruptores: cambia el elegido y repinta su sección con el aviso. */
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
        const seccion = origenDeId(interaction.customId, ABIERTAS) || "avisos";
        return enPrivado(interaction, () => buildAjustes(interaction.guildId, interaction.user.id, aviso, { seccion }));
    },
};
