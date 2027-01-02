// 🎁 Vistas V2 de Config Global → Sorteos (#541 y #1357): los sorteos activos en filas paginadas, cada uno con su
// botón para cancelarlo, confirmación con vuelta a la misma página y detalle claro del premio. Se conservan todos los
// ids, el alta en dos pasos y el repintado del mensaje público del sorteo.
const { ButtonStyle } = require("discord.js");
const sorteos = require("../../systems/sorteos");
const {
    COLOR_ERROR,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PAGINAS_SORTEOS = "paneladmin_cfg_sorteos_p_";
const PREFIJO_CANCELAR = "paneladmin_cfg_sorteos_cancel_";
const PREFIJO_CONFIRMAR = "paneladmin_cfg_sorteos_cancelok_";
const PREFIJO_VOLVER = "paneladmin_cfg_sorteos_cancelno_";
const MAX_POR_PAGINA = 5;
const PRESUPUESTO_LISTA = 1800;
const ETIQUETA_CANCELAR = "🛑 Cancelar";

const INTRO =
    "Crea un sorteo y el bot publica el mensaje con el botón de entrar. Al terminar el plazo elige ganadores " +
    "entre quienes sigan cumpliendo los requisitos, reparte el premio y avisa por DM.";

const premioDe = (s) => (s.premioTipo === "dinero" ? `${Number(s.premioValor).toLocaleString("es")} 🪙` : s.premioNombre);

function datosSorteo(s) {
    const participantes = sorteos.cuentaParticipantes(s.id);
    return {
        titulo: `🎁 Sorteo **#${s.id}** · ${premioDe(s)}`,
        resumen: [
            `${participantes} ${participantes === 1 ? "participante" : "participantes"}`,
            `Canal <#${s.channelId}> · termina <t:${Math.floor(s.fin / 1000)}:R>`,
        ],
    };
}

const costeSorteo = (s) => textoFilaAdmin(datosSorteo(s)).length + ETIQUETA_CANCELAR.length;
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: costeSorteo };

function filaSorteo(s) {
    return fila({
        ...datosSorteo(s),
        boton: boton(`${PREFIJO_CANCELAR}${s.id}`, ETIQUETA_CANCELAR, ButtonStyle.Danger),
    });
}

/** La página de la lista donde está un sorteo activo, para volver a ella tras cancelarlo o descartarlo. */
function paginaDeSorteo(guildId, sorteoId) {
    const activos = sorteos.activos(guildId);
    return paginaDeItemAdmin(activos, (s) => Number(s.id) === Number(sorteoId), OPCIONES_LISTA);
}

/** Pantalla V2 de 🎁 Sorteos: los activos en filas paginadas, con su botón de cancelar y el alta en dos pasos. */
function buildSorteosPanel(guildId, pagina = 0, opciones = {}) {
    if (pagina && typeof pagina === "object") {
        opciones = pagina;
        pagina = opciones.pagina || 0;
    }
    const { aviso = "", gremio = "" } = opciones || {};
    const activos = sorteos.activos(guildId);
    const pag = paginarFilasAdmin(activos, pagina, OPCIONES_LISTA);
    const bloques = [aviso, INTRO, ...(activos.length ? [] : ["Ninguno."])].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_cfg_sorteos_new", "➕ Nuevo sorteo", ButtonStyle.Primary),
            boton("paneladmin_cfg_sorteos", "🔄 Refrescar", ButtonStyle.Secondary),
        ),
        filaBotones(
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_SORTEOS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🎁 Sorteos",
        tituloDibujo: "SORTEOS",
        detalle: "Sorteos activos, premios y requisitos",
        gremio,
        bloques,
        elementos: pag.items.map(filaSorteo),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Confirmación V2 antes de cancelar un sorteo activo, con su vuelta a la misma página de la lista. */
function buildConfirmarCancelar(sorteo, { pagina = 0, gremio = "" } = {}) {
    const participantes = sorteos.cuentaParticipantes(sorteo.id);
    return pantallaConfirmacionAdmin({
        titulo: "¿Cancelar sorteo?",
        detalle:
            `¿Cancelar el sorteo **#${sorteo.id}** (${premioDe(sorteo)}, ${participantes} participantes)? ` +
            "Se marcará como cancelado en su mensaje público y no se repartirá el premio.",
        confirmarId: `${PREFIJO_CONFIRMAR}${sorteo.id}_p_${pagina}`,
        confirmarEtiqueta: "🛑 Sí, cancelar",
        cancelarId: `${PREFIJO_VOLVER}${sorteo.id}_p_${pagina}`,
        cancelarEtiqueta: "↩️ No, dejarlo",
        volverId: `${PAGINAS_SORTEOS}${pagina}`,
        volverEtiqueta: "◀ Sorteos",
        gremio,
    });
}

/** Borrador del nuevo sorteo (canal, premio y duración) con sus tres botones, en V2 efímero. */
function buildBorradorSorteo(premio, horas, { gremio = "" } = {}) {
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🎁 Nuevo sorteo",
        sinDibujo: true,
        efimero: true,
        gremio,
        bloques: [`🎁 **${premio}** durante **${horas} h**. ¿Quieres exigir rol o nivel, o lo publicas ya?`],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_sorteos_draft_ok", "✅ Publicar sin requisitos", ButtonStyle.Success),
                boton("paneladmin_cfg_sorteos_draft_req", "🎯 Añadir requisitos", ButtonStyle.Primary),
                boton("paneladmin_cfg_sorteos_draft_cancel", "❌ Cancelar", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Resultado V2 al descartar el borrador de un sorteo. */
function buildSorteoDescartado({ gremio = "" } = {}) {
    return pantallaResultadoAdmin({
        titulo: "❌ Sorteo descartado",
        detalle: "No se ha publicado nada.",
        color: COLOR_ERROR,
        volverId: "paneladmin_cfg_sorteos",
        volverEtiqueta: "◀ Sorteos",
        gremio,
    });
}

module.exports = {
    PAGINAS_SORTEOS,
    PREFIJO_CANCELAR,
    PREFIJO_CONFIRMAR,
    PREFIJO_VOLVER,
    OPCIONES_LISTA,
    paginaDeSorteo,
    buildSorteosPanel,
    buildConfirmarCancelar,
    buildBorradorSorteo,
    buildSorteoDescartado,
};
