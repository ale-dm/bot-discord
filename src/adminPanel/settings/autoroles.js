// ⚙️ Config Global → 🎭 Autoroles (#539 y #1357): los roles que aparecen en /autoroles, con etiqueta, emoji y grupo
// exclusivo. La pantalla va en Components V2 por filas con su acción para quitar; el alta y la baja por formulario se
// conservan, y quitar pide confirmación y vuelve a la misma página. Los permisos y la jerarquía se comprueban al guardar.
const { MessageFlags } = require("discord.js");
const autoroles = require("../../systems/autoroles");
const { rolAsignable } = require("../../discord/rolesAutoroles");
const { modalConCampos, rolesElegidos } = require("../common");
const { guardarAuditado } = require("./guardar");
const { responderPantallaAdmin, responderFormulario } = require("../pantallaAdmin");
const { paginaDeId } = require("../../paneles/menuPaginado");
const {
    PREFIJO,
    PAGINAS,
    PREFIJO_QUITAR,
    PREFIJO_CONFIRMAR,
    PREFIJO_CANCELAR,
    buildAutorolesPanel,
    paginaDeAutorol,
    buildConfirmarQuitarAutorol,
} = require("./autorolesVista");

const gremioDe = (interaction) => interaction.guild?.name || "";
const PREFIJO_ROL = "([A-Za-z0-9-]+)";

async function mostrarAutoroles(interaction, { pagina = 0, aviso = "" } = {}) {
    await responderPantallaAdmin(
        interaction,
        () => buildAutorolesPanel(interaction.guildId, { pagina, aviso, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
    return true;
}

async function abrirModalAnadir(interaction) {
    await interaction.showModal(
        modalConCampos(`${PREFIJO}_add_modal`, "Añadir autorol", [
            { id: "rol", label: "Rol", tipo: "rol" },
            { id: "etiqueta", label: "Etiqueta (vacío = nombre del rol)", required: false, maxLength: autoroles.MAX_ETIQUETA },
            { id: "emoji", label: "Emoji (opcional)", required: false, maxLength: 8 },
            { id: "grupo", label: "Grupo exclusivo (opcional)", required: false, maxLength: autoroles.MAX_GRUPO },
        ]),
    );
    return true;
}

const respuestaError = (interaction, texto) => interaction.reply({ content: texto, flags: MessageFlags.Ephemeral });

async function guardarAnadir(interaction, id, guildId) {
    const roleId = rolesElegidos(interaction.fields, "rol")[0];
    if (!roleId) {
        await respuestaError(interaction, "❌ Elige un rol.");
        return true;
    }
    const check = rolAsignable(interaction.guild, roleId);
    if (!check.ok) {
        await respuestaError(interaction, `❌ ${check.motivo}`);
        return true;
    }
    const campo = (nombre) => String(interaction.fields.getTextInputValue(nombre) || "").trim();
    const r = autoroles.anadir(guildId, {
        roleId,
        etiqueta: campo("etiqueta") || check.role.name,
        emoji: campo("emoji"),
        grupo: campo("grupo"),
    });
    if (!r.ok) {
        await respuestaError(interaction, `❌ ${r.motivo}`);
        return true;
    }
    guardarAuditado(guildId, interaction.user.id, "settings.autoroles.update", {
        "autoroles.lista": JSON.stringify(r.lista),
    });
    const pagina = paginaDeAutorol(guildId, roleId);
    const aviso = `✅ **${check.role.name}** añadido al menú de autoroles.`;
    await responderFormulario(interaction, () => buildAutorolesPanel(guildId, { pagina, aviso, gremio: gremioDe(interaction) }));
    return true;
}

async function abrirModalQuitar(interaction, guildId) {
    if (!autoroles.lista(guildId).length) {
        await respuestaError(interaction, "❌ No hay roles en el menú.");
        return true;
    }
    await interaction.showModal(
        modalConCampos(`${PREFIJO}_remove_modal`, "Quitar autorol", [{ id: "rol", label: "Rol a quitar del menú", tipo: "rol" }]),
    );
    return true;
}

async function guardarQuitar(interaction, id, guildId) {
    const roleId = rolesElegidos(interaction.fields, "rol")[0];
    if (!roleId) {
        await respuestaError(interaction, "❌ Elige un rol.");
        return true;
    }
    const autorol = autoroles.lista(guildId).find((f) => f.roleId === roleId);
    if (!autorol) {
        await respuestaError(interaction, "❌ Ese rol no está en el menú.");
        return true;
    }
    const pagina = paginaDeAutorol(guildId, roleId);
    await responderFormulario(interaction, () => buildConfirmarQuitarAutorol(autorol, { pagina, gremio: gremioDe(interaction) }));
    return true;
}

/** Quita un autorol tras confirmar, con su auditoría y vuelta a la misma página de la lista. */
async function confirmarQuitar(interaction, roleId, pagina) {
    const guildId = interaction.guildId;
    const r = autoroles.quitar(guildId, roleId);
    if (!r.ok) {
        await mostrarAutoroles(interaction, { pagina, aviso: `❌ ${r.motivo}` });
        return true;
    }
    guardarAuditado(guildId, interaction.user.id, "settings.autoroles.update", {
        "autoroles.lista": JSON.stringify(r.lista),
    });
    await mostrarAutoroles(interaction, { pagina, aviso: "✅ Rol quitado del menú de autoroles." });
    return true;
}

async function cancelarQuitar(interaction, pagina) {
    await mostrarAutoroles(interaction, { pagina, aviso: "❌ No se ha quitado nada." });
    return true;
}

/** Botones dinámicos de Autoroles: filas para quitar, confirmaciones, cancelaciones y páginas. */
async function handleAutorolesButton(interaction) {
    const id = interaction.customId || "";
    const guildId = interaction.guildId;
    const pagina = paginaDeId(PAGINAS, id);
    if (pagina !== null) {
        await mostrarAutoroles(interaction, { pagina });
        return true;
    }
    const quitar = new RegExp(`^${PREFIJO_QUITAR}${PREFIJO_ROL}$`).exec(id);
    if (quitar) {
        const autorol = autoroles.lista(guildId).find((f) => f.roleId === quitar[1]);
        if (!autorol) {
            await mostrarAutoroles(interaction, { aviso: "❌ Ese rol ya no está en el menú." });
            return true;
        }
        const pag = paginaDeAutorol(guildId, autorol.roleId);
        await responderPantallaAdmin(
            interaction,
            () => buildConfirmarQuitarAutorol(autorol, { pagina: pag, gremio: gremioDe(interaction) }),
            { edicion: true },
        );
        return true;
    }
    const confirmar = new RegExp(`^${PREFIJO_CONFIRMAR}${PREFIJO_ROL}_p_(\\d+)$`).exec(id);
    if (confirmar) {
        await confirmarQuitar(interaction, confirmar[1], Number(confirmar[2]));
        return true;
    }
    const cancelar = new RegExp(`^${PREFIJO_CANCELAR}${PREFIJO_ROL}_p_(\\d+)$`).exec(id);
    if (cancelar) {
        await cancelarQuitar(interaction, Number(cancelar[2]));
        return true;
    }
    return false;
}

module.exports = {
    mostrarAutoroles,
    handleAutorolesButton,
    buildAutorolesPanel,
    abrirModalAnadir,
    guardarAnadir,
    abrirModalQuitar,
    guardarQuitar,
};
