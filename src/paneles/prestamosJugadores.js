// 🤝 Pantallas de /prestamo (#520, #1314, #1324): la portada por secciones (préstamo del Duende y entre
// jugadores), la lista de préstamos entre jugadores por filas con «Abrir ▸» y la explicación de ℹ️ Info. La ficha
// con su dibujo, el DM de propuesta y el formulario de pagar una parte viven en prestamosFicha.js (#1325).
// Solo payloads; las reglas están en systems/prestamos*.
const { ButtonStyle } = require("discord.js");
const prestamos = require("../systems/prestamosJugadores");
const prestamosDuende = require("../systems/prestamos");
const { fmtNumero, ts, recortar: recorte } = require("../core/formato");
const { paginaDeLista } = require("./menuPaginado");
const { boton, texto, contarEtiquetas, fila } = require("./v2Comun");
const { fila: filaSeccion, bloque, cabeceraSeccion } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { filaObjeto } = require("./tiendaComun");
const { COLOR_PRESTAMOS, ID_PORTADA_PRESTAMOS, CABECERA, ESTADO, metaCabeceraPrestamos, botonAbrirPrestamo } = require("./prestamosComun");
const { pantallaPrestamoDe, dmPropuesta, modalPagar } = require("./prestamosFicha");

const POR_PAGINA = 4;
const AVISO_VACIO = "No tienes préstamos entre jugadores. Propón uno con `/prestamo proponer`.";
const PIE_PORTADA = "-# El Duende te ofrece préstamos por el chat. Propón uno a otra persona con `/prestamo proponer`.";
/** Los préstamos abiertos y los últimos cerrados de `userId`, en el orden en que se listan. */
function itemsDe(userId) {
    const { dados, recibidos } = prestamos.deUsuario(userId);
    return [...recibidos, ...dados, ...prestamos.historial(userId, 10)];
}

function recuentoAbiertos(userId) {
    const { dados, recibidos } = prestamos.deUsuario(userId);
    const pendientes = [...recibidos, ...dados].filter((p) => p.estado === "propuesto").length;
    return { recibidos, dados, pendientes };
}

/** «#3 · De <@id> · 1.000 🪙 al 10 % · 🟢 activo · vence … · faltan …» en la cabecera y el resumen de la fila. */
function resumenFila(p) {
    const partes = [`${fmtNumero(p.cantidad)} 🪙 al ${p.interes_pct} %`, ESTADO[p.estado] || p.estado];
    if (p.estado === "propuesto") partes.push(`caduca ${ts(p.creado_en + prestamos.CADUCA_PROPUESTA_MS)}`);
    else if (["activo", "deuda"].includes(p.estado)) {
        if (p.vence_en) partes.push(`vence ${ts(p.vence_en)}`);
        if (p.falta > 0) partes.push(`faltan **${fmtNumero(p.falta)}** 🪙`);
    }
    return partes.join(" · ");
}

/** El texto de la fila de un préstamo entre jugadores, recortado a `max` sin cortar la mención de la cabecera. */
function textoFilaPrestamo(p, userId, max = 380) {
    const deQuien = p.prestatario === String(userId) ? `De <@${p.prestamista}>` : `A <@${p.prestatario}>`;
    const cabecera = `### #${p.id} · ${deQuien}`;
    const salida = `${cabecera}\n-# ${resumenFila(p)}`;
    if (salida.length <= max) return salida;
    return `${cabecera}\n-# ${recorte(resumenFila(p), Math.max(20, max - cabecera.length - 5))}`;
}

/** El resumen de la sección 🤝 Entre jugadores en la portada. */
function resumenJugadores(userId) {
    const { recibidos, dados, pendientes } = recuentoAbiertos(userId);
    const abiertos = recibidos.length + dados.length;
    if (!abiertos) {
        const cerrados = Math.max(0, itemsDe(userId).length);
        if (!cerrados) return "No tienes préstamos entre jugadores.";
        return `${cerrados} ${cerrados === 1 ? "préstamo cerrado" : "préstamos cerrados"}`;
    }
    const partes = [
        `${recibidos.length} ${recibidos.length === 1 ? "recibido" : "recibidos"}`,
        `${dados.length} ${dados.length === 1 ? "dado" : "dados"}`,
    ];
    if (pendientes) partes.push(`${pendientes} ${pendientes === 1 ? "propuesta pendiente" : "propuestas pendientes"}`);
    return partes.join(" · ");
}

/** El resumen de la sección 🧙 Préstamo del Duende: lo que debe y qué pasa al vencer. */
function resumenDuende(duende) {
    if (!duende) return "No tienes ningún préstamo del Duende.";
    if (duende.estado === "deuda") {
        return [
            `Debes **${fmtNumero(duende.falta)}** 🪙 · vencido`,
            "Se va cobrando de lo que ganes. Hasta saldarlo, ni otro préstamo ni apuestas con el Duende.",
        ];
    }
    return [
        `Debes **${fmtNumero(duende.falta)}** 🪙 · vence ${ts(duende.vence_en)}`,
        "Si no lo pagas, se cobra solo del efectivo y del banco.",
    ];
}

/** Los datos de la cabecera dibujada de la lista: recibidos y dados abiertos, y propuestas pendientes. */
function datosCabeceraLista(userId) {
    const { recibidos, dados, pendientes } = recuentoAbiertos(userId);
    const titulo =
        `${recibidos.length} ${recibidos.length === 1 ? "RECIBIDO" : "RECIBIDOS"} · ` +
        `${dados.length} ${dados.length === 1 ? "DADO" : "DADOS"}`;
    const detalle = pendientes
        ? `${pendientes} ${pendientes === 1 ? "propuesta pendiente de aceptar" : "propuestas pendientes de aceptar"}`
        : "Sin propuestas pendientes";
    return { titulo, detalle };
}

/** La portada de /prestamo: cabecera dibujada, secciones y el préstamo del Duende con «Devolver». */
function pantallaPortadaPrestamos(userId, aviso = "", { sinDibujo = false } = {}) {
    const duende = prestamosDuende.abierto(userId);
    const botonDevolver = duende ? boton("prest_devolver", "Devolver", ButtonStyle.Success) : null;
    const elementos = [
        bloque("🗂️ Secciones", "Elige qué parte de tus préstamos quieres ver."),
        filaSeccion({ titulo: "🧙 Préstamo del Duende", resumen: resumenDuende(duende), boton: botonDevolver }),
        filaSeccion({
            titulo: "🤝 Entre jugadores",
            resumen: resumenJugadores(userId),
            boton: boton("prest_entre", "Abrir ▸", ButtonStyle.Secondary),
        }),
        texto(PIE_PORTADA),
    ];
    const titulo = `## ${CABECERA.titulo}\n-# ${CABECERA.detalle}`;
    const avisoTexto = aviso ? recorte(String(aviso), 1200) : "";
    const imagen = sinDibujo
        ? null
        : metaCabeceraPrestamos({
              prefijo: "prestamos-portada",
              etiqueta: "cabecera de los préstamos",
              descripcion: "Cabecera de los préstamos",
              animada: true,
              sinImagen: () => pantallaPortadaPrestamos(userId, aviso, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_PRESTAMOS,
        titulo,
        bloques: avisoTexto ? [avisoTexto] : [],
        elementos,
        ...(imagen ? { imagen } : {}),
    });
}

/** La sección 🤝 Entre jugadores: una fila por préstamo con «Abrir ▸», páginas y ℹ️ Info. */
function pantallaPrestamos(userId, aviso = "", pagina = 0, { sinDibujo = false } = {}) {
    const pag = paginaDeLista(itemsDe(userId), pagina, { tamano: POR_PAGINA });
    const total = pag.paginas;
    const p = pag.pagina;
    const trozo = pag.items;
    const cab = datosCabeceraLista(userId);
    const detalle = total > 1 ? `${cab.detalle} · página ${p + 1} de ${total}` : cab.detalle;
    const titulo = `## ${CABECERA.titulo}\n-# ${cab.titulo} · ${detalle}`;
    const avisoTexto = aviso ? recorte(String(aviso), 1200) : "";
    const cabecera = cabeceraSeccion({ titulo: "🤝 Entre jugadores", customId: ID_PORTADA_PRESTAMOS });
    const nav = fila(
        boton(`prest_pag_${p - 1}`, "◀", ButtonStyle.Secondary, p <= 0),
        boton(`prest_pag_${p + 1}`, "▶", ButtonStyle.Secondary, p >= total - 1),
        boton("prest_info", "ℹ️ Info", ButtonStyle.Secondary),
    );
    const botones = trozo.map((x) => botonAbrirPrestamo(x.id));
    const etiquetas = contarEtiquetas(botones) + contarEtiquetas(cabecera) + contarEtiquetas(nav);
    const fijo = (avisoTexto ? avisoTexto.length + 2 : 0) + "### 🤝 Entre jugadores\n-# Sección abierta".length + 80;
    const presupuesto = Math.max(60, Math.floor((4000 - titulo.length - fijo - etiquetas) / Math.max(1, botones.length)));
    const elementos = [cabecera];
    if (!trozo.length) elementos.push(texto(AVISO_VACIO));
    else trozo.forEach((x, i) => elementos.push(filaObjeto(textoFilaPrestamo(x, userId, presupuesto), botones[i])));
    const imagen = sinDibujo
        ? null
        : metaCabeceraPrestamos({
              titulo: cab.titulo,
              detalle,
              prefijo: "prestamos-entre-jugadores",
              etiqueta: "cabecera de los préstamos entre jugadores",
              descripcion: "Cabecera de los préstamos entre jugadores",
              sinImagen: () => pantallaPrestamos(userId, aviso, p, { sinDibujo: true }),
          });
    return pantalla({
        color: COLOR_PRESTAMOS,
        titulo,
        bloques: avisoTexto ? [avisoTexto] : [],
        elementos,
        filas: [nav],
        ...(imagen ? { imagen } : {}),
    });
}

/** La explicación privada del botón ℹ️ Info de los préstamos. */
function pantallaInfoPrestamos() {
    const cuerpo = [
        `**Préstamo del Duende:** te presta de ${prestamosDuende.MIN} a ${fmtNumero(prestamosDuende.MAX)} 🪙, uno a la vez, y devuelves un ${prestamosDuende.INTERES} % más en ${prestamosDuende.PLAZO_DIAS} días. Al vencer se cobra solo del efectivo y luego del banco; lo que no llegue queda como deuda y se va cobrando de lo que ganes. Hasta saldarla, ni otro préstamo ni apuestas con el Duende.`,
        "**Entre jugadores:** propón uno con `/prestamo proponer` (de 1 a 30 días y hasta el 50 % de interés, como mucho el 25 % de tu banco). El dinero va de banco a banco; quien debe puede pagar antes, todo o una parte, del efectivo. Al vencer se cobra solo del banco y luego del efectivo.",
        "Cada persona puede tener 5 préstamos dados o propuestos y deber 3 a la vez. Las propuestas caducan a las 24 horas.",
    ].join("\n\n");
    return pantalla({ color: COLOR_PRESTAMOS, titulo: "## ℹ️ Cómo funcionan los préstamos", bloques: [cuerpo], efimero: true });
}

/** La ficha de un préstamo: si no existe o no es de quien la abre, vuelve a su lista con el aviso. */
function pantallaPrestamo(userId, id, aviso = "", opciones = {}) {
    const p = prestamos.obtener(id);
    if (!p || (p.prestamista !== String(userId) && p.prestatario !== String(userId))) {
        return pantallaPrestamos(userId, "❌ Ese préstamo no es tuyo.");
    }
    return pantallaPrestamoDe(userId, p, aviso, opciones);
}

module.exports = {
    POR_PAGINA,
    pantallaPortadaPrestamos,
    pantallaPrestamos,
    pantallaInfoPrestamos,
    pantallaPrestamo,
    dmPropuesta,
    modalPagar,
    textoFilaPrestamo,
};
