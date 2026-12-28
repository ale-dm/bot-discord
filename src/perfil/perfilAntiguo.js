// Piezas antiguas de /perfil que siguen atendiendo botones ya publicados: los ids de antes (/nivel, /logros y el
// /perfil anterior) y las preferencias de domingo, anuncios y logros de Plex. Se movieron del comando para que quepa
// en el límite de líneas (#998).
const { MessageFlags } = require("discord.js");
const xp = require("../systems/xpSystem");
const perfil = require("../paneles/perfil");
const { actualizar } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

/** Botones de mensajes de antes (del /perfil anterior, de /nivel y de /logros): a su pestaña nueva. */
function traducirAntiguo(id, userId) {
    const p = id.split("_");
    if (id.startsWith("nivel_")) {
        if (id.startsWith("nivel_top")) return { seccion: "rankings", target: userId };
        if (id.startsWith("nivel_logros_")) return { seccion: "logros", target: p[3] || userId };
        if (id.startsWith("nivel_eco_")) return { seccion: "eco", target: p[3] || userId };
        if (id.startsWith("nivel_rewards_")) return { seccion: "recompensas", target: userId };
        return { seccion: "perfil", target: p[3] || userId };
    }
    if (id.startsWith("logros_")) return { seccion: "logros", target: userId };
    if (id.startsWith("perfil_profile_")) return { seccion: "perfil", target: p[3] || userId };
    if (id.startsWith("perfil_casino_")) return { seccion: "juegos", target: userId };
    if (id.startsWith("perfil_top")) return { seccion: "rankings", target: userId, extra: { tipo: "nivel", page: 0 } };
    if (id.startsWith("perfil_recompensas_") && p.length === 3) return { seccion: "recompensas", target: p[2] };
    if (id.startsWith("perfil_logros_") && p.length === 4) return { seccion: "logros", target: p[3] };
    return null;
}

/** Los botones que cambian una preferencia personal (ocultar los logros de Plex, no anunciar los niveles). true si la atendió. */
async function preferencia(interaction, accion, parts, userId, targetId) {
    // perfil_plexoculto_{o}_{t}_{1|0}: ocultar (1) o enseñar (0) tus logros de Plex.
    if (accion === "plexoculto") {
        const ocultar = parts[4] === "1";
        const aviso = ocultar
            ? "🙈 Tus logros de Plex ya no se anuncian ni los ven los demás en tu perfil."
            : "🍿 Tus logros de Plex vuelven a anunciarse y a verse en tu perfil.";
        await actualizar(interaction, () => {
            require("../systems/plexTrofeos").setOculto(interaction.guildId, userId, ocultar);
            return perfil.buildLogros(interaction.guildId, userId, userId, 0, false, "todos", aviso);
        });
        return true;
    }
    // perfil_domingo_{o}_{t}_{1|0}: activar (1) o quitar (0) el aviso del domingo si vas primero en la clasificación semanal.
    if (accion === "domingo") {
        await actualizar(interaction, () => {
            require("../systems/clasificacion/avisoDomingo").fijar(interaction.guildId, userId, parts[4] === "1");
            return perfil.buildPerfil(interaction.guild, userId, targetId, null, { tarjeta: true });
        });
        return true;
    }
    // perfil_anuncios_{o}_{t}_{1|0}: dejar de anunciar (1) o volver a anunciar (0) tus subidas de nivel en el canal.
    if (accion === "anuncios") {
        await actualizar(interaction, () => {
            xp.setAnunciosOff(interaction.guildId, userId, parts[4] === "1");
            return perfil.buildPerfil(interaction.guild, userId, targetId, null, { tarjeta: true });
        });
        return true;
    }
    return false;
}

module.exports = { avisoRapido, traducirAntiguo, preferencia };
