// ⚙️ Mis ajustes (#998): dentro de /perfil, junta los avisos por DM y el no molestar, el aviso del domingo,
// anunciar los niveles, ocultar la economía y los logros de Plex, el color de nombre y un enlace a la privacidad
// de las reseñas de Plex. Solo se ve y se cambia lo propio; la pantalla se abre siempre en privado.
// Para añadir algo nuevo (p. ej. #1072: presentación, cumpleaños y equipos favoritos), mete su botón o fila en
// las filas antes de las pestañas (5 botones por fila y 40 componentes como máximo) y su manejo en
// src/perfil/ajustes.js.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const avisosDm = require("../../systems/avisosDm");
const avisoDomingo = require("../../systems/clasificacion/avisoDomingo");
const privacidad = require("../../systems/privacidadEconomia");
const plexTrofeos = require("../../systems/plexTrofeos");
const xp = require("../../systems/xpSystem");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { botonColor } = require("./color");
const { pantalla } = require("./pantallaV2");

const COLOR = 0x5865f2;

const siNo = (valor) => (valor ? "sí" : "no");

/** El desplegable con los cuatro interruptores; al elegir uno se enciende o apaga y se repinta. */
function selectorAjustes(guildId, userId) {
    const domingo = avisoDomingo.activo(guildId, userId);
    const anunciar = !xp.anunciosOff(guildId, userId);
    const economiaOculta = privacidad.oculta(userId);
    const plexOculto = plexTrofeos.oculto(guildId, userId);
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_ajustesel_${userId}_${userId}`)
        .setPlaceholder("Enciende o apaga un ajuste")
        .addOptions([
            {
                label: `🔔 Aviso del domingo: ${siNo(domingo)}`,
                value: "domingo",
                description: "Te aviso el domingo si vas primero en la clasificación semanal",
            },
            {
                label: `📢 Anunciar mis niveles: ${siNo(anunciar)}`,
                value: "niveles",
                description: "Anunciar en el canal cuando subas de nivel",
            },
            {
                label: `🙈 Ocultar mi economía: ${siNo(economiaOculta)}`,
                value: "economia",
                description: "Los demás no verán tu dinero en tu perfil ni en Economía",
            },
            {
                label: `🍿 Ocultar mis logros de Plex: ${siNo(plexOculto)}`,
                value: "plex",
                description: "No se anunciarán ni los verán los demás",
            },
        ]);
    return new ActionRowBuilder().addComponents(menu);
}

/** La fila de botones: color de nombre, avisos por DM y privacidad de las reseñas de Plex. */
function filaBotonesAjustes(userId) {
    return new ActionRowBuilder().addComponents(
        botonColor(userId, userId),
        new ButtonBuilder()
            .setCustomId(`perfil_ajustes_avisos_${userId}_${userId}`)
            .setLabel("🔔 Avisos por DM")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`perfil_ajustes_resenas_${userId}_${userId}`)
            .setLabel("⭐ Privacidad de reseñas de Plex")
            .setStyle(ButtonStyle.Secondary),
    );
}

/** Texto con el resumen de lo que hay ahora mismo. */
function resumen(guildId, userId) {
    const e = avisosDm.estado(userId);
    const activos = e.tipos.filter((t) => t.activo).length;
    const avisos = e.noMolestar ? "🌙 no molestar activado" : `${activos} de ${e.tipos.length} encendidos`;
    return [
        `🔔 **Avisos por DM:** ${avisos}`,
        `🔔 **Aviso del domingo:** ${siNo(avisoDomingo.activo(guildId, userId))}`,
        `📢 **Anunciar mis niveles:** ${siNo(!xp.anunciosOff(guildId, userId))}`,
        `🙈 **Ocultar mi economía:** ${siNo(privacidad.oculta(userId))}`,
        `🍿 **Ocultar mis logros de Plex:** ${siNo(plexTrofeos.oculto(guildId, userId))}`,
    ].join("\n");
}

/** La pantalla de ⚙️ Mis ajustes, siempre de la persona que la abre. */
function buildAjustes(guildId, userId, aviso = null) {
    return pantalla({
        color: COLOR,
        titulo: "## ⚙️ Mis ajustes",
        aviso,
        bloques: [resumen(guildId, userId), "Toca el desplegable para encender o apagar un ajuste."],
        filas: [
            selectorAjustes(guildId, userId),
            filaBotonesAjustes(userId),
            filaPestanasPerfil(userId, userId, null),
            filaMasPerfil(userId, userId, "ajustes"),
        ],
    });
}

module.exports = { COLOR, buildAjustes };
