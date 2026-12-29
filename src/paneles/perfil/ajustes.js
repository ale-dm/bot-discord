// ⚙️ Mis ajustes (#998/#1072/#1261): dentro de /perfil, portada con dos secciones que se abren:
// 🔔 Avisos y privacidad (los cuatro interruptores, Avisos por DM y la privacidad de las reseñas de Plex) y
// 🎨 Perfil y lo personal (color, tarjeta, presentación, cumpleaños y equipos favoritos). Solo se ve y se cambia lo
// propio; la pantalla se abre siempre en privado. Las piezas de sección están en `./secciones`.
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const avisosDm = require("../../systems/avisosDm");
const avisoDomingo = require("../../systems/clasificacion/avisoDomingo");
const privacidad = require("../../systems/privacidadEconomia");
const plexTrofeos = require("../../systems/plexTrofeos");
const presentaciones = require("../../systems/presentaciones");
const cumpleanos = require("../../systems/cumpleanos");
const favoritos = require("../../systems/apuestas/favoritos");
const xp = require("../../systems/xpSystem");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { boton } = require("../v2Comun");
const { fila, cabeceraSeccion, indiceSecciones, conOrigen } = require("./secciones");
const { botonColor } = require("./color");
const { resumenTarjeta } = require("./estiloTarjeta");
const { pantalla } = require("./pantallaV2");

const COLOR = 0x5865f2;
const SECCIONES = {
    avisos: { titulo: "🔔 Avisos y privacidad", resumen: "Avisos por DM, domingo, niveles, economía y Plex." },
    personal: { titulo: "🎨 Perfil y lo personal", resumen: "Color, tarjeta, presentación, cumpleaños y equipos." },
};
const ABIERTAS = Object.keys(SECCIONES);

const siNo = (valor) => (valor ? "sí" : "no");

function seccionAbierta(seccion) {
    return seccion && ABIERTAS.includes(seccion) ? seccion : null;
}

/** Id de la portada de Mis ajustes o de una sección abierta. */
const idSeccion = (ownerId, targetId, seccion = null) =>
    seccion ? `perfil_ajustes_sec_${ownerId}_${targetId}_${seccion}` : `perfil_ajustes_${ownerId}_${targetId}`;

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
                description: "Los demás no verán tu dinero en tu perfil, en Economía ni en los rankings de dinero",
            },
            {
                label: `🍿 Ocultar mis logros de Plex: ${siNo(plexOculto)}`,
                value: "plex",
                description: "No se anunciarán ni los verán los demás",
            },
        ]);
    return new ActionRowBuilder().addComponents(menu);
}

function resumenAvisos(userId) {
    const e = avisosDm.estado(userId);
    if (e.noMolestar) return "🌙 no molestar activado";
    const activos = e.tipos.filter((t) => t.activo).length;
    return `${activos} de ${e.tipos.length} encendidos`;
}

function elementosPortada(userId) {
    return indiceSecciones({
        intro: "Elige qué ajuste quieres cambiar.",
        entradas: ABIERTAS.map((id) => ({ ...SECCIONES[id], id })),
        customIdDe: (entrada) => idSeccion(userId, userId, entrada.id),
    });
}

function elementosAvisos(guildId, userId) {
    const botonAvisos = boton(conOrigen(`perfil_ajustes_avisos_${userId}_${userId}`, "avisos"), "🔔 Avisos por DM", ButtonStyle.Secondary);
    const botonResenas = boton(
        conOrigen(`perfil_ajustes_resenas_${userId}_${userId}`, "avisos"),
        "⭐ Privacidad de reseñas",
        ButtonStyle.Secondary,
    );
    return [
        cabeceraSeccion({ titulo: SECCIONES.avisos.titulo, customId: idSeccion(userId, userId) }),
        selectorAjustes(guildId, userId),
        fila({ titulo: "🔔 Avisos por DM", resumen: resumenAvisos(userId), boton: botonAvisos }),
        fila({
            titulo: "⭐ Privacidad de reseñas de Plex",
            resumen: "Quién puede ver y puntuar tus reseñas.",
            boton: botonResenas,
        }),
    ];
}

function elementosPersonal(guildId, userId) {
    const presentacion = presentaciones.obtener(userId);
    const cumple = cumpleanos.de(userId, guildId);
    const equipos = favoritos.seguidos(userId).length;
    const accion = (id, label) => boton(conOrigen(id, "personal"), label, ButtonStyle.Secondary);
    return [
        cabeceraSeccion({ titulo: SECCIONES.personal.titulo, customId: idSeccion(userId, userId) }),
        fila({ titulo: "🎨 Color de nombre", resumen: "Elige el color de tu nombre.", boton: botonColor(userId, userId) }),
        fila({
            titulo: "🖼️ Tarjeta",
            resumen: resumenTarjeta(guildId, userId),
            boton: accion(`perfil_tarjeta_${userId}_${userId}`, "🖼️ Tarjeta"),
        }),
        fila({
            titulo: "✏️ Presentación",
            resumen: presentacion ? presentaciones.escapar(presentacion) : "Sin presentación",
            boton: accion(`perfil_ajustes_presentacion_${userId}_${userId}`, "✏️ Presentación"),
        }),
        fila({
            titulo: "🎂 Cumpleaños",
            resumen: cumple ? cumpleanos.textoFecha(cumple.dia, cumple.mes) : "Sin guardar",
            boton: accion(`perfil_ajustes_cumple_${userId}_${userId}`, "🎂 Cumpleaños"),
        }),
        fila({
            titulo: "⭐ Equipos favoritos",
            resumen: equipos ? `${equipos} de ${favoritos.MAX_EQUIPOS}` : "Ninguno",
            boton: accion(`perfil_ajustes_equipos_${userId}_${userId}`, "⭐ Equipos favoritos"),
        }),
    ];
}

/** La pantalla de ⚙️ Mis ajustes, siempre de la persona que la abre; `seccion` abre una de sus secciones. */
function buildAjustes(guildId, userId, aviso = null, opciones = {}) {
    if (aviso && typeof aviso === "object") {
        opciones = aviso;
        aviso = opciones.aviso ?? null;
    }
    const seccion = seccionAbierta(opciones.seccion);
    const elementos = seccion
        ? seccion === "avisos"
            ? elementosAvisos(guildId, userId)
            : elementosPersonal(guildId, userId)
        : elementosPortada(userId);
    return pantalla({
        color: COLOR,
        titulo: "## ⚙️ Mis ajustes",
        aviso,
        elementos,
        filas: [filaPestanasPerfil(userId, userId, null), filaMasPerfil(userId, userId, "ajustes", guildId)],
        usuarioId: userId,
    });
}

module.exports = {
    COLOR,
    SECCIONES,
    ABIERTAS,
    seccionAbierta,
    idSeccion,
    selectorAjustes,
    buildAjustes,
};
