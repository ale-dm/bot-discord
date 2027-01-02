// 🔨 Pantallas de /subastas (#519, #1322, #1323): la lista por filas con cabecera dibujada y navegación por
// secciones, la ficha con el lote dibujado, elegir el objeto que se subasta y los formularios de pujar y de crear.
// Solo payloads; las reglas están en systems/subastas.js.
const {
    ActionRowBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    escapeMarkdown,
} = require("discord.js");
const subastas = require("../systems/subastas");
const { fmtNumero, ts, recortar: recorte } = require("../core/formato");
const { paginaDeLista, filaPaginas } = require("./menuPaginado");
const { quitarMenciones } = require("../panelSonidos/v2");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const { cabeceraSeccion, indiceSecciones } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { filaObjeto, emojiPorTipo } = require("./tiendaComun");
const {
    COLOR_SUBASTAS,
    ID_PORTADA_SUBASTAS,
    VISTAS,
    ESTADO,
    CABECERA,
    metaCabeceraSubastas,
    metaFichaSubasta,
    botonAbrirSubasta,
    botonVolverSubastas,
} = require("./subastasComun");

const POR_PAGINA = 5;
const VACIA = {
    activas: "No hay subastas abiertas. ¡Subasta algo con ➕ Subastar!",
    pujas: "No has pujado en ninguna subasta abierta.",
    mias: "No has subastado nada todavía.",
};
const PIE = `-# Se puja con efectivo; si te superan, te lo devuelven al momento. Comisión del ${subastas.COMISION_PCT} % al vendedor.`;
const limpiarNombre = (valor) =>
    escapeMarkdown(quitarMenciones(String(valor ?? "")))
        .replace(/\s+/g, " ")
        .trim() || "Objeto sin nombre";
const limpiarDescripcion = (valor) =>
    escapeMarkdown(quitarMenciones(String(valor ?? "")))
        .replace(/\s+/g, " ")
        .trim();

function itemsDe(userId, vista) {
    if (vista === "pujas") return subastas.conPujasDe(userId);
    if (vista === "mias") return subastas.deVendedor(userId);
    return subastas.abiertas();
}

/** El resumen de una vista para la portada de secciones. */
function resumenVista(userId, vista) {
    const items = itemsDe(userId, vista);
    if (!items.length) return VACIA[vista];
    if (vista === "pujas") {
        const ganando = items.filter((s) => s.ganando).length;
        return `${items.length} ${items.length === 1 ? "puja" : "pujas"} · vas ganando en ${ganando}`;
    }
    if (vista === "mias") {
        const abiertas = items.filter((s) => s.estado === "abierta").length;
        return `${abiertas} ${abiertas === 1 ? "abierta" : "abiertas"} · ${items.length} en total`;
    }
    return `${items.length} ${items.length === 1 ? "subasta abierta" : "subastas abiertas"}`;
}

/** El texto de la fila de una subasta: número, objeto, puja, cierre y mínima, recortado a `max`. */
function textoFilaSubasta(s, vista, max = 340) {
    let nombre = limpiarNombre(s.nombre);
    const emoji = emojiPorTipo(s.tipo);
    const mayor = subastas.pujaMayor(s.id);
    const cerrada = vista === "mias" && s.estado !== "abierta";
    const armar = () => {
        if (cerrada) {
            const final = s.precio_final ? ` por **${fmtNumero(s.precio_final)}** 🪙` : "";
            return [`### #${s.id} · ${emoji} ${nombre}`, `-# ${ESTADO[s.estado] || s.estado}${final}`].join("\n");
        }
        const precio = mayor
            ? `Puja **${fmtNumero(mayor.cantidad)}** 🪙 · cierra ${ts(s.cierra)} · mínima **${fmtNumero(mayor.cantidad + s.incremento)}** 🪙`
            : `Salida **${fmtNumero(s.precio_inicial)}** 🪙 · sin pujas · cierra ${ts(s.cierra)}`;
        const extra = vista === "pujas" ? (s.ganando ? " · 🏆 vas ganando" : " · ⚠️ te han superado") : "";
        return [`### #${s.id} · ${emoji} ${nombre}`, `-# ${precio}${extra}`].join("\n");
    };
    let salida = armar();
    if (salida.length <= max) return salida;
    if (nombre.length > 12) {
        nombre = recorte(nombre, Math.max(12, nombre.length - (salida.length - max)));
        salida = armar();
    }
    return recorte(salida, max);
}

/** Cuántos caracteres puede ocupar cada fila sin pasar de los 4.000 de V2 (contando etiquetas y el resto). */
function presupuestoFilaSubastas({ titulo, fijo = 0, etiquetas, filas }) {
    return Math.max(40, Math.floor((4000 - titulo.length - fijo - etiquetas) / Math.max(1, filas)));
}

function filaVistas(vista) {
    const estilo = (x) => (x === vista ? ButtonStyle.Primary : ButtonStyle.Secondary);
    return fila(
        boton("subastas_vista_activas", VISTAS.activas, estilo("activas")),
        boton("subastas_vista_pujas", VISTAS.pujas, estilo("pujas")),
        boton("subastas_vista_mias", VISTAS.mias, estilo("mias")),
        boton("subastas_nueva", "➕ Subastar", ButtonStyle.Success),
    );
}

function filaPaginasSubastas(vista, pagina, total) {
    return fila(
        boton(`subastas_pag_${vista}_${pagina - 1}`, "◀", ButtonStyle.Secondary, pagina <= 0),
        boton(`subastas_pag_${vista}_${pagina + 1}`, "▶", ButtonStyle.Secondary, pagina >= total - 1),
        boton("subastas_info", "ℹ️ Info", ButtonStyle.Secondary),
    );
}

/** La lista de una vista: cabecera dibujada, sección con «◀ Secciones», una fila por subasta con «Abrir ▸» y las vistas. */
function buildListaSubastas(userId, vista = "activas", pagina = 0, aviso = "", { sinDibujo = false } = {}) {
    const v = VISTAS[vista] ? vista : "activas";
    const pag = paginaDeLista(itemsDe(userId, v), pagina, { tamano: POR_PAGINA });
    const total = pag.paginas;
    const p = pag.pagina;
    const trozo = pag.items;
    const avisoTexto = aviso ? recorte(String(aviso), 1200) : "";
    const detalle = total > 1 ? `${CABECERA.detalle} · página ${p + 1} de ${total}` : CABECERA.detalle;
    const titulo = `## ${CABECERA.titulo}\n-# ${detalle}`;
    const cabecera = cabeceraSeccion({ titulo: VISTAS[v], customId: ID_PORTADA_SUBASTAS });
    const filaV = filaVistas(v);
    const filaP = filaPaginasSubastas(v, p, total);
    const botones = trozo.map((s) => botonAbrirSubasta(s.id));
    const etiquetas = contarEtiquetas(botones) + contarEtiquetas(cabecera) + contarEtiquetas(filaV) + contarEtiquetas(filaP);
    const fijo = (avisoTexto ? avisoTexto.length + 2 : 0) + PIE.length + `### ${VISTAS[v]}\n-# Sección abierta`.length + 60;
    const presupuesto = presupuestoFilaSubastas({ titulo, fijo, etiquetas, filas: botones.length });
    const elementos = [cabecera];
    if (!trozo.length) elementos.push(texto(VACIA[v]));
    else trozo.forEach((s, i) => elementos.push(filaObjeto(textoFilaSubasta(s, v, presupuesto), botones[i])));
    elementos.push(texto(PIE));
    const imagen = sinDibujo
        ? null
        : metaCabeceraSubastas({
              titulo: CABECERA.titulo,
              detalle,
              prefijo: "subastas-lista",
              etiqueta: "cabecera de las subastas",
              descripcion: "Cabecera de la lista de subastas",
              animada: true,
              sinImagen: () => buildListaSubastas(userId, v, p, aviso, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_SUBASTAS,
        titulo,
        bloques: avisoTexto ? [avisoTexto] : [],
        elementos,
        filas: [filaV, filaP],
        ...(imagen ? { imagen } : {}),
    });
}

/** Alias de siempre de la lista de subastas. */
function pantallaSubastas(userId, vista = "activas", pagina = 0, aviso = "") {
    return buildListaSubastas(userId, vista, pagina, aviso);
}

/** El índice de secciones de subastas, al que vuelve «◀ Secciones». */
function pantallaPortadaSubastas(userId, aviso = "", { sinDibujo = false } = {}) {
    const entradas = Object.keys(VISTAS).map((id) => ({
        id,
        titulo: VISTAS[id],
        resumen: resumenVista(userId, id),
    }));
    const elementos = indiceSecciones({
        titulo: "🗂️ Secciones",
        intro: "Elige qué parte de la casa de subastas quieres ver.",
        entradas,
        customIdDe: (entrada) => `subastas_vista_${entrada.id}`,
    });
    const titulo = `## ${CABECERA.titulo}\n-# ${CABECERA.detalle}`;
    const avisoTexto = aviso ? recorte(String(aviso), 1200) : "";
    const imagen = sinDibujo
        ? null
        : metaCabeceraSubastas({
              prefijo: "subastas-portada",
              etiqueta: "cabecera de las subastas",
              descripcion: "Cabecera de la casa de subastas",
              sinImagen: () => pantallaPortadaSubastas(userId, aviso, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_SUBASTAS,
        titulo,
        bloques: avisoTexto ? [avisoTexto] : [],
        elementos,
        filas: [
            fila(boton("subastas_nueva", "➕ Subastar", ButtonStyle.Success), boton("subastas_info", "ℹ️ Info", ButtonStyle.Secondary)),
        ],
        ...(imagen ? { imagen } : {}),
    });
}

/** La explicación privada del botón ℹ️ Info. */
function pantallaInfoSubastas() {
    const cuerpo = [
        "Se puja con **efectivo** (no con el banco ni con el dinero negro): el importe se retiene y, si te superan, se te devuelve al momento.",
        "Una puja en los **2 últimos minutos** alarga el cierre 2 minutos, como mucho 30 en total.",
        `Puedes tener **${subastas.MAX_ABIERTAS}** subastas abiertas a la vez. Comisión del **${subastas.COMISION_PCT} %** al vendedor (mínimo 1).`,
        "Quien subasta puede **cancelar** mientras nadie haya pujado; si acaba sin pujas, el objeto vuelve a tu inventario.",
    ].join("\n\n");
    return pantalla({ color: COLOR_SUBASTAS, titulo: "## ℹ️ Cómo funcionan las subastas", bloques: [cuerpo], efimero: true });
}

/** Las líneas de datos de la ficha: salida, puja más alta, cierre, mínima solo abierta y ganador si lo hay. */
function datosFichaSubasta(s, { userId, abierta, mayor }) {
    const quien = (id) => (String(id) === String(userId) ? "ti" : `<@${id}>`);
    const lineas = [
        `🏷️ **Salida:** ${fmtNumero(s.precio_inicial)} 🪙 · **Incremento mínimo:** ${fmtNumero(s.incremento)} 🪙`,
        mayor
            ? `💰 **Puja más alta:** **${fmtNumero(mayor.cantidad)}** 🪙 de ${quien(mayor.userId)}`
            : `💰 **Puja más alta:** ${abierta ? "sin pujas todavía" : "sin pujas"}`,
    ];
    if (abierta) {
        lineas.push(`⏰ **Cierre:** ${ts(s.cierra)} · **Puja mínima:** **${fmtNumero(subastas.minimaPuja(s))}** 🪙`);
    } else if (s.estado === "cancelada") {
        if (s.cerrada_en) lineas.push(`✖️ **Cancelada:** ${ts(s.cerrada_en, "f")}`);
    } else {
        lineas.push(`⏰ **Cierre:** ${ts(s.cierra, "f")}`);
    }
    if (!abierta && s.ganador) lineas.push(`🏆 **Ganó:** ${quien(s.ganador)} por **${fmtNumero(s.precio_final)}** 🪙`);
    return lineas;
}

/** El cuerpo de la ficha recortado a `max` sin pasar de los 4.000 caracteres de V2. */
function cuerpoFichaSubasta(s, { userId, abierta, mayor, max }) {
    const descripcion = s.descripcion ? limpiarDescripcion(s.descripcion) : "";
    const lineas = datosFichaSubasta(s, { userId, abierta, mayor });
    const pie = [`-# Vende <@${s.vendedor}> · ${ESTADO[s.estado] || s.estado}`];
    if (abierta) pie.push("-# Una puja en los 2 últimos minutos alarga el cierre 2 minutos (como mucho 30).");
    const armar = (desc) => [...(desc ? [`*${desc}*`, ""] : []), ...lineas, "", ...pie].join("\n");
    let cuerpo = armar(descripcion);
    if (cuerpo.length > max) {
        const disponible = max - armar("").length - 4;
        cuerpo = disponible > 20 ? armar(recorte(descripcion, disponible)) : armar("");
    }
    return recorte(cuerpo, max);
}

/** La ficha de una subasta: lote dibujado, puja, mínima, cierre, vendedor y sus botones (#1323). */
function pantallaSubasta(userId, subastaId, aviso = "", { sinDibujo = false } = {}) {
    const s = subastas.obtener(subastaId);
    if (!s) return pantallaSubastas(userId, "activas", 0, "❌ Esa subasta no existe.");
    const mayor = subastas.pujaMayor(s.id);
    const abierta = s.estado === "abierta" && s.cierra > Date.now();
    const esMia = s.vendedor === String(userId);
    const botones = [];
    if (abierta && !esMia) botones.push(boton(`subastas_pujar_${s.id}`, "💰 Pujar", ButtonStyle.Success));
    if (abierta && esMia && !mayor) botones.push(boton(`subastas_cancelar_${s.id}`, "✖️ Cancelar", ButtonStyle.Danger));
    botones.push(
        boton(`subastas_ver_${s.id}`, "🔄 Actualizar", ButtonStyle.Secondary),
        botonVolverSubastas(esMia ? "mias" : "activas", "⬅️ Volver"),
    );
    const filaBotones = fila(...botones);
    const titulo = `## 🔨 #${s.id} · ${recorte(limpiarNombre(s.nombre), 180)}`;
    const miniatura = typeof s.imagen === "string" && /^https?:\/\//.test(s.imagen) ? s.imagen : null;
    const avisoTexto = aviso ? recorte(String(aviso), 1000) : "";
    const etiquetas = contarEtiquetas([filaBotones]);
    const maxCuerpo = Math.max(120, 4000 - titulo.length - (avisoTexto ? avisoTexto.length + 2 : 0) - etiquetas - 80);
    const cuerpo = cuerpoFichaSubasta(s, { userId, abierta, mayor, max: maxCuerpo });
    const imagen = sinDibujo
        ? null
        : metaFichaSubasta({
              subasta: s,
              sinImagen: () => pantallaSubasta(userId, subastaId, aviso, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_SUBASTAS,
        titulo,
        ...(miniatura ? { miniatura, conservarTitulo: true } : {}),
        bloques: avisoTexto ? [avisoTexto] : [],
        elementos: [texto(cuerpo)],
        filas: [filaBotones],
        ...(imagen ? { imagen } : {}),
    });
}

/** Las opciones del desplegable para elegir objeto, recortadas para que etiquetas y descripciones quepan. */
function opcionesObjeto(items, disponible) {
    const corte = Math.max(16, Math.min(100, Math.floor(disponible / (Math.max(1, items.length) * 2))));
    return items.map((o) => ({
        label: recorte(`${limpiarNombre(o.nombre)}${o.cantidad > 1 ? ` (x${o.cantidad})` : ""}`, corte),
        value: String(o.id),
        description: recorte(limpiarDescripcion(o.descripcion || o.rareza || "Objeto") || "Objeto", corte),
    }));
}

/** Elegir qué objeto del inventario subastar, al mismo estilo que la lista y la ficha. */
function pantallaElegirObjeto(objetos, pagina = 0, { sinDibujo = false } = {}) {
    const p = paginaDeLista(objetos, pagina);
    const total = p.total;
    const totalPaginas = p.paginas;
    const detalle = `${total} ${total === 1 ? "objeto" : "objetos"}${totalPaginas > 1 ? ` · página ${p.pagina + 1} de ${totalPaginas}` : ""}`;
    const titulo = `## ${CABECERA.titulo}\n-# ${detalle}`;
    const cabecera = cabeceraSeccion({ titulo: "➕ Subastar", customId: ID_PORTADA_SUBASTAS });
    const intro = objetos.length
        ? `Elige el objeto. Queda retenido hasta que acabe la subasta (24 o 48 horas). Puedes tener ${subastas.MAX_ABIERTAS} subastas abiertas.`
        : "No tienes objetos que se puedan subastar (los de protección contra robos no salen del inventario).";
    const filas = [];
    if (p.items.length) {
        const fijo = titulo.length + `### ➕ Subastar\n-# Sección abierta`.length + intro.length + 90;
        const disponible = Math.max(300, 4000 - fijo - (totalPaginas > 1 ? 120 : 80));
        filas.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("subastas_sel_objeto")
                    .setPlaceholder("Elige el objeto")
                    .addOptions(opcionesObjeto(p.items, disponible)),
            ),
        );
    }
    const paginas = filaPaginas("subastas_objetos_", p);
    if (paginas) filas.push(paginas);
    filas.push(new ActionRowBuilder().addComponents(boton("subastas_vista_mias", "⬅️ Volver")));
    const imagen = sinDibujo
        ? null
        : metaCabeceraSubastas({
              prefijo: "subastas-elegir",
              etiqueta: "cabecera de las subastas",
              descripcion: "Cabecera para elegir el objeto de una subasta",
              sinImagen: () => pantallaElegirObjeto(objetos, pagina, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_SUBASTAS,
        titulo,
        elementos: [cabecera, texto(intro)],
        filas,
        ...(imagen ? { imagen } : {}),
    });
}

const campo = (id, etiqueta, valor, max = 9) =>
    new ActionRowBuilder().addComponents(
        new TextInputBuilder()
            .setCustomId(id)
            .setLabel(etiqueta)
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(max)
            .setValue(valor),
    );

/** El formulario de pujar, con la puja mínima ya escrita. */
function modalPuja(s) {
    return new ModalBuilder()
        .setCustomId(`subastas_modal_puja_${s.id}`)
        .setTitle(recorte(`💰 Pujar por ${s.nombre}`, 45))
        .addComponents(campo("cantidad", `Cuánto pujas (mínimo ${fmtNumero(subastas.minimaPuja(s))})`, String(subastas.minimaPuja(s))));
}

/** El formulario de crear la subasta de un objeto. */
function modalCrear(objeto) {
    return new ModalBuilder()
        .setCustomId(`subastas_modal_crear_${objeto.id}`)
        .setTitle(recorte(`🔨 Subastar ${objeto.nombre}`, 45))
        .addComponents(
            campo("precio", "Precio de salida", "100"),
            campo("incremento", "Incremento mínimo entre pujas", "10"),
            campo("horas", "Duración en horas: 24 o 48", "24", 2),
        );
}

module.exports = {
    POR_PAGINA,
    buildListaSubastas,
    pantallaSubastas,
    pantallaPortadaSubastas,
    pantallaInfoSubastas,
    pantallaSubasta,
    pantallaElegirObjeto,
    modalPuja,
    modalCrear,
    textoFilaSubasta,
};
