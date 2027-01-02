// 🏦 Pantallas V2 del banco del panel admin (#1347): prompts de usuario, confirmaciones, resultados, ficha de
// búsqueda e historial global. Todas vuelven al banco; las operaciones, ids y auditoría viven en bank.js.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, UserSelectMenuBuilder } = require("discord.js");
const { fmtNumero } = require("../core/formato");
const {
    COLOR_ADMIN,
    COLOR_ERROR,
    COLOR_EXITO,
    COLOR_NEUTRO,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    filaVolver,
} = require("./pantallaAdmin");

const ID_BANCO = "paneladmin_bank_home";
const VOLVER_BANCO = "◀ Banco";
const COLOR_BUSQUEDA = 0x2980b9;
const COLOR_HISTORIAL = 0x8e44ad;

const PROMPTS = {
    paneladmin_bank_modificar: {
        titulo: "✏️ Modificar saldo",
        texto: "Selecciona el usuario a modificar:",
        selectId: "paneladmin_bank_modificar_select",
    },
    paneladmin_bank_resetear: {
        titulo: "🔄 Resetear usuario",
        texto: "Selecciona el usuario a resetear:",
        selectId: "paneladmin_bank_resetear_select",
    },
    paneladmin_bank_borrarhistorial: {
        titulo: "🗑️ Borrar historial",
        texto: "Selecciona el usuario cuyo historial quieres borrar:",
        selectId: "paneladmin_bank_borrarhistorial_select",
    },
};

const filaVolverBanco = () => filaVolver(ID_BANCO, VOLVER_BANCO);

/** Prompt con el selector de usuario de una de las tres acciones y vuelta al banco. */
function buildPromptUsuario(accion, gremio = "") {
    const def = PROMPTS[accion];
    const selector = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder().setCustomId(def.selectId).setPlaceholder("Selecciona usuario").setMinValues(1).setMaxValues(1),
    );
    return pantallaAdmin({
        seccion: "portada",
        titulo: `## ${def.titulo}`,
        gremio,
        sinDibujo: true,
        color: COLOR_ADMIN,
        bloques: [def.texto],
        filas: [selector, filaVolverBanco()],
    });
}

/** Confirmación de resetear la cuenta de una persona. */
function buildConfirmReset(userId, gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Confirmar reseteo?",
        detalle: `¿Resetear a <@${userId}>?`,
        confirmarId: `paneladmin_bank_confirm_reset_${userId}`,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });
}

/** Confirmación de borrar el historial de una persona. */
function buildConfirmBorrar(userId, gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Confirmar borrado?",
        detalle: `¿Borrar historial de <@${userId}>?`,
        confirmarId: `paneladmin_bank_confirm_borrar_${userId}`,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });
}

const buildResultadoReset = (userId, gremio = "") =>
    pantallaResultadoAdmin({
        titulo: "✅ Usuario reseteado",
        detalle: `<@${userId}> reseteado.`,
        color: COLOR_EXITO,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });

const buildResultadoBorrar = (userId, gremio = "") =>
    pantallaResultadoAdmin({
        titulo: "🗑️ Historial borrado",
        detalle: `Historial de <@${userId}> eliminado.`,
        color: COLOR_ERROR,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });

const buildSaldoActualizado = (userId, gremio = "") =>
    pantallaResultadoAdmin({
        titulo: "✅ Saldo actualizado",
        detalle: `Saldo actualizado para <@${userId}>.`,
        color: COLOR_EXITO,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });

const buildCancelada = (gremio = "") =>
    pantallaResultadoAdmin({
        titulo: "❌ Acción cancelada",
        color: COLOR_NEUTRO,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });

/** Error de una acción del banco, en V2 y con vuelta al banco. */
function buildError(titulo, detalle, gremio = "") {
    return pantallaResultadoAdmin({
        titulo: `❌ ${titulo}`,
        detalle,
        color: COLOR_ERROR,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });
}

/** Texto de la ficha de una persona: sus tres saldos y sus últimos movimientos (o el aviso de que no tiene cuenta). */
function textoResumenCuenta(datos, historial = []) {
    let desc = datos
        ? `💵 Efectivo: **${fmtNumero(datos.enMano)}**\n🏦 Banco: **${fmtNumero(datos.saldo)}**\n🥷 Dinero negro: **${fmtNumero(datos.negro || 0)}**`
        : "Sin datos bancarios.";
    if (historial.length) {
        desc +=
            "\n\nÚltimos movimientos:\n" +
            historial.map((h) => `• ${h.descripcion} (${h.cantidad > 0 ? "+" : ""}${h.cantidad})`).join("\n");
    }
    return desc;
}

/** Ficha de búsqueda de una persona, con color propio y vuelta al banco. */
function buildFichaUsuario({ tag, datos, historial = [], gremio = "" }) {
    return pantallaResultadoAdmin({
        titulo: `🔎 ${tag}`,
        detalle: textoResumenCuenta(datos, historial),
        color: COLOR_BUSQUEDA,
        volverId: ID_BANCO,
        volverEtiqueta: VOLVER_BANCO,
        gremio,
    });
}

/** Historial global: los movimientos de la página, con sus flechas y vuelta al banco. */
function buildHistorialGlobal({ historial = [], page = 0, maxPage = 0, gremio = "" }) {
    const lineas = historial.length
        ? historial
              .map((h) => {
                  const emoji = h.cantidad > 0 ? "🟢" : "🔴";
                  const cant = h.cantidad > 0 ? `+${h.cantidad}` : `${h.cantidad}`;
                  return `${emoji} **${cant}** — <@${h.userId}> — ${h.descripcion}`;
              })
              .join("\n")
        : "Sin movimientos.";
    const botones = [];
    if (page > 0) {
        botones.push(
            new ButtonBuilder()
                .setCustomId(`paneladmin_bank_historialglobal_page_${page - 1}`)
                .setLabel("⏮️")
                .setStyle(ButtonStyle.Secondary),
        );
    }
    if (page < maxPage) {
        botones.push(
            new ButtonBuilder()
                .setCustomId(`paneladmin_bank_historialglobal_page_${page + 1}`)
                .setLabel("⏭️")
                .setStyle(ButtonStyle.Secondary),
        );
    }
    const filas = [];
    if (botones.length) filas.push(new ActionRowBuilder().addComponents(...botones));
    filas.push(filaVolverBanco());
    return pantallaAdmin({
        seccion: "portada",
        titulo: "## 📜 Historial global",
        gremio,
        sinDibujo: true,
        color: COLOR_HISTORIAL,
        bloques: [lineas],
        pie: `-# Página ${page + 1}/${maxPage + 1}`,
        filas,
    });
}

module.exports = {
    ID_BANCO,
    VOLVER_BANCO,
    buildPromptUsuario,
    buildConfirmReset,
    buildConfirmBorrar,
    buildResultadoReset,
    buildResultadoBorrar,
    buildSaldoActualizado,
    buildCancelada,
    buildError,
    buildFichaUsuario,
    buildHistorialGlobal,
    textoResumenCuenta,
};
