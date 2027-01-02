// 🗣️ Vistas V2 de Config Global → 🤖 Duende → Pronunciación (#1355): una fila por entrada (escrito → pronunciado)
// con su acción, paginación, selector heredado, confirmación al quitar y vuelta a la lista.
const { ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const vozDiccionario = require("../../systems/vozDiccionario");
const { recortar } = require("../../core/formato");
const { paginaDeLista } = require("../../paneles/menuPaginado");
const {
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginas,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PREFIJO = "paneladmin_cfg_duende_dicc";
const PAGINAS = `${PREFIJO}_p_`;
const PREFIJO_EDITAR_FILA = `${PREFIJO}_editrow_`;
const PREFIJO_CONFIRMAR = `${PREFIJO}_removeok_`;
const PREFIJO_CANCELAR = `${PREFIJO}_removecancel_`;
const MAX_POR_PAGINA = 5;
const PRESUPUESTO_LISTA = 2200;

const INTRO =
    "Diccionario por servidor para que la voz diga bien nombres y motes. Se aplica a lo que se oye en /voz, " +
    "🗣️ Decir y el Duende por voz; lo que se ve sigue con el texto original.";
const TOPE =
    `Máximo **${vozDiccionario.MAX_ENTRADAS}** entradas (de ${vozDiccionario.MAX_ESCRITO} y ` +
    `${vozDiccionario.MAX_PRONUNCIADO} caracteres).`;

const datosEntrada = (e) => ({ titulo: `🗣️ ${e.escrito} → ${e.pronunciado}`, resumen: "" });
const textoFilaEntrada = (e) => textoFilaAdmin(datosEntrada(e));
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: textoFilaEntrada };

const filaEntrada = (e) =>
    fila({
        ...datosEntrada(e),
        boton: boton(`${PREFIJO_EDITAR_FILA}${e.id}`, "✏️ Cambiar", ButtonStyle.Secondary),
    });

/** Pantalla principal del diccionario: filas con su acción por entrada, paginada y con vuelta. */
function buildDiccionarioPanel(guildId, { pagina = 0, aviso = "", gremio = "" } = {}) {
    const lista = vozDiccionario.listar(guildId);
    const pag = paginarFilasAdmin(lista, pagina, OPCIONES_LISTA);
    const bloques = [aviso, INTRO, TOPE, ...(lista.length ? [] : ["Todavía no hay entradas: la voz suena igual que siempre."])].filter(
        Boolean,
    );
    const filas = [
        filaBotones(
            boton(`${PREFIJO}_add`, "➕ Añadir", ButtonStyle.Primary, lista.length >= vozDiccionario.MAX_ENTRADAS),
            boton(`${PREFIJO}_edit`, "✏️ Cambiar", ButtonStyle.Secondary, !lista.length),
            boton(`${PREFIJO}_remove`, "🗑️ Quitar", ButtonStyle.Danger, !lista.length),
            boton(PREFIJO, "🔄 Refrescar", ButtonStyle.Primary),
        ),
        filaBotones(
            boton("paneladmin_cfg_duende", "◀ Duende", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🗣️ Pronunciación",
        tituloDibujo: "PRONUNCIACIÓN",
        detalle: "Cómo suena cada palabra en la voz",
        gremio,
        bloques,
        elementos: pag.items.map(filaEntrada),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Selector heredado para cambiar o quitar una entrada, por páginas de 25 (conserva sus customId). */
function buildElegirEntrada(guildId, modo, pagina = 0, { gremio = "" } = {}) {
    const lista = vozDiccionario.listar(guildId);
    const pag = paginaDeLista(lista, pagina);
    const editando = modo === "edit";
    const filas = [];
    if (lista.length) {
        const menu = new StringSelectMenuBuilder()
            .setCustomId(`${PREFIJO}_${modo}_sel`)
            .setPlaceholder(editando ? "Entrada a cambiar" : "Entrada a quitar")
            .addOptions(pag.items.map((e) => ({ label: recortar(`${e.escrito} → ${e.pronunciado}`, 100), value: String(e.id) })));
        filas.push(filaBotones(menu));
        const paginas = filaPaginas(`${PREFIJO}_${modo}_p_`, pag);
        if (paginas) filas.push(paginas);
    }
    filas.push(filaBotones(boton(PREFIJO, "◀ Pronunciación", ButtonStyle.Secondary)));
    const indicacion = editando
        ? "Elige qué entrada cambiar: se abrirá con sus valores actuales."
        : "Elige qué entrada quitar del diccionario.";
    return pantallaAdmin({
        seccion: "config",
        titulo: editando ? "## ✏️ Cambiar una entrada" : "## 🗑️ Quitar una entrada",
        sinDibujo: true,
        gremio,
        bloques: [lista.length ? indicacion : "No hay entradas en el diccionario."],
        filas,
    });
}

/** Confirmación V2 al quitar una entrada, con cancelar y vuelta a la lista. */
function buildConfirmarQuitar(entrada, { gremio = "" } = {}) {
    return pantallaConfirmacionAdmin({
        titulo: "¿Quitar entrada?",
        detalle: `¿Quitar **${entrada.escrito}** → «${entrada.pronunciado}»? Solo cambia lo que se oye en voz.`,
        confirmarId: `${PREFIJO_CONFIRMAR}${entrada.id}`,
        confirmarEtiqueta: "🗑️ Sí, quitar",
        cancelarId: `${PREFIJO_CANCELAR}${entrada.id}`,
        cancelarEtiqueta: "❌ Cancelar",
        volverId: PREFIJO,
        volverEtiqueta: "◀ Pronunciación",
        gremio,
    });
}

module.exports = {
    PREFIJO,
    PAGINAS,
    PREFIJO_EDITAR_FILA,
    PREFIJO_CONFIRMAR,
    PREFIJO_CANCELAR,
    OPCIONES_LISTA,
    buildDiccionarioPanel,
    buildElegirEntrada,
    buildConfirmarQuitar,
};
