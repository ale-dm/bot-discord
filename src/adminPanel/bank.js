// 🏦 Acciones del banco del panel admin (#1347): modificar saldo, resetear o borrar historial de una persona,
// buscar usuario e historial global. Las pantallas V2 viven en bankVistas.js; aquí siguen las operaciones, la
// auditoría y los customId de siempre.
const repo = require("../repositorios/dinero");
const dinero = require("../systems/dinero");
const adminAudit = require("../systems/adminAudit");
const { modalConCampos, usuarioElegido, opcionElegida } = require("./common");
const { responderPantallaAdmin } = require("./pantallaAdmin");
const vistas = require("./bankVistas");

// Dónde va el saldo que se modifica: efectivo, banco o dinero negro.
const DESTINOS_SALDO = [
    { label: "Efectivo", value: "efectivo" },
    { label: "Banco", value: "banco" },
    { label: "Dinero negro", value: "negro" },
];

const gremioDe = (interaction) => interaction.guild?.name || "";

/** Edita el mensaje del panel con una pantalla del banco (o abre en privado si Discord no deja editarlo). */
const enPanel = (interaction, construir) => responderPantallaAdmin(interaction, construir, { edicion: true });

/** Respuesta nueva privada en V2 (cuando un formulario no viene de un mensaje o el mensaje ya no se puede editar). */
const enPrivado = (interaction, construir) => responderPantallaAdmin(interaction, construir, { edicion: false, efimero: true });

/** Si la interacción (un formulario) se abrió desde un mensaje del panel, se puede editar ese mismo mensaje. */
const vieneDeMensaje = (interaction) => typeof interaction.isFromMessage === "function" && interaction.isFromMessage();

/**
 * Pinta el resultado de un formulario (o un error) donde corresponda: en el panel si se abrió desde su mensaje y se
 * puede editar; si no, en una respuesta privada nueva. El contenido ya se construyó antes, así que el respaldo no
 * repite la operación.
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

async function accionModificar(interaction) {
    await enPanel(interaction, () => vistas.buildPromptUsuario("paneladmin_bank_modificar", gremioDe(interaction)));
    return true;
}

async function accionResetear(interaction) {
    await enPanel(interaction, () => vistas.buildPromptUsuario("paneladmin_bank_resetear", gremioDe(interaction)));
    return true;
}

async function accionBorrarhistorial(interaction) {
    await enPanel(interaction, () => vistas.buildPromptUsuario("paneladmin_bank_borrarhistorial", gremioDe(interaction)));
    return true;
}

async function accionBuscarusuario(interaction) {
    const modal = modalConCampos("paneladmin_bank_buscarusuario_modal", "Buscar usuario", [
        { id: "busqueda_usuario", label: "Persona", tipo: "usuario" },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionHistorialglobal(interaction, id) {
    let page = 0;
    if (id.startsWith("paneladmin_bank_historialglobal_page_")) page = parseInt(id.split("_").pop(), 10) || 0;
    // 👁️ Abrir el historial global deja rastro (#402); pasar de página o refrescar, no.
    else adminAudit.logAdminAction({ guildId: interaction.guildId, actorId: interaction.user.id, action: "consulta.historial_global" });
    const pageSize = 10;
    const total = repo.totalMovimientos();
    const maxPage = Math.max(0, Math.ceil(total / pageSize) - 1);
    page = Math.min(Math.max(0, page), maxPage);
    const historial = repo.historialGlobal(pageSize, page * pageSize);
    await enPanel(interaction, () => vistas.buildHistorialGlobal({ historial, page, maxPage, gremio: gremioDe(interaction) }));
    return true;
}

async function accionConfirmReset(interaction, id) {
    const userId = id.replace("paneladmin_bank_confirm_reset_", "");
    // Como una cuenta nueva: el dinero inicial en efectivo, banco vacío y sin dinero negro.
    repo.resetearCuenta(userId, dinero.INICIAL);
    dinero.apuntar(userId, "admin", "Reseteo admin", 0);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "bank.user.reset",
        details: { userId },
    });
    await enPanel(interaction, () => vistas.buildResultadoReset(userId, gremioDe(interaction)));
    return true;
}

async function accionConfirmBorrar(interaction, id) {
    const userId = id.replace("paneladmin_bank_confirm_borrar_", "");
    repo.borrarHistorial(userId);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "bank.history.clear",
        details: { userId },
    });
    await enPanel(interaction, () => vistas.buildResultadoBorrar(userId, gremioDe(interaction)));
    return true;
}

async function accionPaneladminCancel(interaction) {
    await enPanel(interaction, () => vistas.buildCancelada(gremioDe(interaction)));
    return true;
}

const ACCIONES_BANCO = [
    [(id) => id === "paneladmin_bank_modificar", accionModificar],
    [(id) => id === "paneladmin_bank_resetear", accionResetear],
    [(id) => id === "paneladmin_bank_borrarhistorial", accionBorrarhistorial],
    [(id) => id === "paneladmin_bank_buscarusuario", accionBuscarusuario],
    [(id) => id === "paneladmin_bank_historialglobal" || id.startsWith("paneladmin_bank_historialglobal_page_"), accionHistorialglobal],
    [(id) => id.startsWith("paneladmin_bank_confirm_reset_"), accionConfirmReset],
    [(id) => id.startsWith("paneladmin_bank_confirm_borrar_"), accionConfirmBorrar],
    [(id) => id === "paneladmin_cancel", accionPaneladminCancel],
];

async function handleBankButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    for (const [encaja, accion] of ACCIONES_BANCO) {
        if (encaja(id)) return accion(interaction, id, guildId);
    }
    return false;
}

// Suma la cantidad al destino elegido (efectivo, banco o dinero negro) y lo deja en el historial y en el registro de admin.
async function modificarSaldo(interaction, userId) {
    const cantidad = parseInt(interaction.fields.getTextInputValue("cantidad"), 10);
    const tipo = opcionElegida(interaction.fields, "tipo");
    // "efectivo" (o el antiguo "enMano"), "banco" o "negro" (dinero negro, F-EC-06b).
    const destino = tipo.trim().toLowerCase();
    if (!["banco", "efectivo", "enmano", "negro"].includes(destino)) {
        await responderFormulario(interaction, () =>
            vistas.buildError("Tipo inválido", "Usa efectivo, banco o negro.", gremioDe(interaction)),
        );
        return true;
    }
    if (!Number.isInteger(cantidad)) {
        await responderFormulario(interaction, () =>
            vistas.buildError("Cantidad inválida", "Escribe un número entero, por ejemplo 100 o -50.", gremioDe(interaction)),
        );
        return true;
    }
    dinero.asegurarCuenta(userId);
    repo.sumarA(destino, cantidad, userId);
    dinero.apuntar(userId, "admin", `Modificación admin (${tipo})`, cantidad);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "bank.balance.modify",
        details: { userId, tipo, cantidad },
    });
    await responderFormulario(interaction, () => vistas.buildSaldoActualizado(userId, gremioDe(interaction)));
    return true;
}

// Busca por ID (17-19 dígitos) o por tag/usuario, sin distinguir mayúsculas.
async function buscarMiembro(interaction, query) {
    if (/^\d{17,19}$/.test(query)) return interaction.guild.members.fetch(query).catch(() => null);
    const minusculas = query.toLowerCase();
    return (
        interaction.guild.members.cache.find(
            (m) => m.user.tag.toLowerCase() === minusculas || m.user.username.toLowerCase() === minusculas,
        ) || null
    );
}

async function buscarUsuario(interaction) {
    const query = usuarioElegido(interaction.fields, "busqueda_usuario");
    const member = await buscarMiembro(interaction, query);
    if (!member) {
        await responderFormulario(interaction, () =>
            vistas.buildError("Usuario no encontrado", "Prueba con su @usuario o su ID.", gremioDe(interaction)),
        );
        return true;
    }
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "consulta.buscar_usuario",
        details: { userId: member.id },
    });
    const datos = repo.resumenCuenta(member.id);
    const historial = repo.ultimosMovimientos(member.id, 5);
    await responderFormulario(interaction, () =>
        vistas.buildFichaUsuario({ tag: member.user.tag, datos, historial, gremio: gremioDe(interaction) }),
    );
    return true;
}

async function handleBankModal(interaction) {
    const id = interaction.customId;
    if (id.startsWith("paneladmin_bank_modificar_modal_")) {
        return modificarSaldo(interaction, id.replace("paneladmin_bank_modificar_modal_", ""));
    }
    if (id === "paneladmin_bank_buscarusuario_modal") return buscarUsuario(interaction);
    return false;
}

async function seleccionarReset(interaction) {
    const userId = interaction.values[0];
    await enPanel(interaction, () => vistas.buildConfirmReset(userId, gremioDe(interaction)));
    return true;
}

async function seleccionarBorrar(interaction) {
    const userId = interaction.values[0];
    await enPanel(interaction, () => vistas.buildConfirmBorrar(userId, gremioDe(interaction)));
    return true;
}

async function handleBankUserSelect(interaction) {
    if (interaction.customId === "paneladmin_bank_modificar_select") {
        const userId = interaction.values[0];
        const modal = modalConCampos(`paneladmin_bank_modificar_modal_${userId}`, "Modificar saldo", [
            { id: "cantidad", label: "Cantidad (+ o -)", placeholder: "100 o -50" },
            { id: "tipo", label: "Destino del saldo", tipo: "opciones", opciones: DESTINOS_SALDO },
        ]);
        await interaction.showModal(modal);
        return true;
    }
    if (interaction.customId === "paneladmin_bank_resetear_select") return seleccionarReset(interaction);
    if (interaction.customId === "paneladmin_bank_borrarhistorial_select") return seleccionarBorrar(interaction);
    return false;
}

module.exports = { handleBankButton, handleBankModal, handleBankUserSelect };
