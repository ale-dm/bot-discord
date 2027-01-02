// Panel admin → ⚙️ Config Global → 📣 Comunidad → 🎫 Tickets (#537 y #1357): el canal de tickets (donde se crean los
// hilos privados y se publica el panel público), el rol de staff, el canal de las transcripciones y las categorías
// («General» por defecto). Desde aquí se publica el panel público; antes se comprueba que el bot tiene los permisos que
// necesita. La pantalla en V2 por filas vive en ticketsVista.js.
const { MessageFlags } = require("discord.js");
const tickets = require("../systems/tickets");
const adminAudit = require("../systems/adminAudit");
const envios = require("../discord/envios/tickets");
const { panelPublico } = require("../paneles/tickets");
const { modalConCampos, simpleModal, canalElegido, rolElegido } = require("./common");
const { guardarAuditado } = require("./settings/guardar");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const { PAGINAS_TICKETS, buildTicketsPanel } = require("./ticketsVista");
const { paginaDeId } = require("../paneles/menuPaginado");

const gremioDe = (interaction) => interaction.guild?.name || "";

async function mostrarPanel(interaction, aviso = "", pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () => buildTicketsPanel(interaction.guildId, aviso, pagina, { gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

/** Lo que le falta al bot con la configuración actual, como aviso (vacío si todo está bien). */
async function avisoPermisos(guild, cfg) {
    if (!guild || !cfg.lista) return "";
    const r = await envios.revisarCanales(guild, cfg);
    const problemas = [...r.problemas];
    const mencion = envios.rolMencionable(guild, r.canal, cfg.rolStaff);
    if (!mencion.rol) problemas.push("No encuentro el rol de staff.");
    else if (r.canal && !mencion.suena) {
        problemas.push(
            "El rol de staff no se puede mencionar y me falta «Mencionar @everyone, @here y todos los roles»: meteré a mano en " +
                "el hilo a los del staff que conozca.",
        );
    }
    return problemas.length ? `⚠️ ${problemas.join("\n⚠️ ")}` : "";
}

async function abrirConfiguracion(interaction) {
    const cfg = tickets.configuracion(interaction.guildId);
    await interaction.showModal(
        modalConCampos("paneladmin_tic_cfg_modal", "Tickets", [
            { id: "canal", label: "Canal de tickets (hilos y panel)", tipo: "canal", required: false, valor: cfg.canalId },
            { id: "rol", label: "Rol de staff", tipo: "rol", required: false, valor: cfg.rolStaff },
            { id: "logs", label: "Canal de transcripciones", tipo: "canal", required: false, valor: cfg.canalLogs },
        ]),
    );
}

async function abrirCategorias(interaction) {
    const cfg = tickets.configuracion(interaction.guildId);
    await interaction.showModal(
        simpleModal("paneladmin_tic_cat_modal", "Categorías de tickets", [
            {
                id: "categorias",
                label: `Una por línea (máx. ${tickets.MAX_CATEGORIAS})`,
                paragraph: true,
                required: false,
                maxLength: (tickets.MAX_CATEGORIA + 1) * tickets.MAX_CATEGORIAS,
                placeholder: "Vacío = solo General",
                value: cfg.categorias.join("\n"),
            },
        ]),
    );
}

/** Publica el panel público en el canal de tickets, si el bot puede crear hilos ahí. */
async function publicarPanel(interaction) {
    const guildId = interaction.guildId;
    const cfg = tickets.configuracion(guildId);
    if (!cfg.lista) return mostrarPanel(interaction, `❌ Falta ${cfg.falta.join(", ")}.`);
    const r = await envios.revisarCanales(interaction.guild, cfg);
    if (r.enTickets.length) return mostrarPanel(interaction, `❌ No publico el panel: ${r.enTickets.join(" ")}`);
    const mensaje = await r.canal.send(panelPublico());
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: "tickets.publicar",
        details: { canal: cfg.canalId, mensaje: mensaje.id },
    });
    const extra = r.enLogs.length ? `\n⚠️ ${r.enLogs.join(" ")}` : "";
    await mostrarPanel(interaction, `✅ Panel publicado: https://discord.com/channels/${guildId}/${cfg.canalId}/${mensaje.id}${extra}`);
    return true;
}

async function handleTicketsButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith("paneladmin_tic_")) return false;
    if (id === "paneladmin_tic_home") await mostrarPanel(interaction);
    else if (id === "paneladmin_tic_cfg") await abrirConfiguracion(interaction);
    else if (id === "paneladmin_tic_cat") await abrirCategorias(interaction);
    else if (id === "paneladmin_tic_publicar") await publicarPanel(interaction);
    else {
        const pagina = paginaDeId(PAGINAS_TICKETS, id);
        if (pagina === null) return false;
        await mostrarPanel(interaction, "", pagina);
    }
    return true;
}

async function guardarConfiguracion(interaction) {
    const guildId = interaction.guildId;
    const canal = canalElegido(interaction.fields, "canal");
    const logs = canalElegido(interaction.fields, "logs");
    const rol = rolElegido(interaction.fields, "rol");
    guardarAuditado(guildId, interaction.user.id, "tickets.config", {
        "tickets.canal_id": canal,
        "tickets.rol_staff": rol,
        "tickets.canal_logs": logs,
    });
    const cfg = tickets.configuracion(guildId);
    const permisos = await avisoPermisos(interaction.guild, cfg);
    const aviso = `✅ Guardado.${permisos ? `\n${permisos}` : ""}`;
    await responderFormulario(interaction, () => buildTicketsPanel(guildId, aviso, 0, { gremio: gremioDe(interaction) }));
}

async function guardarCategorias(interaction) {
    const r = tickets.normalizarCategorias(interaction.fields.getTextInputValue("categorias"));
    if (!r.ok) {
        await interaction.reply({ content: r.motivo, flags: MessageFlags.Ephemeral });
        return;
    }
    guardarAuditado(interaction.guildId, interaction.user.id, "tickets.categorias", { "tickets.categorias": r.categorias.join("\n") });
    const aviso = `✅ Categorías: ${r.categorias.join(" · ")}.`;
    await responderFormulario(interaction, () => buildTicketsPanel(interaction.guildId, aviso, 0, { gremio: gremioDe(interaction) }));
}

async function handleTicketsModal(interaction) {
    if (interaction.customId === "paneladmin_tic_cfg_modal") await guardarConfiguracion(interaction);
    else if (interaction.customId === "paneladmin_tic_cat_modal") await guardarCategorias(interaction);
    else return false;
    return true;
}

module.exports = { buildTicketsPanel, handleTicketsButton, handleTicketsModal };
