// Panel admin → Config Global → Duende → Apodos: cómo llama el Duende a cada uno y de qué otras formas se
// refiere la gente a esa persona (ver systems/apodos.js). La pantalla sale en Components V2 por filas (#1355),
// con la acción en cada persona, paginación, confirmación al quitar y vuelta a la lista.
const { ActionRowBuilder, ButtonStyle, UserSelectMenuBuilder } = require("discord.js");
const apodos = require("../systems/apodos");
const adminAudit = require("../systems/adminAudit");
const { simpleModal } = require("./common");
const { CacheLimitada } = require("../core/cacheLimitada");
const { paginaDeId } = require("../paneles/menuPaginado");
const {
    COLOR_ERROR,
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    pantallaResultadoAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton,
    filaBotones,
} = require("./pantallaAdmin");
const {
    PAGINAS_APODOS,
    PREFIJO_FILA,
    PREFIJO_VER,
    PREFIJO_VCONFIRMAR,
    PREFIJO_VOLVER,
    buildApodosHome,
    buildDetallePersona,
} = require("./apodosVista");

const pendientes = new CacheLimitada({ max: 200 });
let secuencia = 0;
const gremioDe = (interaction) => interaction.guild?.name || "";

const modalAnadir = (discordId) =>
    simpleModal(`paneladmin_apodos_add_modal_${discordId}`, "Añadir apodo", [
        { id: "apodo", label: "Apodo o nombre", placeholder: "coneyo" },
        { id: "principal", label: "¿Es su nombre? (sí = el Duende le llama así)", placeholder: "no", value: "no", required: false },
    ]);

const resultado = (titulo, detalle, interaction, color = undefined) =>
    pantallaResultadoAdmin({
        titulo,
        detalle,
        ...(color ? { color } : {}),
        volverId: "paneladmin_apodos_home",
        volverEtiqueta: "◀ Apodos",
        gremio: gremioDe(interaction),
    });

async function mostrarHome(interaction, { pagina = 0, aviso = "" } = {}) {
    await responderPantallaAdmin(
        interaction,
        () => buildApodosHome(interaction.guildId, { pagina, aviso, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

async function mostrarDetalle(interaction, discordId, pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () => buildDetallePersona(interaction.guildId, discordId, { pagina, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

function guardarPendiente(apodo, dueno) {
    const token = `t${++secuencia}`;
    pendientes.set(token, { apodo, dueno });
    return token;
}

async function confirmarQuitar(interaction, token) {
    const pend = pendientes.get(token);
    pendientes.delete(token);
    if (!pend) return mostrarHome(interaction, { aviso: "❌ Ese apodo ya no está pendiente; vuelve a intentarlo." });
    const dueno = apodos.quitar(interaction.guildId, pend.apodo);
    if (!dueno) return mostrarHome(interaction, { aviso: `❌ No hay ningún apodo "${pend.apodo}".` });
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "duende.apodo.remove",
        details: { apodo: pend.apodo, discordId: dueno },
    });
    await responderPantallaAdmin(interaction, () => resultado("🗑️ Apodo quitado", `Quitado "${pend.apodo}" de <@${dueno}>.`, interaction), {
        edicion: true,
    });
}

async function abrirConfirmarQuitar(interaction, apodo, dueno) {
    const token = guardarPendiente(apodo, dueno);
    await responderFormulario(interaction, () =>
        pantallaConfirmacionAdmin({
            titulo: "¿Quitar apodo?",
            detalle: `¿Quitar **${apodo}** de <@${dueno}>?`,
            confirmarId: `${PREFIJO_VCONFIRMAR}${token}`,
            confirmarEtiqueta: "🗑️ Sí, quitar",
            cancelarId: `${PREFIJO_VOLVER}${token}`,
            cancelarEtiqueta: "❌ Cancelar",
            volverId: null,
            gremio: gremioDe(interaction),
        }),
    );
}

async function pedirPersona(interaction) {
    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId("paneladmin_apodos_add_select")
            .setPlaceholder("¿De quién es el apodo?")
            .setMinValues(1)
            .setMaxValues(1),
    );
    await interaction.reply(
        pantallaAdmin({
            seccion: "config",
            gremio: gremioDe(interaction),
            sinDibujo: true,
            efimero: true,
            bloques: ["Elige a la persona:"],
            filas: [row, filaBotones(boton("paneladmin_apodos_home", "◀ Apodos", ButtonStyle.Secondary))],
        }),
    );
}

async function handleApodosButton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_apodos_home") {
        await mostrarHome(interaction);
        return true;
    }
    const pagina = paginaDeId(PAGINAS_APODOS, id);
    if (pagina !== null) {
        await mostrarHome(interaction, { pagina });
        return true;
    }
    if (id === "paneladmin_apodos_add") {
        await pedirPersona(interaction);
        return true;
    }
    if (id === "paneladmin_apodos_remove") {
        await interaction.showModal(
            simpleModal("paneladmin_apodos_remove_modal", "Quitar apodo", [
                { id: "apodo", label: "Apodo a quitar", placeholder: "el marcos" },
            ]),
        );
        return true;
    }
    const fila = new RegExp(`^${PREFIJO_FILA}(\\d+)$`).exec(id);
    if (fila) {
        await interaction.showModal(modalAnadir(fila[1]));
        return true;
    }
    const ver = new RegExp(`^${PREFIJO_VER}(\\d+)(?:_p_(\\d+))?$`).exec(id);
    if (ver) {
        await mostrarDetalle(interaction, ver[1], ver[2] ? Number(ver[2]) : 0);
        return true;
    }
    const confirma = new RegExp(`^${PREFIJO_VCONFIRMAR}([a-z0-9]+)$`).exec(id);
    if (confirma) {
        await confirmarQuitar(interaction, confirma[1]);
        return true;
    }
    const vuelve = new RegExp(`^${PREFIJO_VOLVER}([a-z0-9]+)$`).exec(id);
    if (vuelve) {
        pendientes.delete(vuelve[1]);
        await mostrarHome(interaction, { aviso: "❌ No se ha quitado ningún apodo." });
        return true;
    }
    return false;
}

async function handleApodosUserSelect(interaction) {
    if (interaction.customId !== "paneladmin_apodos_add_select") return false;
    await interaction.showModal(modalAnadir(interaction.values[0]));
    return true;
}

async function guardarApodo(interaction, discordId) {
    const guildId = interaction.guildId;
    const apodo = interaction.fields.getTextInputValue("apodo").trim().slice(0, 60);
    const principal = /^(s|si|sí|y|yes|1)$/i.test(interaction.fields.getTextInputValue("principal").trim());
    const r = apodos.anadir(guildId, discordId, apodo, principal);
    if (!r.ok) {
        await responderFormulario(interaction, () => resultado("❌ Apodo vacío.", "", interaction, COLOR_ERROR));
        return;
    }
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "duende.apodo.add",
        details: { apodo, discordId, principal, antesDe: r.anterior },
    });
    const detalle =
        `"${apodo}" → <@${discordId}>${principal ? " (su nombre)" : ""}.` + `${r.anterior ? ` Antes era de <@${r.anterior}>.` : ""}`;
    await responderFormulario(interaction, () => resultado("✅ Apodo añadido", detalle, interaction));
}

async function handleApodosModal(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_apodos_remove_modal") {
        const apodo = interaction.fields.getTextInputValue("apodo").trim();
        const dueno = apodos.resolver(interaction.guildId, apodo);
        if (!dueno) {
            await responderFormulario(interaction, () => resultado(`❌ No hay ningún apodo "${apodo}".`, "", interaction, COLOR_ERROR));
            return true;
        }
        await abrirConfirmarQuitar(interaction, apodo, dueno);
        return true;
    }
    if (id.startsWith("paneladmin_apodos_add_modal_")) {
        await guardarApodo(interaction, id.replace("paneladmin_apodos_add_modal_", ""));
        return true;
    }
    return false;
}

module.exports = { handleApodosButton, handleApodosUserSelect, handleApodosModal };
