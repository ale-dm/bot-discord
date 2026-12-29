// 📋 Sonidos del servidor para el panel nuevo (#858): filtrar por categoría, ordenar y paginar.
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const orden = require("../systems/sonidos/orden");
const { POR_PAGINA, ORDENES, ordenValido } = require("./constantes");
const { paginaDeLista } = require("../paneles/menuPaginado");

/** ¿Existe esa categoría en el servidor? Vacío = todas y SIN_CATEGORIA = las sin categoría. */
function categoriaValida(guildId, categoria) {
    const c = String(categoria ?? "");
    if (!c) return true;
    if (c === ajustes.SIN_CATEGORIA) return true;
    return ajustes.categorias(guildId).includes(c);
}

/** Deja la vista en su forma válida: categoría existente (o todas), orden conocido y página entera ≥ 0. */
function normalizarVista(guildId, vista = {}) {
    const categoria = categoriaValida(guildId, vista.categoria) ? String(vista.categoria ?? "") : "";
    const ordenFinal = ordenValido(vista.orden);
    const pagina = Math.max(0, Math.trunc(Number(vista.pagina) || 0));
    return { pagina, categoria, orden: ordenFinal };
}

function ordenarLista(guildId, lista, clave) {
    if (clave === "usados") return orden.ordenar(guildId, lista);
    if (clave === "fecha") return [...lista].sort((a, b) => Number(b.creado_en) - Number(a.creado_en) || b.id - a.id);
    return lista;
}

/** La vista ajustada a las páginas que existen, con los sonidos de esa página. */
function preparar(guildId, vista = {}) {
    const base = normalizarVista(guildId, vista);
    const filtrados = sonidos.listar(guildId, { categoria: base.categoria || null });
    const todos = ordenarLista(guildId, filtrados, base.orden);
    const pag = paginaDeLista(todos, base.pagina, { tamano: POR_PAGINA });
    const pagina = pag.pagina;
    return {
        vista: { ...base, pagina },
        items: pag.items,
        total: todos.length,
        paginas: pag.paginas,
        ordenTexto: ORDENES[base.orden].texto,
    };
}

module.exports = { categoriaValida, normalizarVista, ordenarLista, preparar };
