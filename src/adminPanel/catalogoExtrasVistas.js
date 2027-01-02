// 🛒 Vistas V2 de ofertas, precios y códigos del catálogo (#1361): filas paginadas con estado y botón, pantalla de
// ajustes de precios/recompra y vuelta al catálogo. Las reglas, los formularios, los ids y la auditoría viven en
// catalogoExtras.js.
const { ButtonStyle } = require("discord.js");
const tienda = require("../systems/tienda");
const codigos = require("../systems/codigos");
const guildSettings = require("../systems/guildSettings");
const { fmtNumero } = require("../core/formato");
const { emojiPorTipo } = require("../paneles/tiendaComun");
const {
    pantallaAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");
const { PREFIJO_OFERTA } = require("./catalogoVistas");

const PAGINAS_OFERTAS = "paneladmin_cat_ofertas_p_";
const PAGINAS_CODIGOS = "paneladmin_cat_codigos_p_";
const PREFIJO_PRECIOS_EDIT = "paneladmin_cat_precios_edit_";
const PREFIJO_CODIGO_OFF = "paneladmin_cat_codigo_off_";
const MAX_POR_PAGINA = 6;
const PRESUPUESTO = 2200;
const ETIQUETA_VOLVER = "◀ Catálogo";
const ETIQUETA_OFERTA = "🏷️ Oferta";
const ETIQUETA_EDITAR = "✏️ Editar";
const ETIQUETA_DESACTIVAR = "🚫 Desactivar";
const SIN_OFERTA = "Sin oferta";

const plural = (n, singular, forma) => `${fmtNumero(n)} ${Number(n) === 1 ? singular : forma}`;
const fecha = (ms) => new Date(ms).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" });

// --- Ofertas ----------------------------------------------------------------------------------------------------------

function fechasOferta(item) {
    const inicio = item.oferta_inicio ? `desde ${fecha(item.oferta_inicio)}` : "ya";
    const fin = item.oferta_fin ? `hasta ${fecha(item.oferta_fin)}` : "sin fin";
    return `${inicio} · ${fin}`;
}

function estadoOferta(item, ahora = Date.now()) {
    const descuento = Number(item.descuento) || 0;
    if (descuento <= 0) return { texto: SIN_OFERTA, detalle: "" };
    if (item.enOferta) {
        return {
            texto: `🏷️ Oferta -${descuento} % → ${fmtNumero(item.precio)} 🪙`,
            detalle: fechasOferta(item),
        };
    }
    if (item.oferta_inicio && ahora < item.oferta_inicio) {
        return { texto: `🕒 Oferta programada -${descuento} %`, detalle: fechasOferta(item) };
    }
    if (item.oferta_fin && ahora >= item.oferta_fin) {
        return { texto: `⌛ Oferta caducada -${descuento} %`, detalle: `terminó ${fecha(item.oferta_fin)}` };
    }
    return { texto: `🏷️ Oferta -${descuento} %`, detalle: fechasOferta(item) };
}

function datosOferta(item, ahora) {
    const nombre = String(item.nombre ?? "(sin nombre)");
    const base = item.precioLista ?? item.precio;
    const estado = estadoOferta(item, ahora);
    return {
        titulo: `${emojiPorTipo(item.tipo)} ${nombre} — ${fmtNumero(base)} 🪙`,
        resumen: [estado.texto, estado.detalle].filter(Boolean).join(" · "),
    };
}

const opcionesOfertas = (ahora) => ({
    tamano: MAX_POR_PAGINA,
    presupuesto: PRESUPUESTO,
    textoDe: (item) => textoFilaAdmin(datosOferta(item, ahora)).length + ETIQUETA_OFERTA.length + 1,
});

const filaOferta = (item, ahora) =>
    fila({
        ...datosOferta(item, ahora),
        boton: boton(`${PREFIJO_OFERTA}${item.id}`, ETIQUETA_OFERTA, ButtonStyle.Primary),
    });

/** Pantalla V2 de ofertas temporales: objetos a la venta en filas con su estado y su botón de oferta. */
function buildOfertas({ pagina = 0, aviso = "", gremio = "" } = {}) {
    const ahora = Date.now();
    const items = tienda.itemsTienda();
    const pag = paginarFilasAdmin(items, pagina, opcionesOfertas(ahora));
    const activas = items.filter((item) => item.enOferta).length;
    const bloques = [aviso, items.length ? null : "No hay objetos a la venta. Pon alguno con 🏷️ A la venta."].filter(Boolean);
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_OFERTAS, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton("paneladmin_cat_home", ETIQUETA_VOLVER, ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "catalogo",
        titulo: "## 🏷️ Ofertas temporales",
        tituloDibujo: "OFERTAS TEMPORALES",
        detalle: `${plural(items.length, "objeto a la venta", "objetos a la venta")} · ${fmtNumero(activas)} con oferta activa`,
        gremio,
        bloques,
        elementos: pag.items.map((item) => filaOferta(item, ahora)),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

// --- Precios y recompra ---------------------------------------------------------------------------------------------

const pct = (tiendaCfg, clave) => fmtNumero(Number(tiendaCfg[clave]) || 0);

const CAMPOS_PRECIOS = [
    {
        clave: "recompra",
        titulo: "💱 Recompra",
        resumen: (t) =>
            `**${pct(t, "recompra_pct")} %** del precio · ${Number(t.recompra_pct) > 0 ? "✅ activa" : "🚫 sin recompra (0 %)"}`,
    },
    {
        clave: "subida",
        titulo: "📈 Subida por compra",
        resumen: (t) => `**${pct(t, "subida_pct")} %** por compra · ${Number(t.subida_pct) > 0 ? "✅ activa" : "📉 precio fijo (0 %)"}`,
    },
    {
        clave: "recuperacion",
        titulo: "⏳ Bajada cada hora",
        resumen: (t) => `**${pct(t, "recuperacion_pct")} %** del precio base cada hora`,
    },
    {
        clave: "tope",
        titulo: "🚧 Tope sobre el precio base",
        resumen: (t) => `**${pct(t, "tope_pct")} %** sobre el precio base`,
    },
];

const filaPrecio = (campo, tiendaCfg) =>
    fila({
        titulo: campo.titulo,
        resumen: campo.resumen(tiendaCfg),
        boton: boton(`${PREFIJO_PRECIOS_EDIT}${campo.clave}`, ETIQUETA_EDITAR, ButtonStyle.Primary),
    });

/** Pantalla V2 de precios y recompra: una fila por ajuste con su valor, su estado y su botón de editar. */
function buildPrecios({ guildId, aviso = "", gremio = "" } = {}) {
    const tiendaCfg = guildSettings.getSettings(guildId).tienda || {};
    const filas = [filaBotones(boton("paneladmin_cat_home", ETIQUETA_VOLVER, ButtonStyle.Secondary))];
    return pantallaAdmin({
        seccion: "catalogo",
        titulo: "## 💱 Precios y recompra",
        tituloDibujo: "PRECIOS Y RECOMPRA",
        detalle: "Recompra, subida por compra, bajada por hora y tope",
        gremio,
        bloques: [aviso].filter(Boolean),
        elementos: CAMPOS_PRECIOS.map((campo) => filaPrecio(campo, tiendaCfg)),
        filas,
    });
}

// --- Códigos canjeables ---------------------------------------------------------------------------------------------

function estadoCodigo(c, ahora) {
    if (!c.activo) return { texto: "🔴 desactivado", vigente: false };
    if (c.caduca && c.caduca <= ahora) return { texto: "⌛ caducado", vigente: false };
    if (c.usos >= c.usos_max) return { texto: "🔴 agotado", vigente: false };
    return { texto: "🟢 activo", vigente: true };
}

function premioCodigo(c) {
    const premio = [c.monedas ? `${fmtNumero(c.monedas)} 🪙` : null, c.objetoNombre].filter(Boolean).join(" + ");
    return premio || "sin premio";
}

function datosCodigo(c, ahora) {
    const estado = estadoCodigo(c, ahora);
    return {
        titulo: `\`${c.codigo}\` ${estado.texto}`,
        resumen: [`🎁 ${premioCodigo(c)} · ${c.usos}/${c.usos_max} usos`, `📅 ${c.caduca ? `Caduca ${fecha(c.caduca)}` : "Sin caducidad"}`],
        estado,
    };
}

const opcionesCodigos = (ahora) => ({
    tamano: MAX_POR_PAGINA,
    presupuesto: PRESUPUESTO,
    textoDe: (c) => textoFilaAdmin(datosCodigo(c, ahora)).length + ETIQUETA_DESACTIVAR.length + 1,
});

function filaCodigo(c, ahora) {
    const datos = datosCodigo(c, ahora);
    return fila({
        titulo: datos.titulo,
        resumen: datos.resumen,
        boton: boton(`${PREFIJO_CODIGO_OFF}${c.codigo}`, ETIQUETA_DESACTIVAR, ButtonStyle.Danger, !datos.estado.vigente),
    });
}

/** La página de la lista de códigos donde está (o estaría) un código, con la misma paginación. */
function paginaDeCodigo(codigo) {
    const normalizado = codigos.normalizar(codigo);
    return paginaDeItemAdmin(codigos.listar(-1), (c) => c.codigo === normalizado, opcionesCodigos(Date.now()));
}

/** Pantalla V2 de códigos canjeables: filas paginadas con estado, premio, usos, caducidad y su botón. */
function buildCodigos({ pagina = 0, aviso = "", gremio = "" } = {}) {
    const ahora = Date.now();
    const lista = codigos.listar(-1);
    const pag = paginarFilasAdmin(lista, pagina, opcionesCodigos(ahora));
    const vigentes = lista.filter((c) => estadoCodigo(c, ahora).vigente).length;
    const bloques = [aviso, lista.length ? null : "No hay códigos. Crea uno con ➕."].filter(Boolean);
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_CODIGOS, pag);
    if (paginas) filas.push(paginas);
    filas.push(
        filaBotones(
            boton("paneladmin_cat_codigo_crear", "➕ Crear", ButtonStyle.Success),
            boton("paneladmin_cat_codigo_off", ETIQUETA_DESACTIVAR, ButtonStyle.Danger),
            boton("paneladmin_cat_home", ETIQUETA_VOLVER, ButtonStyle.Secondary),
        ),
    );
    return pantallaAdmin({
        seccion: "catalogo",
        titulo: "## 🎟️ Códigos canjeables",
        tituloDibujo: "CÓDIGOS CANJEABLES",
        detalle: `${plural(lista.length, "código", "códigos")} · ${fmtNumero(vigentes)} vigentes`,
        gremio,
        bloques,
        elementos: pag.items.map((c) => filaCodigo(c, ahora)),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

module.exports = {
    PAGINAS_OFERTAS,
    PAGINAS_CODIGOS,
    PREFIJO_PRECIOS_EDIT,
    PREFIJO_CODIGO_OFF,
    buildOfertas,
    buildPrecios,
    buildCodigos,
    paginaDeCodigo,
};
