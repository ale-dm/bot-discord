// Regla pura de impuestos de ingreso: tipos excluidos, porcentaje por defecto y reparto por tramos. Sin BD, para
// compartirla con systems/premios/calculo (el script de simulacro lee la BD en solo lectura y no puede cargar core/db).
const TIPOS_EXCLUIDOS = ["transferencia", "banco", "admin", "prestamo"];
const PORCENTAJE_POR_DEFECTO = 5;

/** El impuesto (entero, hacia abajo) de `cantidad` según el `porcentaje` base de la regla y sus `tramos` extra. */
function impuestoConTramos(porcentaje, tramos, cantidad) {
    const todos = [{ desde: 0, porcentaje }, ...(tramos || [])];
    if (todos.length === 1) return Math.floor((cantidad * porcentaje) / 100);
    let total = 0;
    todos.forEach((t, i) => {
        const hasta = i + 1 < todos.length ? todos[i + 1].desde : Infinity;
        const parte = Math.max(0, Math.min(cantidad, hasta) - t.desde);
        total += (parte * t.porcentaje) / 100;
    });
    return Math.floor(total);
}

module.exports = { TIPOS_EXCLUIDOS, PORCENTAJE_POR_DEFECTO, impuestoConTramos };
