// ⚖️ Comparar dos perfiles lado a lado: nivel, XP, voz, logros, economía y Plex. Cada columna respeta lo que esa
// persona haya ocultado a quien mira (economía y logros de Plex), sea quien sea quien compara.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, UserSelectMenuBuilder, escapeMarkdown } = require("discord.js");
const xp = require("../../systems/xpSystem");
const dinero = require("../../systems/dinero");
const privacidad = require("../../systems/privacidadEconomia");
const achievements = require("../../systems/achievementsSystem");
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexResumen = require("../../systems/plexResumen");
const { fmtNumero } = require("../../core/formato");
const { asegurar } = require("../../systems/miembrosPresentes");
const { pantalla } = require("./pantallaV2");
const { metaComparar } = require("./imagenComparar");
const { horasVoz, avisoMesParcial } = require("./vozFormato");
const { conOrigen, botonVolverSeccion } = require("./perfilSecciones");
const { bloque } = require("./secciones");
const { texto } = require("../v2Comun");

const horas = horasVoz;

/** El nombre visible de un miembro: bruto para la imagen y escapado para markdown (Discord no convierte <@id>). */
async function datosNombre(guild, userId) {
    let member = guild?.members?.cache?.get?.(userId) || null;
    if (!member && typeof guild?.members?.fetch === "function") member = await guild.members.fetch(userId).catch(() => null);
    let nombre = member?.displayName || member?.user?.globalName || member?.user?.username || member?.user?.tag;
    if (!nombre && typeof guild?.client?.users?.fetch === "function") {
        const usuario = await guild.client.users.fetch(userId).catch(() => null);
        nombre = usuario?.globalName || usuario?.username;
    }
    const bruto = String(nombre || userId).slice(0, 256);
    return { bruto, escapado: escapeMarkdown(bruto).slice(0, 256), member };
}

async function nombreVisible(guild, userId) {
    return (await datosNombre(guild, userId)).escapado;
}

/** La voz total y la del mes; si el registro del mes empezó a mitad, dice desde qué día, como en la ficha. */
function lineaVoz(perfil, vozMes) {
    const aviso = avisoMesParcial(vozMes.dia, vozMes.desde);
    return `🎙️ **${horas(perfil.voz_segundos)} h** en voz · ${horas(vozMes.segundosDelMes)} h este mes${aviso}`;
}

/** Lo que el perfil de `targetId` puede enseñar a `viewerId` (#683). */
function resumenVisible(guildId, viewerId, targetId, presentes = null) {
    const propio = String(viewerId) === String(targetId);
    const perfil = xp.getProfile(guildId, targetId, presentes);
    const opciones = plexTrofeos.opcionesPerfil(guildId, targetId, propio);
    const logros = achievements.getSummary(guildId, targetId, opciones);
    const vozMes = xp.getVozMes(guildId, targetId);
    const xpMes = xp.puestoXpMes(guildId, targetId, undefined, presentes)?.xp || 0;
    const economia = privacidad.puedeVer(viewerId, targetId) ? dinero.cuenta(targetId) : null;

    let plex = null;
    if (!plexLinks.getLinkByDiscordId(guildId, targetId)) plex = { sinCuenta: true };
    else if (!propio && plexTrofeos.oculto(guildId, targetId)) plex = { oculto: true };
    else {
        const resumen = plexResumen.resumen(guildId, targetId);
        const lista = achievements.listUserAchievements(guildId, targetId, opciones).filter((a) => a.category === "plex");
        plex = {
            horas: resumen?.stats?.horas || 0,
            completados: lista.filter((a) => a.completed).length,
            total: lista.length,
        };
    }
    return { perfil, logros, vozMes, economia, plex, xpMes };
}

function textoEconomia(economia) {
    if (!economia) return "🙈 Oculto";
    return `💵 ${fmtNumero(economia.efectivo)} · 🏦 ${fmtNumero(economia.banco)}`;
}

function textoPlex(plex) {
    if (!plex) return "—";
    if (plex.sinCuenta) return "Sin cuenta vinculada";
    if (plex.oculto) return "🙈 Oculto";
    return `${horas(plex.horas)} h · ${plex.completados}/${plex.total} logros`;
}

function lineasPersona(r) {
    const p = r.perfil;
    const titulo = p.title?.title ? ` · ${p.title.emoji || ""} ${p.title.title}` : "";
    const racha = p.streak >= 2 ? `🔥 ${p.streak} días` : "sin racha";
    return [
        `**Nivel ${p.nivel}**${titulo} · 🏆 ${p.rank ? `#${p.rank}` : "sin puesto"}`,
        `✨ **${fmtNumero(p.xp_total)} XP** · ${fmtNumero(p.xp)}/${fmtNumero(p.xp_need)} para el siguiente`,
        `📆 XP del mes: **${fmtNumero(r.xpMes)}**`,
        lineaVoz(p, r.vozMes),
        `🏅 **${r.logros.completed}/${r.logros.total}** logros (${r.logros.completionPct} %)`,
        `💰 Economía: ${textoEconomia(r.economia)}`,
        `🍿 Plex: ${textoPlex(r.plex)}`,
        `🔥 Racha: ${racha}`,
    ].join("\n");
}

/** Las líneas que la imagen de ⚖️ Comparar no pinta: rango y puesto, XP total, voz del mes, economía y Plex. */
function lineasPersonaImagen(r) {
    const p = r.perfil;
    const rango = p.title?.title ? `${p.title.emoji ? `${p.title.emoji} ` : ""}${p.title.title}` : "Sin rango";
    const aviso = avisoMesParcial(r.vozMes.dia, r.vozMes.desde);
    return [
        `${rango} · ${p.rank ? `#${p.rank}` : "sin puesto"}`,
        `**${fmtNumero(p.xp_total)} XP** · ${fmtNumero(p.xp)} / ${fmtNumero(p.xp_need)} para el siguiente`,
        `🎙️ ${horas(r.vozMes.segundosDelMes)} h este mes${aviso}`,
        `💰 Economía: ${textoEconomia(r.economia)}`,
        `🍿 Plex: ${textoPlex(r.plex)}`,
    ];
}

function filaBotonesComparar(ownerId, aId, bId, origen = null) {
    const fila = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(conOrigen(`perfil_comparar_${ownerId}_${aId}`, origen))
            .setLabel("⚖️ Comparar con otra persona")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(conOrigen(`perfil_clogros_${ownerId}_${aId}_${bId}_a_0`, origen))
            .setLabel("🏅 Logros que no comparten")
            .setStyle(ButtonStyle.Secondary),
    );
    const volver = botonVolverSeccion(ownerId, aId, origen);
    if (volver) fila.addComponents(volver);
    return fila;
}

/** El menú de usuario para elegir con quién comparar a `targetId` (solo lo usa quien abrió el panel). */
function menuElegir(ownerId, targetId, origen = null) {
    return new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId(conOrigen(`perfil_compararsel_${ownerId}_${targetId}`, origen))
            .setPlaceholder("Elige a la otra persona")
            .setMinValues(1)
            .setMaxValues(1),
    );
}

/** La pantalla para elegir a la otra persona con la que comparar (privada, la pide el botón Comparar). */
function pantallaElegir(ownerId, targetId, origen = null) {
    const filas = [menuElegir(ownerId, targetId, origen)];
    const volver = botonVolverSeccion(ownerId, targetId, origen);
    if (volver) filas.push(new ActionRowBuilder().addComponents(volver));
    return pantalla({
        color: 0x1abc9c,
        titulo: "## ⚖️ Comparar perfiles",
        bloques: ["⚖️ ¿Con quién quieres comparar ese perfil?"],
        filas,
        usuarioId: targetId,
    });
}

function datosImagenComparar(datos, r) {
    const avatarUrl = datos.member?.user?.displayAvatarURL?.({ size: 128, extension: "png" }) || null;
    return {
        nombre: datos.bruto,
        nivel: r.perfil.nivel,
        xpMes: r.xpMes,
        logros: r.logros.completed,
        racha: r.perfil.streak,
        voz: r.perfil.voz_segundos,
        avatarUrl,
    };
}

/** ⚖️ Perfil de `aId` frente a `bId`, con lo que cada uno deja ver a `viewerId` (#683). */
async function buildComparar(guild, viewerId, aId, bId, { sinDibujo = false, origen = null } = {}) {
    const [datosA, datosB, presentes] = await Promise.all([datosNombre(guild, aId), datosNombre(guild, bId), asegurar(guild)]);
    const a = resumenVisible(guild.id, viewerId, aId, presentes);
    const b = resumenVisible(guild.id, viewerId, bId, presentes);
    const sinImagen = () => buildComparar(guild, viewerId, aId, bId, { sinDibujo: true, origen });
    const imagen = sinDibujo
        ? null
        : metaComparar({
              guild,
              aId,
              bId,
              a: datosImagenComparar(datosA, a),
              b: datosImagenComparar(datosB, b),
              sinImagen,
          });
    const aviso = "-# Cada columna respeta lo que esa persona haya ocultado.";
    return pantalla({
        color: 0x1abc9c,
        titulo: "## ⚖️ Perfiles lado a lado",
        ...(imagen
            ? {
                  elementos: [
                      bloque(`👤 ${datosA.escapado}`, lineasPersonaImagen(a)),
                      bloque(`👤 ${datosB.escapado}`, lineasPersonaImagen(b)),
                      texto(aviso),
                  ],
              }
            : {
                  bloques: [`### 👤 ${datosA.escapado}\n${lineasPersona(a)}`, `### 👤 ${datosB.escapado}\n${lineasPersona(b)}`],
                  pie: aviso,
              }),
        filas: [filaBotonesComparar(viewerId, aId, bId, origen)],
        ...(imagen ? { imagen } : { usuarioId: aId }),
    });
}

module.exports = {
    buildComparar,
    menuElegir,
    pantallaElegir,
    resumenVisible,
    textoEconomia,
    textoPlex,
    nombreVisible,
    datosNombre,
};
