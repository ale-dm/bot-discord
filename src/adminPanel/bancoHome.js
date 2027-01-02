// 🏦 Banco y economía: pantalla intermedia de la portada del panel admin (#1346). Reúne las 5 acciones de siempre
// para que sigan a dos pulsaciones; la fase 3 (#1347) la convertirá en el banco por filas.
const { pantallaAdmin, indiceSecciones, filaVolver } = require("./pantallaAdmin");

const ID = "paneladmin_bank_home";

const ENTRADAS = [
    {
        customId: "paneladmin_bank_modificar",
        titulo: "✏️ Modificar saldo",
        resumen: "Suma o resta monedas a efectivo, banco o dinero negro",
    },
    {
        customId: "paneladmin_bank_resetear",
        titulo: "🔄 Resetear usuario",
        resumen: "Deja la cuenta como nueva, con el dinero inicial en efectivo",
    },
    {
        customId: "paneladmin_bank_borrarhistorial",
        titulo: "🗑️ Borrar historial",
        resumen: "Borra los movimientos de una persona",
    },
    {
        customId: "paneladmin_bank_historialglobal",
        titulo: "📜 Historial global",
        resumen: "Los últimos movimientos de todo el servidor",
    },
    {
        customId: "paneladmin_bank_buscarusuario",
        titulo: "🔎 Buscar usuario",
        resumen: "Efectivo, banco, dinero negro y últimos movimientos de alguien",
    },
];

/** Pantalla intermedia de 🏦 Banco y economía, con una fila por acción y vuelta a la portada. */
function buildBancoHome(gremio = "") {
    return pantallaAdmin({
        seccion: "banco",
        gremio,
        elementos: indiceSecciones({
            titulo: "🗂️ Secciones",
            intro: "Elige qué quieres hacer en el banco.",
            entradas: ENTRADAS,
            customIdDe: (entrada) => entrada.customId,
        }),
        filas: [filaVolver()],
    });
}

module.exports = { ID, buildBancoHome };
