// 🏅 Logros que no comparten dos perfiles (#994): desde ⚖️ Comparar, dos listas con páginas («solo tiene A» y
// «solo tiene B») y el progreso de quien mira en los que le faltan. Mismo criterio que 🏅 Logros y sin revelar
// logros de Plex ocultos ni secretos que quien mira no tenga (ni nombre, ni descripción, ni recuento).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, escapeMarkdown } = require("discord.js");
const achievements = require("../../systems/achievementsSystem");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const { quitarMenciones } = require("../../panelSonidos/v2");
const { datosNombre } = require("./comparar");
const { barraLogro } = require("./logros");
const { pantalla } = require("./pantallaV2");

const PAGE_SIZE = 5;
const MAX_NOMBRE_BOTON = 32;
const COLOR = 0xf1c40f;

const limpio = (valor) => escapeMarkdown(quitarMenciones(String(valor ?? "")));
const nombreCorto = (valor) => {
    const s = String(valor ?? "")
        .replace(/\s+/g, " ")
        .trim();
    return s.length > MAX_NOMBRE_BOTON ? `${s.slice(0, MAX_NOMBRE_BOTON - 1)}…` : s;
};

/** Lo que esa persona puede enseñar a `viewerId`, con el mismo criterio que su pestaña 🏅 Logros. */
function visibles(guildId, viewerId, targetId, propio = null) {
    const esPropio = propio === null ? String(viewerId) === String(targetId) : propio;
    return achievements.listUserAchievements(guildId, targetId, plexTrofeos.opcionesPerfil(guildId, targetId, esPropio));
}

/** Las dos listas de diferencias y el mapa del que mira (para su progreso y para tapar secretos que no tenga). */
function diferencias(guildId, viewerId, aId, bId) {
    const listaA = visibles(guildId, viewerId, aId);
    const listaB = visibles(guildId, viewerId, bId);
    const esA = String(viewerId) === String(aId);
    const esB = String(viewerId) === String(bId);
    const listaViewer = esA ? listaA : esB ? listaB : visibles(guildId, viewerId, viewerId, true);
    const porId = new Map(listaViewer.map((x) => [x.id, x]));
    const tieneViewer = new Set(listaViewer.filter((x) => x.completed).map((x) => x.id));
    const compA = new Map(listaA.filter((x) => x.completed).map((x) => [x.id, x]));
    const compB = new Map(listaB.filter((x) => x.completed).map((x) => [x.id, x]));
    const puedeVer = (a) => !a.hidden || tieneViewer.has(a.id);
    return {
        soloA: [...compA.values()].filter((a) => !compB.has(a.id) && puedeVer(a)),
        soloB: [...compB.values()].filter((a) => !compA.has(a.id) && puedeVer(a)),
        porId,
    };
}

/** La página pedida, ajustada a las que hay; una página vieja o fuera de rango cae en la última válida. */
function paginaDe(items, page) {
    const maxPage = Math.max(0, Math.ceil(items.length / PAGE_SIZE) - 1);
    const pedida = Number.isFinite(Number(page)) ? Math.floor(Number(page)) : 0;
    const safePage = Math.max(0, Math.min(maxPage, pedida));
    const inicio = safePage * PAGE_SIZE;
    return { slice: items.slice(inicio, inicio + PAGE_SIZE), safePage, maxPage };
}

/** Progreso de quien mira en un logro que le falta (si está en su lista visible de logros). */
function progresoDe(porId, item) {
    const propio = porId.get(item.id);
    if (!propio || propio.completed) return null;
    const target = Math.max(1, Number(item.target) || 0);
    const progress = Math.max(0, Math.min(Number(propio.progress) || 0, target));
    return { progress, target };
}

function lineaLogro(item, progreso) {
    const dificultad = item.dificultad ? ` · ${plexIdiomas.textoDificultad(item.dificultad)}` : "";
    const partes = [`✅ **${limpio(item.name)}** (${item.category}${dificultad})`, limpio(item.desc)];
    if (progreso) partes.push(`⏳ **Tu progreso:** ${barraLogro(progreso.progress, progreso.target)}`);
    return partes.join("\n");
}

function textoLista(slice, porId, mostrarProgreso) {
    return slice.map((item) => lineaLogro(item, mostrarProgreso ? progresoDe(porId, item) : null)).join("\n\n");
}

function botonPagina(customId, label, disabled) {
    return new ButtonBuilder().setCustomId(customId).setLabel(label).setStyle(ButtonStyle.Secondary).setDisabled(disabled);
}

function filaVistas(ownerId, aId, bId, vista, nombres) {
    const boton = (valor, texto, activa) =>
        new ButtonBuilder()
            .setCustomId(`perfil_clogros_${ownerId}_${aId}_${bId}_${valor}_0_tab`)
            .setLabel(`Solo tiene ${nombreCorto(texto)}`)
            .setStyle(activa ? ButtonStyle.Primary : ButtonStyle.Secondary);
    return new ActionRowBuilder().addComponents(boton("a", nombres.aBoton, vista === "a"), boton("b", nombres.bBoton, vista === "b"));
}

function filaPagina(ownerId, aId, bId, vista, safePage, maxPage) {
    const base = `perfil_clogros_${ownerId}_${aId}_${bId}_${vista}`;
    return new ActionRowBuilder().addComponents(
        botonPagina(`${base}_${safePage - 1}`, "◀", safePage <= 0),
        botonPagina(`${base}_${safePage + 1}`, "▶", safePage >= maxPage),
        new ButtonBuilder()
            .setCustomId(`perfil_compararver_${ownerId}_${aId}_${bId}`)
            .setLabel("⚖️ Volver a la comparación")
            .setStyle(ButtonStyle.Secondary),
    );
}

function filaVolver(ownerId, aId, bId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_compararver_${ownerId}_${aId}_${bId}`)
            .setLabel("⚖️ Volver a la comparación")
            .setStyle(ButtonStyle.Secondary),
    );
}

function bloquesLista({ datos, vista, nombres, page, esViewer, mostrarProgreso }) {
    const activa = vista === "a" ? datos.soloA : datos.soloB;
    const nombreActivo = vista === "a" ? nombres.a : nombres.b;
    const { slice, safePage, maxPage } = paginaDe(activa, page);
    const bloques = [`### Solo tiene ${nombreActivo} (${activa.length})\nPágina ${safePage + 1}/${maxPage + 1}`];
    bloques.push(slice.length ? textoLista(slice, datos.porId, mostrarProgreso) : `No hay logros que solo tenga ${nombreActivo}.`);
    if (!esViewer) bloques.push("-# No eres ninguna de las dos personas: no se muestra tu progreso.");
    return { bloques, safePage, maxPage };
}

/** La pantalla 🏅 Logros que no comparten `aId` y `bId`, vista por `viewerId`, con la lista `lista` y su página. */
async function buildCompararLogros(guild, viewerId, aId, bId, lista = "a", page = 0) {
    const guildId = guild.id;
    const [na, nb] = await Promise.all([datosNombre(guild, aId), datosNombre(guild, bId)]);
    const nombres = { a: na.escapado, b: nb.escapado, aBoton: na.bruto, bBoton: nb.bruto };
    const vista = lista === "b" ? "b" : "a";
    const datos = diferencias(guildId, viewerId, aId, bId);
    const esA = String(viewerId) === String(aId);
    const esB = String(viewerId) === String(bId);
    const esViewer = esA || esB;
    const mostrarProgreso = (vista === "a" && esB) || (vista === "b" && esA);
    const vacio = !datos.soloA.length && !datos.soloB.length;

    if (vacio) {
        return pantalla({
            color: COLOR,
            titulo: "## 🏅 Logros que no comparten",
            bloques: ["✅ No hay diferencias: no hay logros que uno tenga y el otro no."],
            pie: "-# Respeta lo que cada persona haya ocultado.",
            filas: [filaVolver(viewerId, aId, bId)],
            usuarioId: aId,
        });
    }

    const { bloques, safePage, maxPage } = bloquesLista({ datos, vista, nombres, page, esViewer, mostrarProgreso });
    const filas = [filaVistas(viewerId, aId, bId, vista, nombres), filaPagina(viewerId, aId, bId, vista, safePage, maxPage)];
    return pantalla({
        color: COLOR,
        titulo: "## 🏅 Logros que no comparten",
        bloques,
        pie: "-# Respeta lo que cada persona haya ocultado.",
        filas,
        usuarioId: aId,
    });
}

module.exports = { buildCompararLogros, diferencias, PAGE_SIZE };
