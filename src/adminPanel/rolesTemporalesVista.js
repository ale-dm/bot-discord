// ⏳ Vistas V2 de Roles temporales (#1358): los activos en filas paginadas con Ver ▸ para abrir su detalle (renovar o
// quitar), detalle con vuelta y confirmación de quitar con vuelta a la lista. Se conservan los ids de siempre.
const { ButtonStyle } = require("discord.js");
const rolesTemporales = require("../systems/rolesTemporales");
const { ts: cuando } = require("../core/formato");
const {
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    COLOR_ERROR,
    COLOR_EXITO,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");

const PREFIJO = "paneladmin_rtemp_";
const PAGINAS = "paneladmin_rtemp_p_";
const PREFIJO_VER = `${PREFIJO}ver_`;
const PREFIJO_CONFIRMAR = `${PREFIJO}quitarsi_`;
const ETIQUETA_VER = "Ver ▸";
const MAX_POR_PAGINA = 4;
const PRESUPUESTO_LISTA = 1800;
const INTRO = (maxDias, diasDefecto) =>
    `Da un rol con caducidad (de 1 a ${maxDias} días; ${diasDefecto} por defecto) y el bot ` +
    "lo quita solo al vencer, también si estaba apagado.";

const nombreMiembro = (guild, id) => guild?.members?.cache?.get(id)?.displayName || `ID ${id}`;
const nombreRol = (guild, id) => guild?.roles?.cache?.get(id)?.name || `rol ${id}`;

/** Titular y resumen de una asignación activa, con el nombre si el servidor lo tiene en caché. */
function datosRol(guild, r) {
    const persona = nombreMiembro(guild, r.userId);
    const rol = nombreRol(guild, r.roleId);
    return {
        titulo: `⏳ **#${r.id}** · <@${r.userId}> · <@&${r.roleId}>`,
        resumen: [
            `${persona} · ${rol}`,
            `Lo dio <@${r.asignadoPor}> · vence ${cuando(r.vence)}`,
            ...(r.avisar ? [] : ["Sin aviso por DM"]),
        ],
    };
}

const costeRol = (guild) => (r) => textoFilaAdmin(datosRol(guild, r)).length + ETIQUETA_VER.length + 1;

function filaRol(guild, r) {
    return fila({
        ...datosRol(guild, r),
        boton: boton(`${PREFIJO_VER}${r.id}`, ETIQUETA_VER, ButtonStyle.Secondary),
    });
}

/** Pantalla V2 de ⏳ Roles temporales: activos en filas paginadas y el alta. */
function buildRolesTempHome(guild, { aviso = "", pagina = 0 } = {}) {
    const activos = rolesTemporales.activos(guild.id);
    const pag = paginarFilasAdmin(activos, pagina, {
        tamano: MAX_POR_PAGINA,
        presupuesto: PRESUPUESTO_LISTA,
        textoDe: costeRol(guild),
    });
    const bloques = [
        aviso,
        INTRO(rolesTemporales.DIAS_MAX, rolesTemporales.DIAS_DEFECTO),
        ...(activos.length ? [] : ["No hay ningún rol temporal activo."]),
    ].filter(Boolean);
    const filas = [
        filaBotones(
            boton(`${PREFIJO}dar`, "➕ Dar rol temporal", ButtonStyle.Success),
            boton(`${PREFIJO}home`, "🔄 Refrescar", ButtonStyle.Secondary),
        ),
        filaBotones(
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## ⏳ Roles temporales",
        tituloDibujo: "ROLES TEMPORALES",
        detalle: "Roles con caducidad: dar, renovar o quitar",
        gremio: guild?.name || "",
        bloques,
        elementos: pag.items.map((r) => filaRol(guild, r)),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Detalle V2 de una asignación activa: datos y botones para renovar o quitar, con vuelta a la lista. */
function buildRolesTempDetalle(r, { gremio = "" } = {}) {
    const datos = [
        `**Persona:** <@${r.userId}>`,
        `**Rol:** <@&${r.roleId}>`,
        `**Lo dio:** <@${r.asignadoPor}> · ${cuando(r.inicio)}`,
        `**Vence:** ${cuando(r.vence)}`,
        `**Aviso por DM:** ${r.avisar ? "sí" : "no"}`,
    ].join("\n");
    return pantallaAdmin({
        seccion: "config",
        titulo: `## ⏳ Rol temporal #${r.id}`,
        tituloDibujo: `ROL TEMPORAL #${r.id}`,
        detalle: "Asignación activa",
        gremio,
        bloques: [datos],
        filas: [
            filaBotones(
                boton(`${PREFIJO}renovar_${r.id}`, "🔁 Renovar", ButtonStyle.Primary),
                boton(`${PREFIJO}quitar_${r.id}`, "➖ Quitar ya", ButtonStyle.Danger),
            ),
            filaBotones(
                boton(`${PREFIJO}home`, "◀ Roles temporales", ButtonStyle.Secondary),
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Confirmación V2 de quitar un rol temporal, con vuelta al detalle y a la lista. */
function buildConfirmarQuitar(r, gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Quitar el rol temporal?",
        detalle: `¿Quitar ya <@&${r.roleId}> a <@${r.userId}>? No se puede deshacer (habría que darlo otra vez).`,
        confirmarId: `${PREFIJO_CONFIRMAR}${r.id}`,
        confirmarEtiqueta: "✅ Sí, quitarlo",
        cancelarId: `${PREFIJO_VER}${r.id}`,
        cancelarEtiqueta: "↩️ No, volver",
        volverId: `${PREFIJO}home`,
        volverEtiqueta: "◀ Roles temporales",
        gremio,
    });
}

const buildResultadoRol = ({ titulo, detalle = "", ok = true, gremio = "" } = {}) =>
    pantallaResultadoAdmin({
        titulo,
        detalle,
        color: ok ? COLOR_EXITO : COLOR_ERROR,
        volverId: `${PREFIJO}home`,
        volverEtiqueta: "◀ Roles temporales",
        gremio,
    });

module.exports = {
    PREFIJO,
    PAGINAS,
    PREFIJO_VER,
    PREFIJO_CONFIRMAR,
    buildRolesTempHome,
    buildRolesTempDetalle,
    buildConfirmarQuitar,
    buildResultadoRol,
};
