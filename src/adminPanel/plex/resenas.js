// ⭐ Reseñas de Plex en /paneladmin → 🎬 Plex (#571, presentación V2 en #1363): activar los avisos por DM, el tope
// diario, el mínimo de votos de los rankings, el canal del feed de reseñas (#573) y borrar una reseña (también una
// oculta) con confirmación y auditoría. Las vistas V2 están en resenasVista.js.
const crypto = require("crypto");
const plexResenas = require("../../systems/plexResenas");
const pedidos = require("../../systems/plexResenas/pedidos");
const guildSettings = require("../../systems/guildSettings");
const adminAudit = require("../../systems/adminAudit");
const { simpleModal, modalConCampos } = require("../common");
const { paginaDeListaPorTexto } = require("../../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario } = require("../pantallaAdmin");
const {
    PREFIJO,
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    etiquetaOpcion,
    descripcionOpcion,
    buildResenasAdmin,
    buildSelectorResena,
    buildConfirmarResena,
    buildResultadoResenas,
} = require("./resenasVista");

const TTL_MS = 15 * 60 * 1000;
const MAX_OPCIONES = 25;
const RANGO = { diaria: { min: 1, max: 20 }, votos: { min: 1, max: 20 } };

// Lo que espera una confirmación (o una elección de la lista): token → objetivo. El customId solo lleva el token, que cabe
// siempre en los 100 caracteres de Discord aunque el título sea largo.
const pendientes = new Map();
// Búsquedas de reseñas de un título para paginar la lista (el customId solo lleva su clave corta y la página).
const busquedas = new Map();

function guardarPendiente(objetivo) {
    const ahora = Date.now();
    for (const [token, p] of pendientes) if (p.expira < ahora) pendientes.delete(token);
    const token = crypto.randomBytes(6).toString("hex");
    pendientes.set(token, { ...objetivo, expira: ahora + TTL_MS });
    return token;
}

function pendiente(token) {
    const p = pendientes.get(token);
    return p && p.expira >= Date.now() ? p : null;
}

function guardarBusqueda(guildId, titulo, anio) {
    const ahora = Date.now();
    for (const [qid, b] of busquedas) if (b.expira < ahora) busquedas.delete(qid);
    const qid = crypto.randomBytes(4).toString("hex");
    busquedas.set(qid, { guildId, titulo, anio, expira: ahora + TTL_MS });
    return qid;
}

function busqueda(qid) {
    const b = busquedas.get(qid);
    return b && b.expira >= Date.now() ? b : null;
}

async function alternarAvisos(interaction, guildId) {
    const antes = Boolean(guildSettings.getSettings(guildId).plex.resenas_activo);
    const ahora = !antes;
    guildSettings.setSetting(guildId, "plex.resenas_activo", ahora);
    const details = { antes, ahora };
    if (ahora) {
        const desde = Math.floor(Date.now() / 1000);
        guildSettings.setSetting(guildId, "plex.resenas_desde", desde);
        details.desde = desde;
    }
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "plex.resenas.activo", details });
    await responderPantallaAdmin(interaction, () => buildResenasAdmin(guildId, { gremio: interaction.guild?.name || "" }), {
        edicion: true,
    });
    return true;
}

async function cambiarCanal(interaction, canalId) {
    const guildId = interaction.guildId;
    const antes = guildSettings.getSettings(guildId).plex.resenas_canal || null;
    guildSettings.setSetting(guildId, "plex.resenas_canal", canalId);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "plex.resenas.canal",
        details: { antes, ahora: canalId || null },
    });
    await responderPantallaAdmin(interaction, () => buildResenasAdmin(guildId, { gremio: interaction.guild?.name || "" }), {
        edicion: true,
    });
    return true;
}

function modalLimite(clave, titulo, etiqueta, rango, actual) {
    return simpleModal(`${PREFIJO}_${clave}_modal`, titulo, [
        { id: "cantidad", label: `${etiqueta} (${rango.min} a ${rango.max})`, maxLength: 3, value: String(actual) },
    ]);
}

async function guardarLimite(interaction, { clave, ajuste, nombre, rango }) {
    const guildId = interaction.guildId;
    const gremio = interaction.guild?.name || "";
    const texto = interaction.fields.getTextInputValue("cantidad").trim();
    const valor = Number(texto);
    if (!/^\d+$/.test(texto) || valor < rango.min || valor > rango.max) {
        await responderFormulario(interaction, () =>
            buildResultadoResenas({
                titulo: `❌ ${nombre}: un número entero de ${rango.min} a ${rango.max}.`,
                color: COLOR_ERROR,
                gremio,
            }),
        );
        return true;
    }
    const antes = Number(guildSettings.getSettings(guildId).plex[ajuste]) || null;
    guildSettings.setSetting(guildId, `plex.${ajuste}`, valor);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: `plex.resenas.${clave}`,
        details: { antes, ahora: valor },
    });
    await responderFormulario(interaction, () =>
        buildResultadoResenas({ titulo: `✅ ${nombre}: **${valor}**.`, color: COLOR_EXITO, gremio }),
    );
    return true;
}

/** El nombre con el que se ve a quien escribió la reseña en la lista de la moderación. */
function autorDe(interaction, userId) {
    return interaction.guild?.members?.cache?.get(userId)?.displayName || `ID ${userId}`;
}

function opcionesPagina(interaction, guildId, titulo, anio, pagina) {
    const filas = plexResenas.todasDelTitulo(guildId, titulo, anio);
    const entradas = filas.map((r) => {
        const autor = autorDe(interaction, r.userId);
        return { r, autor, label: etiquetaOpcion(autor, r), description: descripcionOpcion(r) };
    });
    const pag = paginaDeListaPorTexto(entradas, pagina, {
        tamano: MAX_OPCIONES,
        presupuesto: 2600,
        costeDe: (e) => e.label.length + e.description.length + 2,
    });
    const opciones = pag.items.map((e) => ({
        label: e.label,
        description: e.description,
        value: guardarPendiente({ guildId, userId: e.r.userId, clave: e.r.clave, titulo: e.r.titulo, anio: e.r.anio, autor: e.autor }),
    }));
    return { pag, opciones };
}

const pantallaSelector = (interaction, guildId, titulo, anio, qid, pagina) => {
    const { pag, opciones } = opcionesPagina(interaction, guildId, titulo, anio, pagina);
    return buildSelectorResena({ titulo, pag, qid, opciones, gremio: interaction.guild?.name || "" });
};

/** Busca las reseñas de un título (con año si se da, también las ocultas) y deja elegir una, por páginas de 25. */
async function buscarParaBorrar(interaction) {
    const guildId = interaction.guildId;
    const gremio = interaction.guild?.name || "";
    const titulo = interaction.fields.getTextInputValue("titulo").trim();
    const anioTexto = interaction.fields.getTextInputValue("anio").trim();
    if (anioTexto && !/^\d{4}$/.test(anioTexto)) {
        await responderFormulario(interaction, () =>
            buildResultadoResenas({
                titulo: "❌ El año tiene que ser de cuatro cifras, o déjalo vacío.",
                color: COLOR_ERROR,
                gremio,
            }),
        );
        return true;
    }
    const anio = anioTexto ? Number(anioTexto) : null;
    if (!plexResenas.todasDelTitulo(guildId, titulo, anio).length) {
        await responderFormulario(interaction, () =>
            buildResultadoResenas({ titulo: `No hay reseñas de «${titulo}» en el servidor.`, color: COLOR_AVISO, gremio }),
        );
        return true;
    }
    const qid = guardarBusqueda(guildId, titulo, anio);
    await responderFormulario(interaction, () => pantallaSelector(interaction, guildId, titulo, anio, qid, 0));
    return true;
}

/** Muestra la reseña elegida y pide confirmación; el token viaja en los botones. */
async function elegirParaBorrar(interaction, token) {
    const gremio = interaction.guild?.name || "";
    const p = pendiente(token);
    if (!p || p.guildId !== interaction.guildId) {
        await responderPantallaAdmin(
            interaction,
            () =>
                buildResultadoResenas({
                    titulo: "Esa elección ha caducado. Vuelve a empezar desde ⭐ Reseñas.",
                    color: COLOR_AVISO,
                    gremio,
                }),
            { edicion: true },
        );
        return true;
    }
    const r = plexResenas.todasDelTitulo(p.guildId, p.titulo, p.anio).find((f) => f.userId === p.userId && f.clave === p.clave);
    if (!r) {
        await responderPantallaAdmin(
            interaction,
            () => buildResultadoResenas({ titulo: "Esa reseña ya no existe.", color: COLOR_AVISO, gremio }),
            { edicion: true },
        );
        return true;
    }
    await responderPantallaAdmin(
        interaction,
        () => buildConfirmarResena({ autor: p.autor, r, token, gremio: interaction.guild?.name || "" }),
        { edicion: true },
    );
    return true;
}

/** Borra la reseña elegida y lo deja en la auditoría. El token solo vale una vez. */
async function confirmarBorrado(interaction, token) {
    const gremio = interaction.guild?.name || "";
    const p = pendiente(token);
    pendientes.delete(token);
    if (!p || p.guildId !== interaction.guildId) {
        await responderPantallaAdmin(
            interaction,
            () => buildResultadoResenas({ titulo: "Esa confirmación ha caducado.", color: COLOR_AVISO, gremio }),
            { edicion: true },
        );
        return true;
    }
    const borrada = plexResenas.borrar(p.guildId, p.userId, p.clave);
    if (borrada) {
        adminAudit.logAdminAction({
            guildId: p.guildId,
            actorId: interaction.user.id,
            action: "plex.resena_borrar",
            details: { clave: p.clave, autorId: p.userId, titulo: p.titulo },
        });
    }
    await responderPantallaAdmin(
        interaction,
        () =>
            buildResultadoResenas({
                titulo: borrada ? "🗑️ Reseña borrada." : "No queda nada que borrar.",
                color: borrada ? COLOR_EXITO : COLOR_AVISO,
                gremio,
            }),
        { edicion: true },
    );
    return true;
}

async function paginaSelector(interaction, qid, pagina) {
    const b = busqueda(qid);
    const gremio = interaction.guild?.name || "";
    if (!b || b.guildId !== interaction.guildId) {
        await responderPantallaAdmin(
            interaction,
            () =>
                buildResultadoResenas({
                    titulo: "Esa búsqueda ha caducado. Vuelve a empezar desde ⭐ Reseñas.",
                    color: COLOR_AVISO,
                    gremio,
                }),
            { edicion: true },
        );
        return true;
    }
    await responderPantallaAdmin(interaction, () => pantallaSelector(interaction, b.guildId, b.titulo, b.anio, qid, pagina), {
        edicion: true,
    });
    return true;
}

async function cancelarBorrado(interaction) {
    await responderPantallaAdmin(
        interaction,
        () => buildResultadoResenas({ titulo: "Cancelado.", color: COLOR_NEUTRO, gremio: interaction.guild?.name || "" }),
        { edicion: true },
    );
    return true;
}

/** Botones de ⭐ Reseñas. Devuelve false si el botón no es suyo. */
async function handleResenasButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    if (id === PREFIJO) {
        await responderPantallaAdmin(interaction, () => buildResenasAdmin(guildId, { gremio: interaction.guild?.name || "" }), {
            edicion: true,
        });
        return true;
    }
    if (id === `${PREFIJO}_toggle`) return alternarAvisos(interaction, guildId);
    if (id === `${PREFIJO}_max_dia`) {
        const actual = guildSettings.getSettings(guildId).plex.resenas_max_dia || pedidos.MAX_DIA;
        await interaction.showModal(modalLimite("max_dia", "Tope diario de reseñas", "Avisos por persona y día", RANGO.diaria, actual));
        return true;
    }
    if (id === `${PREFIJO}_min_votos`) {
        const actual = guildSettings.getSettings(guildId).plex.resenas_min_votos || 3;
        await interaction.showModal(modalLimite("min_votos", "Mínimo de votos", "Reseñas para salir en los rankings", RANGO.votos, actual));
        return true;
    }
    if (id === `${PREFIJO}_borrar`) {
        await interaction.showModal(
            modalConCampos(`${PREFIJO}_borrar_modal`, "Borrar una reseña", [
                { id: "titulo", label: "Título", maxLength: 100 },
                { id: "anio", label: "Año (si hay varios con ese nombre)", required: false, maxLength: 4 },
            ]),
        );
        return true;
    }
    if (id === `${PREFIJO}_canal_quitar`) return cambiarCanal(interaction, "");
    if (id.startsWith(`${PREFIJO}_si_`)) return confirmarBorrado(interaction, id.slice(`${PREFIJO}_si_`.length));
    if (id === `${PREFIJO}_no`) return cancelarBorrado(interaction);
    const pag = new RegExp(`^${PREFIJO}_pickp_([0-9a-f]+)_(\\d+)$`).exec(id);
    if (pag) return paginaSelector(interaction, pag[1], Number(pag[2]));
    return false;
}

/** Modales de ⭐ Reseñas. */
async function handleResenasModal(interaction) {
    const id = interaction.customId;
    if (id === `${PREFIJO}_max_dia_modal`) {
        return guardarLimite(interaction, { clave: "max_dia", ajuste: "resenas_max_dia", nombre: "Tope diario", rango: RANGO.diaria });
    }
    if (id === `${PREFIJO}_min_votos_modal`) {
        return guardarLimite(interaction, {
            clave: "min_votos",
            ajuste: "resenas_min_votos",
            nombre: "Mínimo de votos",
            rango: RANGO.votos,
        });
    }
    if (id === `${PREFIJO}_borrar_modal`) return buscarParaBorrar(interaction);
    return false;
}

/** El selector de la lista de reseñas a borrar. */
async function handleResenasPick(interaction) {
    if (interaction.customId !== `${PREFIJO}_pick`) return false;
    return elegirParaBorrar(interaction, interaction.values[0]);
}

/** El selector de canal del feed (#573). */
async function handleResenasCanal(interaction) {
    if (interaction.customId !== `${PREFIJO}_canal_select`) return false;
    const canalId = interaction.values?.[0];
    if (!canalId) return false;
    return cambiarCanal(interaction, String(canalId));
}

module.exports = {
    PREFIJO,
    buildResenasAdmin,
    handleResenasButton,
    handleResenasModal,
    handleResenasPick,
    handleResenasCanal,
};
