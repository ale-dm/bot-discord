// 🏷️ Vistas V2 de Panel admin → Config Global → Duende → Apodos (#1355): una fila por persona con su acción,
// paginada; si una persona tiene muchísimos apodos la fila se recorta con aviso y se ofrece su detalle completo.
const { ButtonStyle } = require("discord.js");
const apodos = require("../systems/apodos");
const { paginaDeTexto } = require("../paneles/menuPaginado");
const {
    COLOR_ERROR,
    pantallaAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");

const PAGINAS_APODOS = "paneladmin_apodos_home_p_";
const PREFIJO_VER = "paneladmin_apodos_ver_";
const PREFIJO_FILA = "paneladmin_apodos_row_";
const PREFIJO_VCONFIRMAR = "paneladmin_apodos_rmsi_";
const PREFIJO_VOLVER = "paneladmin_apodos_rmno_";
const MAX_POR_PAGINA = 6;
const PRESUPUESTO_LISTA = 2200;
const LIMITE_APODOS = 320;
const PRESUPUESTO_DETALLE = 2600;

const INTRO_APODOS =
    "**Nombre** (en negrita): cómo llama el Duende a cada uno; si lo escribe en una respuesta, lo convierte en mención.\n" +
    "**Apodos**: otras formas de referirse a esa persona. Sirven para que entienda de quién habláis " +
    '("¿qué ha visto el perro?") pero no generan menciones.';

function resumenApodos(p) {
    if (!p.apodos.length) return { texto: "Sin otros apodos", recortado: false };
    const completo = p.apodos.join(", ");
    if (completo.length <= LIMITE_APODOS) return { texto: completo, recortado: false };
    const partes = [];
    let usado = 0;
    for (const apodo of p.apodos) {
        if (partes.length && usado + apodo.length + 2 > LIMITE_APODOS) break;
        partes.push(apodo);
        usado += apodo.length + 2;
    }
    return {
        texto: `${partes.join(", ")} … y ${p.apodos.length - partes.length} más`,
        recortado: true,
    };
}

/** Titular, resumen y si la fila recorta apodos, para pintar la fila o medirla. */
function datosPersona(p) {
    const { texto, recortado } = resumenApodos(p);
    const resumen = [texto];
    if (recortado) resumen.push("⚠️ Apodos recortados en la lista; pulsa **👁️ Ver** para leerlos enteros.");
    return { titulo: `<@${p.discordId}> — **${p.nombre || "(sin nombre)"}**`, resumen, recortado };
}

const textoFilaPersona = (p) => textoFilaAdmin(datosPersona(p));
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: textoFilaPersona };

function filaPersona(p) {
    const datos = datosPersona(p);
    const accion = datos.recortado
        ? boton(`${PREFIJO_VER}${p.discordId}`, "👁️ Ver", ButtonStyle.Secondary)
        : boton(`${PREFIJO_FILA}${p.discordId}`, "➕ Apodo", ButtonStyle.Primary);
    return fila({ titulo: datos.titulo, resumen: datos.resumen, boton: accion });
}

/** Pantalla V2 de apodos: una fila por persona con su acción, acciones generales abajo y paginación. */
function buildApodosHome(guildId, { pagina = 0, aviso = "", gremio = "" } = {}) {
    const personas = apodos.porPersona(guildId);
    const pag = paginarFilasAdmin(personas, pagina, OPCIONES_LISTA);
    const bloques = [aviso, INTRO_APODOS, ...(personas.length ? [] : ["No hay apodos todavía."])].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_apodos_add", "➕ Añadir", ButtonStyle.Primary),
            boton("paneladmin_apodos_remove", "🗑️ Quitar", ButtonStyle.Danger),
            boton("paneladmin_apodos_home", "🔄 Refrescar", ButtonStyle.Success),
            boton("paneladmin_cfg_duende", "◀ Duende", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_APODOS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🏷️ Apodos del Duende",
        tituloDibujo: "APODOS DEL DUENDE",
        detalle: "Cómo llama el Duende a cada persona",
        gremio,
        bloques,
        elementos: pag.items.map(filaPersona),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Detalle completo de una persona con muchos apodos, paginado sin recortes. */
function buildDetallePersona(guildId, discordId, { pagina = 0, gremio = "" } = {}) {
    const p = apodos.porPersona(guildId).find((x) => x.discordId === String(discordId));
    if (!p) {
        return pantallaResultadoAdmin({
            titulo: "❌ Esa persona ya no tiene apodos",
            detalle: `No quedan apodos de <@${discordId}>.`,
            color: COLOR_ERROR,
            volverId: "paneladmin_apodos_home",
            volverEtiqueta: "◀ Apodos",
            gremio,
        });
    }
    const lineas = [
        `**Nombre**: ${p.nombre || "(sin nombre)"}`,
        ...(p.apodos.length ? p.apodos.map((a) => `• ${a}`) : ["Sin otros apodos."]),
    ];
    const pag = paginaDeTexto(lineas.join("\n"), PRESUPUESTO_DETALLE, pagina);
    const filas = [
        filaBotones(
            boton(`${PREFIJO_FILA}${p.discordId}`, "➕ Añadir apodo", ButtonStyle.Primary),
            boton("paneladmin_apodos_home", "◀ Apodos", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(`${PREFIJO_VER}${p.discordId}_p_`, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: `## 🏷️ Apodos de <@${p.discordId}>`,
        tituloDibujo: "APODOS",
        detalle: "Apodos completos de esta persona",
        gremio,
        bloques: [pag.texto],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

module.exports = {
    PAGINAS_APODOS,
    PREFIJO_VER,
    PREFIJO_FILA,
    PREFIJO_VCONFIRMAR,
    PREFIJO_VOLVER,
    OPCIONES_LISTA,
    datosPersona,
    buildApodosHome,
    buildDetallePersona,
};
