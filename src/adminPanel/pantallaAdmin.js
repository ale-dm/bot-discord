// 🧩 Pieza común de las pantallas V2 del panel admin (#1345): cabecera dibujada por sección con su respaldo sin
// imagen, filas con texto y botón, botón de vuelta, filas de botones extra y paginación. Reutiliza la pantalla y las
// secciones de /perfil, la meta de imagen de la tienda y los dibujos de src/adminPanel/dibujo.
const { ButtonStyle, MessageFlags } = require("discord.js");
const { pantalla } = require("../paneles/perfil/pantallaV2");
const { fila, filaTexto, bloque, indiceSecciones, cabeceraSeccion } = require("../paneles/perfil/secciones");
const { COLOR_TIENDA } = require("../paneles/tiendaComun");
const { filaPaginas, filaPaginasTexto, paginaDeId, paginaDeLista, paginaDeListaPorTexto } = require("../paneles/menuPaginado");
const { boton, fila: filaBotones, filasBotones, FLAG_V2, numeroFlags, edicionV2 } = require("../paneles/v2Comun");
const { enviarConImagen } = require("../paneles/perfil/imagen");
const dibujo = require("./dibujo");

// Acento dorado de la tienda (muestra aprobada) para todas las pantallas del panel.
const COLOR_ADMIN = COLOR_TIENDA;
// Colores de las pantallas de confirmación y resultado (reutilizables por todas las secciones).
const COLOR_EXITO = 0x2ecc40;
const COLOR_AVISO = 0xffa500;
const COLOR_ERROR = 0xe74c3c;
const COLOR_NEUTRO = 0x95a5a6;
const ID_VOLVER = "paneladmin_home";
const ETIQUETA_VOLVER = "◀ Panel principal";

/** El nombre del servidor escapado para Discord y recortado a 100 caracteres, como `-# nombre` o vacío. */
function textoGremio(gremio) {
    const nombre = String(gremio ?? "").trim();
    if (!nombre) return "";
    return `\n-# ${nombre.replace(/[*_`~|\\]/g, "\\$&").slice(0, 100)}`;
}

function tituloVisible(titulo, gremio) {
    if (!titulo) return null;
    return `${titulo}${textoGremio(gremio)}`;
}

function cabeceraDe(seccion) {
    return dibujo.cabeceraDeSeccion(seccion);
}

/** Datos de la cabecera dibujada de una sección: título, detalle, icono y nombre del servidor. */
function datosCabecera({ seccion = "portada", titulo = null, detalle = null, gremio = "" } = {}) {
    const clave = dibujo.resolverSeccion(seccion);
    const base = cabeceraDe(clave);
    return {
        titulo: titulo || base.titulo,
        detalle: detalle ?? base.detalle,
        gremio: gremio || "",
        icono: base.icono || clave,
    };
}

/** Meta de la cabecera dibujada del panel, con su respaldo sin imagen si el dibujo falla. */
function metaCabeceraAdmin({
    seccion = "portada",
    titulo = null,
    detalle = null,
    gremio = "",
    sinImagen,
    etiqueta,
    prefijo,
    descripcion,
} = {}) {
    const clave = dibujo.resolverSeccion(seccion);
    const datos = datosCabecera({ seccion: clave, titulo, detalle, gremio });
    return {
        tipo: "imagen",
        etiqueta: etiqueta || `cabecera de ${clave}`,
        prefijo: prefijo || `paneladmin-${clave}`,
        descripcion: descripcion || "Cabecera del panel de administración",
        datos,
        dibujo: datos,
        png: (dibujoDatos) => dibujo.renderizarCabecera(dibujoDatos),
        sinImagen,
    };
}

/**
 * Monta una pantalla V2 del panel admin con su cabecera dibujada. `seccion` elige cabecera, icono y título por
 * defecto; `titulo` es el texto visible (y el respaldo sin imagen), `tituloDibujo` y `detalle` solo cambian el
 * dibujo, y `sinDibujo` deja la pantalla sin imagen. El resto de opciones va a `pantalla` (elementos, filas...).
 */
function pantallaAdmin({
    seccion = "portada",
    titulo = null,
    detalle = null,
    tituloDibujo = null,
    gremio = "",
    sinDibujo = false,
    color = COLOR_ADMIN,
    ...resto
} = {}) {
    const base = cabeceraDe(seccion);
    const visible = tituloVisible(titulo ?? base.tituloTexto, gremio);
    if (resto.imagen) return pantalla({ color, titulo: visible, ...resto });
    const imagen = sinDibujo
        ? null
        : metaCabeceraAdmin({
              seccion,
              titulo: tituloDibujo || base.titulo,
              detalle: detalle ?? base.detalle,
              gremio,
              sinImagen: () => pantallaAdmin({ seccion, titulo, detalle, tituloDibujo, gremio, sinDibujo: true, color, ...resto }),
          });
    return pantalla({ color, titulo: visible, ...resto, ...(imagen ? { imagen } : {}) });
}

/** Un aviso V2 de una o varias líneas, sin cabecera dibujada (para sustituciones de texto o errores). */
function avisoAdmin(mensaje, { color = COLOR_ADMIN, efimero = true } = {}) {
    return pantallaAdmin({ seccion: "portada", titulo: "", sinDibujo: true, color, efimero, bloques: [mensaje] });
}

const payloadV2 = (payload) => ({ ...payload, flags: numeroFlags(payload?.flags) | FLAG_V2 });
const sinEfimeroV2 = (payload) => ({
    ...payload,
    flags: (numeroFlags(payload?.flags) & ~MessageFlags.Ephemeral) | FLAG_V2,
});

/** Cuerpo para una respuesta nueva V2 (tras `deferReply`, el efímero ya va en el defer). */
const cuerpoNueva = (payload) => sinEfimeroV2(payload);

/** Cuerpo para una edición V2: vacía content/embeds, sin efímero y con una lista de adjuntos nueva. */
const cuerpoEdicion = (payload) => edicionV2(sinEfimeroV2(payload), { conservarAdjuntos: true });

/**
 * Responde con una pantalla del panel que lleva dibujo: en un mensaje nuevo o editando el pulsado. Difiera antes de
 * dibujar, reutiliza el adjunto si no cambia y cae al respaldo sin imagen si el dibujo falla.
 */
async function responderPantallaAdmin(interaction, construir, { edicion = false, efimero = false } = {}) {
    if (edicion && typeof interaction.deferUpdate === "function" && typeof interaction.editReply === "function") {
        await interaction.deferUpdate();
        return enviarConImagen(interaction, "editReply", await construir(), { cuerpo: cuerpoEdicion });
    }
    if (!edicion && typeof interaction.deferReply === "function" && typeof interaction.editReply === "function") {
        await interaction.deferReply(efimero ? { flags: MessageFlags.Ephemeral } : undefined);
        return enviarConImagen(interaction, "editReply", await construir(), { cuerpo: cuerpoNueva });
    }
    const payload = await construir();
    if (edicion) return interaction.update(cuerpoEdicion(payload));
    if (efimero) return interaction.reply({ ...payloadV2(payload), flags: numeroFlags(payload?.flags) | FLAG_V2 | MessageFlags.Ephemeral });
    return interaction.reply(payloadV2(payload));
}

/** Edita el mensaje del panel con una pantalla V2 (o abre en privado si Discord no deja editarlo). */
const enPanel = (interaction, construir) => responderPantallaAdmin(interaction, construir, { edicion: true });

/** Respuesta nueva privada en V2 (cuando un formulario no viene de un mensaje o el mensaje ya no se puede editar). */
const enPrivado = (interaction, construir) => responderPantallaAdmin(interaction, construir, { edicion: false, efimero: true });

/** Si la interacción (un formulario) se abrió desde un mensaje del panel, se puede editar ese mismo mensaje. */
const vieneDeMensaje = (interaction) => typeof interaction.isFromMessage === "function" && interaction.isFromMessage();

/**
 * Pinta el resultado o la confirmación de un formulario donde corresponda: en el panel si se abrió desde su mensaje
 * y se puede editar; si no, en una respuesta privada nueva. El contenido ya se construyó antes, así que el respaldo
 * no repite la operación.
 */
async function responderFormulario(interaction, construir) {
    if (!vieneDeMensaje(interaction)) return enPrivado(interaction, construir);
    try {
        return await enPanel(interaction, construir);
    } catch (e) {
        if (!interaction.deferred && !interaction.replied) return enPrivado(interaction, construir);
        throw e;
    }
}

/** Texto visible de una fila de datos `{ titulo, resumen }` (`###` + `-#`), para medirla con la paginación. */
function textoFilaAdmin({ titulo = "", resumen = "" } = {}) {
    const resumenes = (Array.isArray(resumen) ? resumen : [resumen]).filter(
        (linea) => linea !== null && linea !== undefined && String(linea).length,
    );
    return [`### ${titulo}`, ...resumenes.map((linea) => `-# ${linea}`)].join("\n");
}

/**
 * Página de una lista de filas de ajustes: reparte `items` por número y presupuesto de caracteres. `textoDe` mide lo
 * que ocupa cada fila en pantalla (para no pasar de 4.000) y el resultado sirve con `filaPaginas`/`filaPaginasTexto`.
 */
function paginarFilasAdmin(items, pagina = 0, { tamano = 8, presupuesto = 2400, textoDe = (x) => String(x ?? ""), base = 0 } = {}) {
    return paginaDeListaPorTexto(items, pagina, { tamano, presupuesto, costeDe: textoDe, base });
}

/** La página (base 0) de `items` que contiene el elemento que cumple `buscar`, con la misma paginación; base si no está. */
function paginaDeItemAdmin(items, buscar, { tamano = 8, presupuesto = 2400, textoDe = (x) => String(x ?? ""), base = 0 } = {}) {
    const opciones = { tamano, presupuesto, costeDe: textoDe, base };
    const primera = paginaDeListaPorTexto(items, base, opciones);
    for (let p = base; p < base + primera.paginas; p++) {
        if (paginaDeListaPorTexto(items, p, opciones).items.some(buscar)) return p;
    }
    return base;
}

/** Botón de vuelta a la portada del panel (o a la pantalla que indique `customId`). */
function botonVolver(customId = ID_VOLVER, etiqueta = ETIQUETA_VOLVER) {
    return boton(customId, etiqueta, ButtonStyle.Secondary);
}

/** Fila con el botón de vuelta. */
function filaVolver(customId = ID_VOLVER, etiqueta = ETIQUETA_VOLVER) {
    return filaBotones(botonVolver(customId, etiqueta));
}

/** Pantalla V2 de una acción (sin dibujo) con su título, detalle, pie opcional y filas; base de confirmaciones y resultados. */
function pantallaAccionAdmin({ titulo, detalle = "", color = COLOR_ADMIN, filas = [], gremio = "", pie = null } = {}) {
    return pantallaAdmin({
        seccion: "portada",
        titulo: titulo ? `## ${titulo}` : "",
        gremio,
        sinDibujo: true,
        color,
        bloques: detalle ? [detalle] : [],
        pie,
        filas,
    });
}

/** Confirmación V2 con ✅ Sí / ❌ Cancelar y vuelta a la pantalla de origen (común a todas las secciones). */
function pantallaConfirmacionAdmin({
    titulo,
    detalle = "",
    confirmarId,
    confirmarEtiqueta = "✅ Sí",
    cancelarId = "paneladmin_cancel",
    cancelarEtiqueta = "❌ Cancelar",
    volverId = ID_VOLVER,
    volverEtiqueta = ETIQUETA_VOLVER,
    color = COLOR_AVISO,
    gremio = "",
} = {}) {
    const acciones = [];
    if (confirmarId) acciones.push(boton(confirmarId, confirmarEtiqueta, ButtonStyle.Danger));
    if (cancelarId) acciones.push(boton(cancelarId, cancelarEtiqueta, ButtonStyle.Secondary));
    const filas = [];
    if (acciones.length) filas.push(filaBotones(...acciones));
    if (volverId) filas.push(filaVolver(volverId, volverEtiqueta));
    return pantallaAccionAdmin({ titulo, detalle, color, gremio, filas });
}

/** Resultado (o error) de una acción en V2, con pie opcional y vuelta a la pantalla de origen. */
function pantallaResultadoAdmin({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    volverId = ID_VOLVER,
    volverEtiqueta = ETIQUETA_VOLVER,
    gremio = "",
    pie = null,
} = {}) {
    const filas = volverId ? [filaVolver(volverId, volverEtiqueta)] : [];
    return pantallaAccionAdmin({ titulo, detalle, color, gremio, pie, filas });
}

module.exports = {
    COLOR_ADMIN,
    COLOR_EXITO,
    COLOR_AVISO,
    COLOR_ERROR,
    COLOR_NEUTRO,
    ID_VOLVER,
    ETIQUETA_VOLVER,
    textoGremio,
    datosCabecera,
    metaCabeceraAdmin,
    pantallaAdmin,
    pantallaAccionAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    avisoAdmin,
    responderPantallaAdmin,
    enPanel,
    enPrivado,
    vieneDeMensaje,
    responderFormulario,
    cuerpoNueva,
    cuerpoEdicion,
    boton,
    botonVolver,
    filaVolver,
    filaBotones,
    filasBotones,
    fila,
    filaTexto,
    bloque,
    indiceSecciones,
    cabeceraSeccion,
    filaPaginas,
    filaPaginasTexto,
    paginaDeId,
    paginaDeLista,
    paginaDeListaPorTexto,
    textoFilaAdmin,
    paginarFilasAdmin,
    paginaDeItemAdmin,
};
