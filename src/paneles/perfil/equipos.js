// ⭐ Pantalla de equipos favoritos dentro de ⚙️ Mis ajustes (#530/#1072): los equipos que sigues, sus próximos
// partidos con cuotas 1X2 y la búsqueda por nombre (sin autocompletado: formulario y lista de resultados).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const favoritos = require("../../systems/apuestas/favoritos");
const { DEPORTES } = require("../../services/oddsApi");
const { MAX_OPCIONES } = require("../menuPaginado");
const { pantalla } = require("./pantallaV2");

const COLOR = 0xf1c40f;
const MAX_PARTIDOS = 6;

const cuota = (n) => (Number.isFinite(Number(n)) && Number(n) >= 1 ? Number(n).toFixed(2) : "—");
const recortar = (texto, max) => (String(texto).length > max ? `${String(texto).slice(0, max - 1)}…` : String(texto));

function lineaPartido(p) {
    const unix = Math.floor(Date.parse(p.start_time) / 1000);
    const deporte = DEPORTES[p.deporte] || DEPORTES.laliga;
    return (
        `${deporte.emoji} **${p.home_team} vs ${p.away_team}** · ${deporte.name}\n` +
        `<t:${unix}:f> (<t:${unix}:R>) · 1 ${cuota(p.cuota_home)} · X ${cuota(p.cuota_draw)} · 2 ${cuota(p.cuota_away)}`
    );
}

function bloqueEquipos(userId) {
    const equipos = favoritos.seguidos(userId);
    if (!equipos.length) {
        return {
            equipos,
            bloques: [
                "Todavía no sigues a ningún equipo. Pulsa **➕ Seguir equipo** y escribe su nombre (puedes seguir hasta " +
                    `${favoritos.MAX_EQUIPOS}). Te avisaré por DM cuando aparezca un partido suyo, con la hora y las cuotas ` +
                    "1X2. Ese aviso se apaga en 🔔 Avisos por DM.",
            ],
        };
    }
    const partidos = favoritos.proximos(userId, { limite: MAX_PARTIDOS });
    return {
        equipos,
        bloques: [
            `Sigues a **${equipos.length}** de ${favoritos.MAX_EQUIPOS} equipos. Cuando aparezca un partido suyo te llega un ` +
                "DM con la hora y las cuotas; se apaga en 🔔 Avisos por DM.",
            `**⭐ Equipos (${equipos.length}/${favoritos.MAX_EQUIPOS})**\n${equipos.map((e) => `• ${e.equipo}`).join("\n")}`,
            `**📅 Próximos partidos**\n${
                partidos.length ? partidos.map(lineaPartido).join("\n\n") : "Ninguno de tus equipos tiene un partido abierto ahora mismo."
            }`,
        ],
    };
}

function filaVolver(userId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_ajustes_equiposseguir_${userId}_${userId}`)
            .setLabel("➕ Seguir equipo")
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`perfil_ajustes_${userId}_${userId}`).setLabel("⚙️ Mis ajustes").setStyle(ButtonStyle.Secondary),
    );
}

/** La pantalla de ⭐ Tus equipos favoritos: lista de equipos, próximos partidos y cómo seguir o dejar de seguir. */
function buildEquipos(userId, { aviso = null } = {}) {
    const { equipos, bloques } = bloqueEquipos(userId);
    const filas = [];
    if (equipos.length) {
        const menu = new StringSelectMenuBuilder()
            .setCustomId(`perfil_ajustes_equipodejar_${userId}_${userId}`)
            .setPlaceholder("Dejar de seguir un equipo")
            .addOptions(equipos.slice(0, MAX_OPCIONES).map((e) => ({ label: recortar(e.equipo, 100), value: recortar(e.equipo, 100) })));
        filas.push(new ActionRowBuilder().addComponents(menu));
    }
    filas.push(filaVolver(userId));
    return pantalla({ color: COLOR, titulo: "## ⭐ Tus equipos favoritos", aviso, bloques, filas, usuarioId: userId });
}

/** La lista de resultados de una búsqueda por nombre; sin resultados, lo dice y deja volver a buscar. */
function buildResultadosEquipos(userId, texto, nombres, { aviso = null } = {}) {
    const filas = [];
    const bloques = [];
    if (!nombres.length) {
        bloques.push(`❌ No encuentro ningún equipo con «${recortar(texto, 60)}». Prueba con otro nombre.`);
    } else {
        bloques.push(`🔎 Resultados para «${recortar(texto, 60)}». Elige uno de la lista para seguirlo.`);
        if (nombres.length >= MAX_OPCIONES) bloques.push("Se muestran como mucho 25 equipos; escribe más para afinar la búsqueda.");
        const menu = new StringSelectMenuBuilder()
            .setCustomId(`perfil_ajustes_equipoelegir_${userId}_${userId}`)
            .setPlaceholder("Elige un equipo")
            .addOptions(nombres.slice(0, MAX_OPCIONES).map((nombre) => ({ label: recortar(nombre, 100), value: recortar(nombre, 100) })));
        filas.push(new ActionRowBuilder().addComponents(menu));
    }
    filas.push(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`perfil_ajustes_equiposseguir_${userId}_${userId}`)
                .setLabel("🔎 Buscar otro")
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`perfil_ajustes_equipos_${userId}_${userId}`)
                .setLabel("⚙️ Equipos favoritos")
                .setStyle(ButtonStyle.Secondary),
        ),
    );
    return pantalla({ color: COLOR, titulo: "## ⭐ Buscar equipo", aviso, bloques, filas, usuarioId: userId });
}

module.exports = { COLOR, buildEquipos, buildResultadosEquipos, lineaPartido };
