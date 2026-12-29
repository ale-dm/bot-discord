// 🏅 Logros que no comparten dos perfiles (#994): desde ⚖️ Comparar, dos listas con páginas («solo tiene A» y
// «solo tiene B») y el progreso de quien mira en los que le faltan. Mismo criterio que 🏅 Logros y sin revelar
// logros de Plex ocultos ni secretos que quien mira no tenga (ni nombre, ni descripción, ni recuento).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, escapeMarkdown } = require("discord.js");
const achievements = require("../../systems/achievementsSystem");
const plexTrofeos = require("../../systems/plexTrofeos");
const { quitarMenciones } = require("../../panelSonidos/v2");
const { texto } = require("../v2Comun");
const { datosNombre } = require("./comparar");
const { pantalla } = require("./pantallaV2");
const { nombreDificultad, porcentajeProgreso } = require("./logrosVista");
const { conOrigen } = require("./perfilSecciones");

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

function bloqueLogro(item, progreso) {
    const dificultad = item.dificultad ? ` · ${nombreDificultad(item.dificultad)}` : "";
    const lineas = [`### ${limpio(item.name)} · ${item.category}${dificultad}`, `-# ${limpio(item.desc)}`];
    if (progreso) lineas.push(`-# ⏳ **Tu progreso:** ${porcentajeProgreso(progreso.progress, progreso.target)} %`);
    return lineas.join("\n");
}

function textoLista(slice, porId, mostrarProgreso) {
    return slice.map((item) => bloqueLogro(item, mostrarProgreso ? progresoDe(porId, item) : null)).join("\n\n");
}

function botonPagina(customId, label, disabled) {
    return new ButtonBuilder().setCustomId(customId).setLabel(label).setStyle(ButtonStyle.Secondary).setDisabled(disabled);
}

function filaVistas(ownerId, aId, bId, vista, nombres, origen = null) {
    const boton = (valor, textoBoton, activa) =>
        new ButtonBuilder()
            .setCustomId(conOrigen(`perfil_clogros_${ownerId}_${aId}_${bId}_${valor}_0_tab`, origen))
            .setLabel(`Solo tiene ${nombreCorto(textoBoton)}`)
            .setStyle(activa ? ButtonStyle.Primary : ButtonStyle.Secondary);
    return new ActionRowBuilder().addComponents(boton("a", nombres.aBoton, vista === "a"), boton("b", nombres.bBoton, vista === "b"));
}

function botonVolverComparacion(ownerId, aId, bId, origen = null) {
    return new ButtonBuilder()
        .setCustomId(conOrigen(`perfil_compararver_${ownerId}_${aId}_${bId}`, origen))
        .setLabel("⚖️ Volver a la comparación")
        .setStyle(ButtonStyle.Secondary);
}

function filaPagina(ownerId, aId, bId, vista, safePage, maxPage, origen = null) {
    const base = `perfil_clogros_${ownerId}_${aId}_${bId}_${vista}`;
    return new ActionRowBuilder().addComponents(
        botonPagina(conOrigen(`${base}_${safePage - 1}`, origen), "◀", safePage <= 0),
        botonPagina(conOrigen(`${base}_${safePage + 1}`, origen), "▶", safePage >= maxPage),
        botonVolverComparacion(ownerId, aId, bId, origen),
    );
}

function filaVolver(ownerId, aId, bId, origen = null) {
    return new ActionRowBuilder().addComponents(botonVolverComparacion(ownerId, aId, bId, origen));
}

function elementosLista({ datos, vista, nombres, page, esViewer, mostrarProgreso }) {
    const activa = vista === "a" ? datos.soloA : datos.soloB;
    const nombreActivo = vista === "a" ? nombres.a : nombres.b;
    const { slice, safePage, maxPage } = paginaDe(activa, page);
    const cabecera = texto(`### Solo tiene ${nombreActivo} (${activa.length})\n-# Página ${safePage + 1}/${maxPage + 1}`);
    const lista = texto(slice.length ? textoLista(slice, datos.porId, mostrarProgreso) : `No hay logros que solo tenga ${nombreActivo}.`);
    const notas = [];
    if (!esViewer) notas.push("No eres ninguna de las dos personas: no se muestra tu progreso.");
    notas.push("Respeta lo que cada persona haya ocultado.");
    return { elementos: [cabecera, lista, texto(notas.map((nota) => `-# ${nota}`).join("\n"))], safePage, maxPage };
}

/** La pantalla 🏅 Logros que no comparten `aId` y `bId`, vista por `viewerId`, con la lista `lista` y su página. */
async function buildCompararLogros(guild, viewerId, aId, bId, lista = "a", page = 0, { origen = null } = {}) {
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
            elementos: [
                texto("✅ No hay diferencias: no hay logros que uno tenga y el otro no."),
                texto("-# Respeta lo que cada persona haya ocultado."),
            ],
            filas: [filaVolver(viewerId, aId, bId, origen)],
            usuarioId: aId,
        });
    }

    const { elementos, safePage, maxPage } = elementosLista({ datos, vista, nombres, page, esViewer, mostrarProgreso });
    const filas = [
        filaVistas(viewerId, aId, bId, vista, nombres, origen),
        filaPagina(viewerId, aId, bId, vista, safePage, maxPage, origen),
    ];
    return pantalla({
        color: COLOR,
        titulo: "## 🏅 Logros que no comparten",
        elementos,
        filas,
        usuarioId: aId,
    });
}

module.exports = { buildCompararLogros, diferencias, PAGE_SIZE };
