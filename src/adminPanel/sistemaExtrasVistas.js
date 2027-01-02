// 🩺 Vistas V2 de /paneladmin → Sistema para 💾 copias de seguridad (#417), 🕒 tareas programadas (#420, #421) y
// ✉️ mensajes programados (#424), en filas (#1366). Conserva ids, datos, reglas y auditoría; los manejadores viven en
// sistemaExtras.js.
const { escapeMarkdown, ButtonStyle } = require("discord.js");
const backups = require("../systems/backups");
const programados = require("../systems/mensajesProgramados");
const tareas = require("../core/tareasRegistro");
const { quitarMenciones } = require("../panelSonidos/v2");
const {
    COLOR_EXITO,
    COLOR_AVISO,
    COLOR_ERROR,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");

const VOLVER = "paneladmin_sis_home";
const ID_COPIAS = "paneladmin_sis_copias";
const ID_COPIA_HACER = "paneladmin_sis_copia_hacer";
const ID_COPIA_CONFIRMAR = "paneladmin_sis_copia_confirmar";
const ID_TAREAS = "paneladmin_sis_tareas";
const PAGINAS_TAREAS = "paneladmin_sis_tareas_p";
const PREFIJO_TAREA_SEL = "paneladmin_sis_tarea_sel_";
const ID_MSGS = "paneladmin_sis_msgs";
const PAGINAS_MSGS = "paneladmin_sis_msgs_p";
const PREFIJO_MSGS_CANCELAR = "paneladmin_sis_msgs_cancelar_";
const PREFIJO_MSGS_CANCELAR_OK = "paneladmin_sis_msgs_cancelar_ok_";
const MAX_FILAS = 6;
const PRESUPUESTO = 3000;
const ETIQUETA_LANZAR = "Lanzar ▸";
const ETIQUETA_CANCELAR = "🗑️ Cancelar";
const UNA_VEZ = /semanal|wrapped|cumplea|domingo|destacado|liga|pase|resumen/i; // solo envían lo que toca en su periodo
const CON_DM = /aviso|racha|préstamo|recordatorio|felicit|resumen|clasificación/i;
const SUFIJO_TAREAS = "Elige una para lanzarla ahora, como si fuera su hora.";
const SUFIJO_MENSAJES =
    "Salen con un margen de 5 minutos; si el bot estaba apagado, salen al arrancar. El texto se borra al enviarse o cancelarse.";

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;
const gremioDe = (interaction) => interaction.guild?.name || "";
const nombreLimpio = (valor, max = 40) => {
    const limpio = escapeMarkdown(quitarMenciones(String(valor ?? "")));
    return limpio.length > max ? `${limpio.slice(0, max - 1)}…` : limpio;
};

// ─── 💾 Copias de seguridad ──────────────────────────────────────────────────────────────────────

function resultadoCopia({ titulo, detalle, color = COLOR_EXITO, gremio = "" }) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId: ID_COPIAS, volverEtiqueta: "◀ Copias", gremio });
}

/** Confirmación V2 de sustituir la copia de hoy. */
function buildConfirmarCopia(gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Sustituir la copia de hoy?",
        detalle: "Ya existe la copia de hoy: hacer otra la sustituye.",
        confirmarId: ID_COPIA_CONFIRMAR,
        confirmarEtiqueta: "✅ Sustituir la de hoy",
        cancelarId: ID_COPIAS,
        cancelarEtiqueta: "❌ Cancelar",
        volverId: VOLVER,
        volverEtiqueta: "◀ Sistema",
        color: COLOR_AVISO,
        gremio,
    });
}

function buildCopias(aviso = "", confirmar = false, { gremio = "" } = {}) {
    if (confirmar) return buildConfirmarCopia(gremio);
    const lista = backups.listarBackups().reverse();
    const hoy = backups.hayCopiaDeHoy();
    const bloques = [
        aviso,
        hoy ? "✅ La copia de hoy **ya existe**." : "⚠️ La copia de hoy **todavía no existe**.",
        `Se conservan las últimas **${backups.BACKUP_KEEP}**, con los audios de /sonidos. La automática se hace cada día a las 04:30 y, ` +
            "si el bot estaba apagado, al arrancar.",
        lista.length ? null : "Todavía no hay ninguna copia.",
    ].filter(Boolean);
    const accion = fila({
        titulo: "💾 Hacer copia ahora",
        resumen: hoy ? "La copia de hoy ya existe: hacer otra la sustituye." : "La copia de hoy todavía no existe.",
        boton: boton(ID_COPIA_HACER, "💾 Hacer copia ahora", ButtonStyle.Primary),
    });
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## 💾 Copias de seguridad",
        tituloDibujo: "COPIAS DE SEGURIDAD",
        detalle: "Estado de las copias y copia manual",
        gremio,
        color: hoy ? COLOR_EXITO : COLOR_AVISO,
        bloques,
        elementos: [...lista.map((b) => fila({ titulo: `💾 \`${b.fichero}\` · ${kb(b.bytes)}` })), accion],
        filas: [filaBotones(boton(ID_COPIAS, "🔄 Refrescar", ButtonStyle.Primary), boton(VOLVER, "◀ Sistema", ButtonStyle.Secondary))],
    });
}

// ─── 🕒 Tareas programadas ───────────────────────────────────────────────────────────────────────

function datosTarea(t) {
    const siguiente = t.siguiente ? ` · próxima <t:${Math.floor(t.siguiente / 1000)}:R>` : "";
    if (t.enCurso) return { titulo: `⏳ ${t.nombre}`, resumen: `en curso${siguiente}` };
    if (!t.ultima) return { titulo: `⚪ ${t.nombre}`, resumen: `sin ejecutar${siguiente}` };
    const { inicio, ms, ok, error } = t.ultima;
    const cuando = `<t:${Math.floor(inicio / 1000)}:R> · ${ms} ms`;
    const fallo = ok ? "" : ` · ${String(error).slice(0, 60)}`;
    return { titulo: `${ok ? "✅" : "❌"} ${t.nombre}`, resumen: `${cuando}${fallo}${siguiente}` };
}

const filaTarea = (t) =>
    fila({
        ...datosTarea(t),
        boton: boton(`${PREFIJO_TAREA_SEL}${t.indice}`, ETIQUETA_LANZAR, ButtonStyle.Secondary),
    });

function buildTareas(pagina = 0, aviso = "", { gremio = "" } = {}) {
    const lista = tareas.listar();
    const presupuesto = Math.max(500, PRESUPUESTO - (aviso ? aviso.length + 2 : 0) - SUFIJO_TAREAS.length - 60);
    const pag = paginarFilasAdmin(lista, pagina, {
        tamano: MAX_FILAS,
        presupuesto,
        textoDe: (t) => textoFilaAdmin(datosTarea(t)).length + ETIQUETA_LANZAR.length + 1,
    });
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_TAREAS, pag);
    if (paginas) filas.push(paginas);
    filas.push(
        filaBotones(
            boton(ID_TAREAS, "🔄 Refrescar", ButtonStyle.Primary),
            boton("paneladmin_sis_tareas_csv", "📄 Exportar", ButtonStyle.Secondary),
            boton(VOLVER, "◀ Sistema", ButtonStyle.Secondary),
        ),
    );
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## 🕒 Tareas programadas",
        tituloDibujo: "TAREAS PROGRAMADAS",
        detalle: "Última ejecución y lanzarlas a mano",
        gremio,
        color: 0x3498db,
        bloques: [aviso, lista.length ? null : "No hay tareas programadas.", SUFIJO_TAREAS].filter(Boolean),
        elementos: pag.items.map(filaTarea),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

function buildConfirmarTarea(t, { gremio = "" } = {}) {
    const avisos = [
        UNA_VEZ.test(t.nombre) ? "Solo envía lo que toca en su periodo: si ya salió, no se repetirá." : null,
        CON_DM.test(t.nombre) ? "Puede mandar DMs a usuarios." : null,
    ].filter(Boolean);
    return pantallaConfirmacionAdmin({
        titulo: "🕒 ¿Lanzar esta tarea ahora?",
        detalle: `**${t.nombre}**${avisos.length ? `\n${avisos.join("\n")}` : ""}`,
        confirmarId: `paneladmin_sis_tarea_ok_${t.indice}`,
        confirmarEtiqueta: "▶️ Lanzar",
        cancelarId: ID_TAREAS,
        cancelarEtiqueta: "Cancelar",
        volverId: null,
        color: COLOR_AVISO,
        gremio,
    });
}

function resultadoTarea({ titulo, detalle, color = COLOR_EXITO, gremio = "" }) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId: ID_TAREAS, volverEtiqueta: "◀ Tareas", gremio });
}

const tareaNoExiste = (gremio = "") =>
    resultadoTarea({
        titulo: "❌ Esa tarea ya no existe",
        detalle: "Vuelve a Tareas para ver la lista actual.",
        color: COLOR_ERROR,
        gremio,
    });

// ─── ✉️ Mensajes programados ─────────────────────────────────────────────────────────────────────

function datosMensaje(m) {
    const nombre = m.destinoNombre ? `${nombreLimpio(m.destinoNombre)} · ` : "";
    return {
        titulo: `✉️ **#${m.id}** → <@${m.destinoId}>`,
        resumen: `${nombre}<t:${Math.floor(m.enviarEn / 1000)}:F> · ${m.caracteres} caracteres`,
    };
}

const filaMensaje = (m) =>
    fila({
        ...datosMensaje(m),
        boton: boton(`${PREFIJO_MSGS_CANCELAR}${m.id}`, ETIQUETA_CANCELAR, ButtonStyle.Danger),
    });

function buildMensajes(guildId, aviso = "", pagina = 0, { gremio = "" } = {}) {
    const lista = programados.listarPendientes(guildId);
    const presupuesto = Math.max(500, PRESUPUESTO - (aviso ? aviso.length + 2 : 0) - SUFIJO_MENSAJES.length - 60);
    const pag = paginarFilasAdmin(lista, pagina, {
        tamano: MAX_FILAS,
        presupuesto,
        textoDe: (m) => textoFilaAdmin(datosMensaje(m)).length + ETIQUETA_CANCELAR.length + 1,
    });
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_MSGS, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton(ID_MSGS, "🔄 Refrescar", ButtonStyle.Primary), boton(VOLVER, "◀ Sistema", ButtonStyle.Secondary)));
    const vacio = "No hay ningún mensaje pendiente. Se programan con `/mensaje usuario:… cuando:DD/MM/AAAA HH:MM`.";
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## ✉️ Mensajes programados",
        tituloDibujo: "MENSAJES PROGRAMADOS",
        detalle: "DMs que saldrán a su hora",
        gremio,
        color: 0x9b59b6,
        bloques: [aviso, lista.length ? null : vacio, SUFIJO_MENSAJES].filter(Boolean),
        elementos: pag.items.map(filaMensaje),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

function resultadoMensajeNoPendiente(gremio = "") {
    return pantallaResultadoAdmin({
        titulo: "❌ Ese mensaje ya no está pendiente",
        detalle: "Ese mensaje ya había salido o se canceló.",
        color: COLOR_ERROR,
        volverId: ID_MSGS,
        volverEtiqueta: "◀ Mensajes",
        gremio,
    });
}

/** Confirmación V2 de cancelar un mensaje: destinatario, hora y caracteres, nunca el texto. */
function buildConfirmarCancelarMensaje(m, { gremio = "" } = {}) {
    const nombre = m.destinoNombre ? ` (${nombreLimpio(m.destinoNombre)})` : "";
    const detalle = [
        `**Destinatario:** <@${m.destinoId}>${nombre}`,
        `**Hora:** <t:${Math.floor(m.enviarEn / 1000)}:F>`,
        `**Caracteres:** ${m.caracteres}`,
    ].join("\n");
    return pantallaConfirmacionAdmin({
        titulo: `¿Cancelar el mensaje #${m.id}?`,
        detalle,
        confirmarId: `${PREFIJO_MSGS_CANCELAR_OK}${m.id}`,
        confirmarEtiqueta: "🗑️ Sí, cancelar",
        cancelarId: ID_MSGS,
        cancelarEtiqueta: "↩️ No, volver",
        volverId: null,
        color: COLOR_AVISO,
        gremio,
    });
}

module.exports = {
    VOLVER,
    ID_COPIAS,
    ID_COPIA_HACER,
    ID_COPIA_CONFIRMAR,
    ID_TAREAS,
    PAGINAS_TAREAS,
    PREFIJO_TAREA_SEL,
    ID_MSGS,
    PAGINAS_MSGS,
    PREFIJO_MSGS_CANCELAR,
    PREFIJO_MSGS_CANCELAR_OK,
    kb,
    gremioDe,
    resultadoCopia,
    buildConfirmarCopia,
    buildCopias,
    buildTareas,
    buildConfirmarTarea,
    resultadoTarea,
    tareaNoExiste,
    buildMensajes,
    resultadoMensajeNoPendiente,
    buildConfirmarCancelarMensaje,
};
