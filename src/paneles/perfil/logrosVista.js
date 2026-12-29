// Piezas visuales de 🏅 Logros (#1258): el resumen, el bloque de dificultad de Plex, una línea por logro y los
// botones. Lo que pinta la imagen (medallas, estado y progreso) solo se escribe cuando no hay imagen.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const plexIdiomas = require("../../systems/plexIdiomas");
const { texto } = require("../v2Comun");
const { bloque } = require("./secciones");

const EXPLICACION =
    "Los premios de los logros se cobran solos al conseguirlos en tu efectivo. La **rareza** es el porcentaje de " +
    "miembros con actividad que lo tiene (en 🍿 Plex, de los vinculados a Plex). **👁️ Ver secretos** enseña " +
    "los secretos que aún no tienes; sin eso quedan tapados. **🍿 Ocultar mis logros de Plex** hace que los " +
    "demás no los vean ni se anuncien. Lo marcado con 📼 viene de la importación y dio menos monedas.";

const IMPOSIBLES = "nadie lo tiene todavía";

/** El nombre de la dificultad sin emoji, como en la muestra aprobada (#1258). */
function nombreDificultad(d) {
    return plexIdiomas.DIFICULTADES[d]?.nombre || "";
}

/** La rareza corta de la fila: «solo el 9 %» o «nadie lo tiene todavía». */
function rarezaLogro(pct) {
    return pct ? `solo el ${pct} %` : IMPOSIBLES;
}

/** La fecha de un logro conseguido en ms (para ordenar y enseñar), o -Infinity si no tiene una válida. */
function fechaMs(valor) {
    const n = Number(valor);
    return valor != null && Number.isFinite(n) ? n : -Infinity;
}

/** La fecha de un logro conseguido en español (DD/MM/AAAA, hora de Madrid), o «sin fecha» si no tiene una válida. */
function fechaLogro(valor) {
    const ms = fechaMs(valor);
    if (!Number.isFinite(ms)) return "sin fecha";
    return new Date(ms).toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" });
}

/** La marca de un logro desbloqueado en la importación de Plex (excepto con el 100 %). */
function marcaImportado(a, pctImportacion) {
    return a.completed && a.importado && pctImportacion < 100 ? ` · 📼 importación ${pctImportacion} %` : "";
}

function porcentajeProgreso(progress, target) {
    const t = Number(target) || 0;
    if (!(t > 0)) return 0;
    return Math.floor(Math.max(0, Math.min(1, (Number(progress) || 0) / t)) * 100);
}

/** Una línea por logro de la página: nombre, descripción, categoría, rareza e importación (sin barras).
 * En «recientes», con la fecha en que se consiguió; sin imagen, también estado y progreso. */
function lineaLogro(a, { includeHidden, pctImportacion, porcentajes, filtro, mostrarProgreso }) {
    if (a.hidden && !a.completed && !includeHidden) return "-# ❓ **Logro secreto**";
    const categoria = `${a.category}${a.dificultad ? ` · ${nombreDificultad(a.dificultad)}` : ""}`;
    const rareza = rarezaLogro(porcentajes.get(a.id));
    const fecha = filtro === "recientes" ? ` · 📅 ${fechaLogro(a.completedAt)}` : "";
    const importado = marcaImportado(a, pctImportacion);
    const estado = mostrarProgreso ? (a.completed ? "✅ " : "⏳ ") : "";
    const avance = mostrarProgreso && !a.completed ? ` · ${porcentajeProgreso(a.progress, a.target)} %` : "";
    return `-# ${estado}**${a.name}** · ${a.desc} · ${categoria} · ${rareza}${fecha}${importado}${avance}`;
}

function lineasLogros(slice, opciones) {
    return slice.map((a) => lineaLogro(a, opciones)).join("\n");
}

/** `Cobrados N · Página x/y`; sin imagen (o sin logros que dibujar), añade «Completados N/M (P%)». */
function elementoResumen(summary, safePage, maxPage, conImagen) {
    const partes = [];
    if (!conImagen) partes.push(`**Completados** ${summary.completed}/${summary.total} (${summary.completionPct}%)`);
    partes.push(`Cobrados **${summary.claimed}**`);
    partes.push(`Página ${safePage + 1}/${maxPage + 1}`);
    return texto(`-# ${partes.join(" · ")}`);
}

/** Bloque `### 🍿 Plex por dificultad` (solo con 🍿 Plex elegido), o null si no hay ninguno. */
function bloquePlexDificultad(todos, mostrar) {
    const plexPorDificultad = mostrar ? todos.filter((a) => a.category === "plex" && a.dificultad && (!a.hidden || a.completed)) : [];
    if (!plexPorDificultad.length) return null;
    const resumen = Object.keys(plexIdiomas.DIFICULTADES)
        .map((d) => {
            const deEsta = plexPorDificultad.filter((a) => a.dificultad === d);
            return `${nombreDificultad(d)}: **${deEsta.filter((a) => a.completed).length}**/${deEsta.length}`;
        })
        .join(" · ");
    return bloque("🍿 Plex por dificultad", resumen);
}

/** Botones de la lista: página anterior y siguiente, ver u ocultar secretos e ir a una página (#665). */
function filaPaginaLogros(ownerId, targetId, { safePage, maxPage, includeHidden, filtro, sufijo }) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_logros_${ownerId}_${targetId}_${safePage - 1}_${includeHidden ? 1 : 0}${sufijo}`)
            .setLabel("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(safePage <= 0),
        new ButtonBuilder()
            .setCustomId(`perfil_logros_${ownerId}_${targetId}_${safePage + 1}_${includeHidden ? 1 : 0}${sufijo}`)
            .setLabel("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(safePage >= maxPage),
        new ButtonBuilder()
            .setCustomId(`perfil_logros_${ownerId}_${targetId}_0_${includeHidden ? 0 : 1}${sufijo}`)
            .setLabel(includeHidden ? "🙈 Ocultar secretos" : "👁️ Ver secretos")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`perfil_logrospagina_${ownerId}_${targetId}_${includeHidden ? 1 : 0}${sufijo}`)
            .setLabel("🔢 Ir a página")
            .setStyle(ButtonStyle.Secondary),
    );
}

/** El botón de ocultar o enseñar los logros de Plex a los demás (solo lo ves tú, con la cuenta de Plex vinculada). */
function botonPlexOculto(ownerId, targetId, plexOculto) {
    return new ButtonBuilder()
        .setCustomId(`perfil_plexoculto_${ownerId}_${targetId}_${plexOculto ? 0 : 1}`)
        .setLabel(plexOculto ? "🍿 Enseñar mis logros de Plex" : "🍿 Ocultar mis logros de Plex")
        .setStyle(ButtonStyle.Secondary);
}

/** Fila de los botones de acción: 🍿 Ocultar/Enseñar (si toca) y ℹ️ (privado). */
function filaAccionesLogros(ownerId, targetId, plexOculto) {
    const fila = new ActionRowBuilder();
    if (plexOculto !== null) fila.addComponents(botonPlexOculto(ownerId, targetId, plexOculto));
    fila.addComponents(
        new ButtonBuilder().setCustomId(`perfil_logrosinfo_${ownerId}_${targetId}`).setLabel("ℹ️").setStyle(ButtonStyle.Secondary),
    );
    return fila;
}

module.exports = {
    EXPLICACION,
    nombreDificultad,
    rarezaLogro,
    fechaMs,
    fechaLogro,
    marcaImportado,
    porcentajeProgreso,
    lineaLogro,
    lineasLogros,
    elementoResumen,
    bloquePlexDificultad,
    filaPaginaLogros,
    botonPlexOculto,
    filaAccionesLogros,
};
