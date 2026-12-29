// ⭐ Pantalla de equipos favoritos dentro de ⚙️ Mis ajustes (#530/#1072/#1261): los equipos que sigues, sus próximos
// partidos con cuotas 1X2 y la búsqueda por nombre (sin autocompletado: formulario y lista de resultados).
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const favoritos = require("../../systems/apuestas/favoritos");
const { DEPORTES } = require("../../services/oddsApi");
const { MAX_OPCIONES } = require("../menuPaginado");
const { boton, texto } = require("../v2Comun");
const { bloque, conOrigen } = require("./secciones");
const { pantalla } = require("./pantallaV2");

const COLOR = 0xf1c40f;
const MAX_PARTIDOS = 6;
const MAX_NOMBRE = 60;
const EXPLICACION =
    "Cuando aparezca un partido de un equipo que sigues te llega un DM con la hora y las cuotas 1X2; ese aviso se " +
    "apaga en 🔔 Avisos por DM. Puedes seguir hasta 10 equipos y dejar de seguir los que quieras desde el desplegable. " +
    "Escribe el nombre en el formulario y elige uno de la lista de resultados.";

const cuota = (n) => (Number.isFinite(Number(n)) && Number(n) >= 1 ? Number(n).toFixed(2) : "—");
const recortar = (valor, max) => (String(valor).length > max ? `${String(valor).slice(0, max - 1)}…` : String(valor));

function lineaPartido(p) {
    const unix = Math.floor(Date.parse(p.start_time) / 1000);
    const deporte = DEPORTES[p.deporte] || DEPORTES.laliga;
    const casa = recortar(p.home_team, MAX_NOMBRE);
    const fuera = recortar(p.away_team, MAX_NOMBRE);
    return (
        `${deporte.emoji} **${casa} vs ${fuera}** · ${deporte.name}\n` +
        `<t:${unix}:f> (<t:${unix}:R>) · 1 ${cuota(p.cuota_home)} · X ${cuota(p.cuota_draw)} · 2 ${cuota(p.cuota_away)}`
    );
}

function filaDejar(userId, equipos, origen) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(conOrigen(`perfil_ajustes_equipodejar_${userId}_${userId}`, origen))
        .setPlaceholder("Dejar de seguir un equipo")
        .addOptions(equipos.slice(0, MAX_OPCIONES).map((e) => ({ label: recortar(e.equipo, 100), value: recortar(e.equipo, 100) })));
    return new ActionRowBuilder().addComponents(menu);
}

function elementosEquipos(userId) {
    const equipos = favoritos.seguidos(userId);
    if (!equipos.length) {
        return {
            equipos,
            elementos: [
                texto(
                    "Todavía no sigues a ningún equipo. Pulsa **➕ Seguir equipo** y escribe su nombre (puedes seguir hasta " +
                        `${favoritos.MAX_EQUIPOS}).`,
                ),
            ],
        };
    }
    const partidos = favoritos.proximos(userId, { limite: MAX_PARTIDOS });
    const lista = [
        `**${equipos.length}** de ${favoritos.MAX_EQUIPOS} equipos`,
        ...equipos.map((e) => `• ${recortar(e.equipo, MAX_NOMBRE)}`),
    ];
    const proximos = partidos.length
        ? partidos.map(lineaPartido).join("\n")
        : "Ninguno de tus equipos tiene un partido abierto ahora mismo.";
    return {
        equipos,
        elementos: [bloque("⭐ Tus equipos", lista), bloque("📅 Próximos partidos", proximos)],
    };
}

function filaBotonesEquipos(userId, origen) {
    return new ActionRowBuilder().addComponents(
        boton(conOrigen(`perfil_ajustes_equiposseguir_${userId}_${userId}`, origen), "➕ Seguir equipo", ButtonStyle.Primary),
        boton(conOrigen(`perfil_ajustes_${userId}_${userId}`, origen), "⚙️ Mis ajustes", ButtonStyle.Secondary),
        boton(`perfil_equiposinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
    );
}

/** La pantalla de ⭐ Tus equipos favoritos: lista de equipos, próximos partidos y cómo seguir o dejar de seguir. */
function buildEquipos(userId, { aviso = null, origen = null } = {}) {
    const { equipos, elementos } = elementosEquipos(userId);
    if (equipos.length) elementos.push(filaDejar(userId, equipos, origen));
    return pantalla({
        color: COLOR,
        titulo: "## ⭐ Tus equipos favoritos",
        aviso,
        elementos,
        filas: [filaBotonesEquipos(userId, origen)],
        usuarioId: userId,
    });
}

/** La lista de resultados de una búsqueda por nombre; sin resultados, lo dice y deja volver a buscar. */
function buildResultadosEquipos(userId, textoBusqueda, nombres, { aviso = null, origen = null } = {}) {
    const elementos = [];
    if (!nombres.length) {
        elementos.push(texto(`❌ No encuentro ningún equipo con «${recortar(textoBusqueda, 60)}». Prueba con otro nombre.`));
    } else {
        elementos.push(texto(`🔎 Resultados para «${recortar(textoBusqueda, 60)}». Elige uno de la lista para seguirlo.`));
        if (nombres.length >= MAX_OPCIONES) {
            elementos.push(texto("-# Se muestran como mucho 25 equipos; escribe más para afinar la búsqueda."));
        }
        const menu = new StringSelectMenuBuilder()
            .setCustomId(conOrigen(`perfil_ajustes_equipoelegir_${userId}_${userId}`, origen))
            .setPlaceholder("Elige un equipo")
            .addOptions(nombres.slice(0, MAX_OPCIONES).map((nombre) => ({ label: recortar(nombre, 100), value: recortar(nombre, 100) })));
        elementos.push(new ActionRowBuilder().addComponents(menu));
    }
    const filaBotones = new ActionRowBuilder().addComponents(
        boton(conOrigen(`perfil_ajustes_equiposseguir_${userId}_${userId}`, origen), "🔎 Buscar otro", ButtonStyle.Secondary),
        boton(conOrigen(`perfil_ajustes_equipos_${userId}_${userId}`, origen), "⚙️ Equipos favoritos", ButtonStyle.Secondary),
        boton(`perfil_equiposinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
    );
    return pantalla({
        color: COLOR,
        titulo: "## ⭐ Buscar equipo",
        aviso,
        elementos,
        filas: [filaBotones],
        usuarioId: userId,
    });
}

module.exports = { COLOR, EXPLICACION, buildEquipos, buildResultadosEquipos, lineaPartido };
