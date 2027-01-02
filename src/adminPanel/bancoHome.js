// 🏦 Banco y economía: portada del banco del panel admin (#1346, #1347). Resumen de totales de solo lectura, una
// fila por acción con su botón, «Economía y depósito» y vuelta a la portada. Las acciones abren sus pantallas V2 en
// este mismo mensaje.
const { ButtonStyle } = require("discord.js");
const repoDinero = require("../repositorios/dinero");
const { fmtNumero } = require("../core/formato");
const { momentoMadrid, inicioDiaMadrid } = require("../core/zonaMadrid");
const { pantallaAdmin, indiceSecciones, filaBotones, boton, botonVolver, bloque } = require("./pantallaAdmin");

const ID = "paneladmin_bank_home";
const SIN_RESUMEN = "Sin resumen disponible";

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

function inicioDeHoy() {
    return new Date(inicioDiaMadrid(momentoMadrid(Date.now()).dia)).toISOString();
}

/** Resumen de solo lectura con los datos del banco de la portada antigua; si falla, texto neutro. */
function bloqueResumen() {
    try {
        const cuentas = repoDinero.totalCuentas();
        const banco = repoDinero.sumaBanco();
        const efectivo = repoDinero.sumaEfectivo();
        const total = repoDinero.totalMovimientos();
        const hoy = repoDinero.totalMovimientosDesde(inicioDeHoy());
        return bloque("📊 Resumen del banco", [
            `👥 Usuarios banco: ${fmtNumero(cuentas)} · 🏦 Total en banco: ${fmtNumero(banco)} 🪙 · 💵 Total en efectivo: ${fmtNumero(efectivo)} 🪙`,
            `📜 Movimientos: ${fmtNumero(total)} en total · ${fmtNumero(hoy)} hoy`,
        ]);
    } catch {
        return bloque("📊 Resumen del banco", SIN_RESUMEN);
    }
}

/** Portada del banco: resumen, las 5 acciones por filas, Economía y depósito y vuelta a la portada. */
function buildBancoHome(gremio = "") {
    return pantallaAdmin({
        seccion: "banco",
        gremio,
        elementos: [
            bloqueResumen(),
            ...indiceSecciones({
                titulo: "🗂️ Secciones",
                intro: "Elige qué quieres hacer en el banco.",
                entradas: ENTRADAS,
                customIdDe: (entrada) => entrada.customId,
            }),
        ],
        filas: [filaBotones(boton("paneladmin_cfg_economia", "🛡️ Economía y depósito", ButtonStyle.Primary), botonVolver())],
    });
}

module.exports = { ID, SIN_RESUMEN, buildBancoHome };
