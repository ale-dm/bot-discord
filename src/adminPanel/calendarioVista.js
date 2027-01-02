// 📅 Vistas V2 de Calendario (#1358): recordatorios y competiciones en una fila de ajustes con su botón, y los eventos
// propios en filas paginadas con su botón de borrar (con confirmación y vuelta a la misma página). Las fechas que no
// sean válidas se avisan sin romper la pantalla.
const { ButtonStyle } = require("discord.js");
const calendario = require("../systems/calendario");
const { DEPORTES } = require("../services/oddsApi");
const { ts, recortar } = require("../core/formato");
const {
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");

const PAGINAS = "paneladmin_cal_p_";
const PREFIJO_BORRAR = "paneladmin_cal_borrar_";
const PREFIJO_CONFIRMAR = "paneladmin_cal_borrarok_";
const PREFIJO_CANCELAR = "paneladmin_cal_borrarno_";
const MAX_POR_PAGINA = 4;
const PRESUPUESTO_LISTA = 1700;
const ETIQUETA_BORRAR = "🗑️ Borrar";
const SIN_FECHA = "Sin fecha válida";
const INTRO = "`/calendario` junta sesiones de cine, cumpleaños, partidos, el cierre de las quinielas y los eventos de aquí.";

/** Si la fecha guardada es un número de milisegundos que forma una fecha real. */
function fechaValida(ms) {
    const n = Number(ms);
    return Number.isFinite(n) && Number.isFinite(new Date(n).getTime());
}

/** Fecha de un evento como timestamp de Discord, o el aviso de fecha no válida. */
const textoFecha = (ms) => (fechaValida(ms) ? ts(Number(ms), "f") : `⚠️ ${SIN_FECHA}`);

/** Fecha local de Madrid de un evento, o el aviso de fecha no válida (para descripciones de desplegables). */
const textoFechaLocal = (ms) => (fechaValida(ms) ? new Date(Number(ms)).toLocaleString("es", { timeZone: "Europe/Madrid" }) : SIN_FECHA);

function datosEvento(e) {
    return {
        titulo: `📌 **#${e.id}** · ${String(e.titulo ?? "(sin título)")}`,
        resumen: `🗓️ ${textoFecha(e.inicio)}`,
    };
}

const costeEvento = (e) => textoFilaAdmin(datosEvento(e)).length + ETIQUETA_BORRAR.length + 1;

function filaEvento(e, pagina) {
    return fila({
        ...datosEvento(e),
        boton: boton(`${PREFIJO_BORRAR}${e.id}_p_${pagina}`, ETIQUETA_BORRAR, ButtonStyle.Danger),
    });
}

function filaAjustes(a) {
    const recordatorios =
        a.canal && a.recordatorioMin ? `Recordatorios: en <#${a.canal}>, **${a.recordatorioMin}** min antes` : "Recordatorios: Apagados";
    const competiciones = a.competiciones.length
        ? `Competiciones: ${a.competiciones.map((c) => DEPORTES[c]?.name || c).join(", ")}`
        : "Competiciones: Ninguna";
    return fila({
        titulo: "⚙️ Recordatorios y competiciones",
        resumen: [recordatorios, competiciones],
        boton: boton("paneladmin_cal_ajustes", "✏️ Editar", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 📅 Calendario: ajustes y eventos propios en filas, con paginación y vuelta. */
function buildCalendarioHome(guildId, { aviso = "", pagina = 0, gremio = "" } = {}) {
    const a = calendario.ajustes(guildId);
    const manuales = calendario.manualesProximos(guildId);
    const pag = paginarFilasAdmin(manuales, pagina, {
        tamano: MAX_POR_PAGINA,
        presupuesto: PRESUPUESTO_LISTA,
        textoDe: costeEvento,
    });
    const bloques = [aviso, INTRO, `Eventos propios: **${manuales.length}**.`, ...(manuales.length ? [] : ["Ninguno."])].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_cal_nuevo", "➕ Añadir evento", ButtonStyle.Success),
            boton("paneladmin_cal_home", "🔄 Refrescar", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 📅 Calendario",
        tituloDibujo: "CALENDARIO",
        detalle: "Recordatorios, competiciones y eventos propios",
        gremio,
        bloques,
        elementos: [filaAjustes(a), ...pag.items.map((e) => filaEvento(e, pag.pagina))],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Confirmación V2 de borrar un evento propio, con vuelta a la página de la lista. */
function buildConfirmarBorrarEvento(e, { pagina = 0, gremio = "" } = {}) {
    return pantallaConfirmacionAdmin({
        titulo: "¿Borrar el evento?",
        detalle: `¿Borrar el evento **#${e.id}** «${recortar(e.titulo, 80)}» ` + `(${textoFecha(e.inicio)})? No se puede deshacer.`,
        confirmarId: `${PREFIJO_CONFIRMAR}${e.id}_p_${pagina}`,
        confirmarEtiqueta: "🗑️ Sí, borrar",
        cancelarId: `${PREFIJO_CANCELAR}${e.id}_p_${pagina}`,
        cancelarEtiqueta: "↩️ No, volver",
        volverId: `${PAGINAS}${pagina}`,
        volverEtiqueta: "◀ Calendario",
        gremio,
    });
}

module.exports = {
    PAGINAS,
    PREFIJO_BORRAR,
    PREFIJO_CONFIRMAR,
    PREFIJO_CANCELAR,
    datosEvento,
    textoFecha,
    textoFechaLocal,
    buildCalendarioHome,
    buildConfirmarBorrarEvento,
};
