// 🗳️ Vistas V2 de Elecciones a la presidencia (#1358): estado actual y ajustes en filas con su botón de editar, las
// acciones sobre la elección en marcha en una fila y confirmaciones con vuelta a la sección. Se conservan todos los
// ids, permisos, reglas y auditoría.
const { ButtonStyle } = require("discord.js");
const { ajustes: reglas, repo, fases } = require("../systems/elecciones");
const { ts } = require("../core/formato");
const { pantallaAdmin, pantallaConfirmacionAdmin, boton, fila, filaBotones } = require("./pantallaAdmin");

const PREFIJO = "paneladmin_elec_";
const INTRO =
    "Inscripción → primarias (pasan 4) → programas (se mandan por DM) → generales → mandato. El presidente usa " +
    "`/presidente` para mover, desconectar, silenciar o ensordecer en voz y crear canales, nunca contra admins ni staff.";
const AVISO_PERMISOS =
    "⚠️ El rol de presidente lo da el bot, pero sus permisos los pones tú en Discord. **No le des Mover, Silenciar ni " +
    "Ensordecer miembros**: esos permisos nativos no respetan la jerarquía y podría usarlos contra los admins.";
const CONFIRMAR = {
    adelantar: { texto: "¿Cerrar **ya** la fase en curso y pasar a la siguiente?", etiqueta: "⏭️ Sí, cerrar fase" },
    cancelar: { texto: "¿**Cancelar** las elecciones en marcha? No se puede deshacer.", etiqueta: "✖️ Sí, cancelar" },
    destituir: {
        texto: "¿**Destituir** al presidente? Pierde el rol, sus canales y sus castigos se deshacen.",
        etiqueta: "⚖️ Sí, destituir",
    },
};

function textoEleccion(eleccion) {
    if (!eleccion) return "No hay elecciones en marcha.";
    const fin = Number.isFinite(Number(eleccion.fase_fin)) ? `acaba ${ts(Number(eleccion.fase_fin))}` : "sin fecha de fin";
    const linea = `**${fases.NOMBRE_FASE[eleccion.estado] || eleccion.estado}** · ${fin}`;
    if (eleccion.estado === "mandato") return `${linea}\n👑 Presidente: <@${eleccion.presidenteId}>`;
    const panel = eleccion.messageId
        ? `\n🔗 [Panel](https://discord.com/channels/${eleccion.guildId}/${eleccion.channelId}/${eleccion.messageId})`
        : "";
    return `${linea}\n📋 Candidatos: **${repo.candidatos(eleccion.id).length}**${panel}`;
}

const filaEstado = (eleccion) =>
    fila({
        titulo: "🗳️ Ahora",
        resumen: textoEleccion(eleccion).split("\n"),
        boton: boton(`${PREFIJO}home`, "🔄 Refrescar", ButtonStyle.Secondary),
    });

const filaCanales = (a) =>
    fila({
        titulo: "📍 Canal, rol y categoría",
        resumen: [
            `Canal del panel: ${a.canal ? `<#${a.canal}>` : "⚠️ sin elegir"}`,
            `Rol de presidente: ${a.rolPresidente ? `<@&${a.rolPresidente}>` : "ninguno"}`,
            `Categoría de sus canales: ${a.categoria ? `<#${a.categoria}>` : "ninguna (no puede crear canales)"}`,
        ],
        boton: boton(`${PREFIJO}canales`, "✏️ Editar", ButtonStyle.Primary),
    });

const filaDuraciones = (a) =>
    fila({
        titulo: "⏱️ Duraciones",
        resumen:
            `Inscripción **${a.dias.inscripcion}** · primarias **${a.dias.primarias}** · programas **${a.dias.programas}** · ` +
            `generales **${a.dias.generales}** · mandato **${a.dias.mandato}** (días)`,
        boton: boton(`${PREFIJO}duraciones`, "✏️ Editar", ButtonStyle.Primary),
    });

const filaLimites = (a) =>
    fila({
        titulo: "🛡️ Límites",
        resumen: [
            `Antigüedad para participar: **${a.antiguedadDias}** días`,
            `Canales: **${a.maxCanales}** · silencio máx.: **${a.maxSancionMin}** min · espera por persona: **${a.cooldownMin}** min`,
        ],
        boton: boton(`${PREFIJO}limites`, "✏️ Editar", ButtonStyle.Primary),
    });

const filaReglas = (a) =>
    fila({
        titulo: "⚖️ Reelección y reinicio",
        resumen:
            `Reelección: **${a.reeleccion ? "sí" : "no"}** · reiniciar al acabar el mandato: ` + `**${a.autoReiniciar ? "sí" : "no"}**`,
        boton: boton(`${PREFIJO}reglas`, "✏️ Editar", ButtonStyle.Primary),
    });

/** Las acciones sobre la elección en marcha, con los mismos ids y estados deshabilitados de siempre. */
function filaAcciones(eleccion) {
    const mandato = eleccion?.estado === "mandato";
    return filaBotones(
        boton(`${PREFIJO}abrir`, "🗳️ Abrir elecciones", ButtonStyle.Success, Boolean(eleccion)),
        boton(`${PREFIJO}confirmar_adelantar`, "⏭️ Cerrar fase ya", ButtonStyle.Primary, !eleccion),
        boton(
            `${PREFIJO}${mandato ? "confirmar_destituir" : "confirmar_cancelar"}`,
            mandato ? "⚖️ Destituir" : "✖️ Cancelar",
            ButtonStyle.Danger,
            !eleccion,
        ),
        boton(`${PREFIJO}republicar`, "📌 Publicar el panel otra vez", ButtonStyle.Secondary, !eleccion),
    );
}

/** Pantalla V2 de 🗳️ Elecciones: estado, ajustes por filas y acciones, con vuelta a Config Global y al panel. */
function buildEleccionesHome(guildId, { aviso = "", gremio = "" } = {}) {
    const eleccion = repo.activa(guildId);
    const a = reglas.ajustes(guildId);
    const bloques = [aviso, INTRO, AVISO_PERMISOS].filter(Boolean);
    const elementos = [filaEstado(eleccion), filaCanales(a), filaDuraciones(a), filaLimites(a), filaReglas(a)];
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🗳️ Elecciones a la presidencia",
        tituloDibujo: "ELECCIONES",
        detalle: "Fases, presidente y ajustes",
        gremio,
        bloques,
        elementos,
        filas: [
            filaAcciones(eleccion),
            filaBotones(
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Confirmación V2 de una acción sobre la elección; si la acción es cancelar, el botón de volver no dice «Cancelar». */
function buildConfirmarEleccion(accion, gremio = "") {
    const c = CONFIRMAR[accion];
    const etiquetaVolver = accion === "cancelar" ? "↩️ No, dejarlas" : "↩️ No, volver";
    return pantallaConfirmacionAdmin({
        titulo: "⚠️ Confirmar acción",
        detalle: c.texto,
        confirmarId: `${PREFIJO}si_${accion}`,
        confirmarEtiqueta: c.etiqueta,
        cancelarId: `${PREFIJO}home`,
        cancelarEtiqueta: etiquetaVolver,
        volverId: null,
        gremio,
    });
}

module.exports = {
    PREFIJO,
    CONFIRMAR,
    textoEleccion,
    buildEleccionesHome,
    buildConfirmarEleccion,
};
