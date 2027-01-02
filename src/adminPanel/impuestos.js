// Panel admin → Config Global → Impuestos: ver y gestionar las reglas de impuesto del motor
// (F-EC-06a) y el bote acumulado del servidor. Ver systems/impuestos.js.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const impuestos = require("../systems/impuestos");
const dinero = require("../systems/dinero");
const adminAudit = require("../systems/adminAudit");
const patrimonio = require("../systems/patrimonio");
const { simpleModal, modalConCampos, SI_NO, opcionElegida } = require("./common");
const { fmtNumero } = require("../core/formato");
const { paginaDeTexto, filaPaginasTexto, paginaDeId } = require("../paneles/menuPaginado");
const extras = require("./impuestosExtras");

const PAGINAS_IMPUESTOS = "paneladmin_impuestos_home_p_";
const PRESUPUESTO_REGLAS = 3000;

// Opciones de los desplegables: las mismas que valida el manejador.
const BASES = [
    { label: "Ingreso (lo que entra)", value: "ingreso" },
    { label: "Compra (en la tienda)", value: "compra" },
];
const DESTINOS = [
    { label: "Bote (se reparte)", value: "bote" },
    { label: "Sumidero (desaparece)", value: "sumidero" },
];
const TIPOS_REGLA = [
    { label: "General (todos los ingresos)", value: "general" },
    ...Object.keys(dinero.TIPOS)
        .filter((tipo) => !impuestos.TIPOS_EXCLUIDOS.includes(tipo))
        .map((tipo) => ({ label: String(dinero.TIPOS[tipo]).slice(0, 100), value: tipo })),
];

function lineaRegla(r) {
    const ambito =
        r.base === "compra"
            ? "compra"
            : r.tipoMovimiento
              ? `ingreso: ${dinero.TIPOS[r.tipoMovimiento] || r.tipoMovimiento}`
              : "ingreso: general";
    const destino = r.destino === "bote" ? "→ bote" : "→ desaparece";
    const porTramos = extras.textoTramos(r.id);
    return `• \`#${r.id}\` ${r.activo ? "🟢" : "🔴"} ${ambito} — **${r.porcentaje}%** ${destino}${porTramos ? `\n   📊 ${porTramos}` : ""}`;
}

function buildImpuestosHome(guildId, pagina = 0) {
    impuestos.asegurarReglaPorDefecto(guildId); // para no mostrar "ninguna regla" cuando ya hay una de hecho (la de por defecto)
    const reglas = impuestos.listarReglas(guildId);
    const lines = reglas.length ? reglas.map(lineaRegla).join("\n") : "No hay ninguna regla todavía.";
    const pag = paginaDeTexto(lines, PRESUPUESTO_REGLAS, pagina);
    const embed = new EmbedBuilder()
        .setTitle("🏛️ Motor de impuestos")
        .setDescription(
            "Reglas de impuesto del servidor: sobre **ingresos** (general, o limitada a un tipo concreto) o sobre **compras** " +
                "en la tienda. Si hay una regla general de ingreso y otra específica para el mismo tipo, gana la específica.\n\n" +
                pag.texto +
                `\n\n💰 Bote acumulado: **${fmtNumero(impuestos.boteTotal(guildId))}**\n${extras.textoMeta(guildId)}`,
        )
        .setColor(0x1abc9c)
        .setTimestamp();
    if (pag.paginas > 1) embed.setFooter({ text: `Página ${pag.pagina + 1}/${pag.paginas}` });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_impuestos_add").setLabel("➕ Añadir regla").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("paneladmin_impuestos_toggle").setLabel("🔁 Activar/desactivar").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_impuestos_remove").setLabel("🗑️ Quitar").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("paneladmin_impuestos_home").setLabel("🔄 Refrescar").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("paneladmin_cfg_home").setLabel("◀ Config Global").setStyle(ButtonStyle.Secondary),
    );
    const fila2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_impuestos_patrimonio").setLabel("🏦 Patrimonio").setStyle(ButtonStyle.Primary),
        ...extras.filaBotones(),
    );
    const paginas = filaPaginasTexto(PAGINAS_IMPUESTOS, pag);
    return { embeds: [embed], components: paginas ? [row, fila2, paginas] : [row, fila2] };
}

function buildPatrimonio() {
    const c = patrimonio.configuracion();
    const embed = new EmbedBuilder()
        .setTitle("🏦 Impuesto de patrimonio")
        .setDescription(
            "Cada persona tiene su propio ciclo: cada **" +
                c.dias +
                " días** paga primero el interés de su banco y después el " +
                "impuesto, sobre lo que pasa del umbral. La base del impuesto es el banco más lo pagado por sus negocios. " +
                "Lo que no se pueda pagar del banco no se cobra.",
        )
        .addFields(
            { name: "Umbral", value: fmtNumero(c.umbral) + " 🪙", inline: true },
            { name: "Impuesto", value: c.porcentaje + " % sobre el exceso", inline: true },
            { name: "Interés", value: c.interes + " % sobre el banco", inline: true },
            { name: "Cada", value: c.dias + " días", inline: true },
            { name: "Destino", value: c.destino === "bote" ? "→ bote" : "→ desaparece", inline: true },
            {
                name: "🎭 Roles exentos del impuesto",
                value: c.rolesExentos.length ? c.rolesExentos.map((r) => `<@&${r}>`).join(" ") : "Ninguno (siguen cobrando el interés)",
            },
        )
        .setColor(0x16a085);
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("paneladmin_impuestos_patrimonio_edit").setLabel("✏️ Editar").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("paneladmin_impuestos_exentos").setLabel("🎭 Roles exentos").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_impuestos_home").setLabel("◀ Impuestos").setStyle(ButtonStyle.Secondary),
    );
    return { embeds: [embed], components: [row] };
}

function formularioPatrimonio() {
    const c = patrimonio.configuracion();
    return modalConCampos("paneladmin_impuestos_patrimonio_modal", "Editar impuesto de patrimonio", [
        { id: "umbral", label: "Umbral (monedas)", value: String(c.umbral) },
        { id: "porcentaje", label: "Impuesto (% sobre el exceso)", value: String(c.porcentaje) },
        { id: "interes", label: "Interés semanal (% del banco)", value: String(c.interes) },
        { id: "dias", label: "Cada cuántos días", value: String(c.dias) },
        { id: "destino", label: "Destino", tipo: "opciones", opciones: DESTINOS, valor: c.destino },
    ]);
}

async function handleImpuestosButton(interaction) {
    const id = interaction.customId;
    if (await extras.boton(interaction)) return true;
    if (id === "paneladmin_impuestos_home") {
        await interaction.update(buildImpuestosHome(interaction.guildId, 0));
        return true;
    }
    const paginaImpuestos = paginaDeId(PAGINAS_IMPUESTOS, id);
    if (paginaImpuestos !== null) {
        await interaction.update(buildImpuestosHome(interaction.guildId, paginaImpuestos));
        return true;
    }
    if (id === "paneladmin_impuestos_patrimonio") {
        await interaction.update(buildPatrimonio());
        return true;
    }
    if (id === "paneladmin_impuestos_patrimonio_edit") {
        await interaction.showModal(formularioPatrimonio());
        return true;
    }
    if (id === "paneladmin_impuestos_add") {
        await interaction.showModal(
            modalConCampos("paneladmin_impuestos_add_modal", "Añadir regla de impuesto", [
                { id: "base", label: "Base", tipo: "opciones", opciones: BASES },
                {
                    id: "tipo",
                    label: "Tipo de movimiento (solo ingreso)",
                    tipo: "opciones",
                    opciones: TIPOS_REGLA,
                    valor: "general",
                    required: false,
                },
                { id: "porcentaje", label: "Porcentaje (0-100)", placeholder: "5" },
                { id: "destino", label: "Destino", tipo: "opciones", opciones: DESTINOS, valor: "bote", required: false },
            ]),
        );
        return true;
    }
    if (id === "paneladmin_impuestos_remove") {
        await interaction.showModal(
            simpleModal("paneladmin_impuestos_remove_modal", "Quitar regla", [
                { id: "id", label: "ID de la regla (el número tras el #)", placeholder: "3" },
            ]),
        );
        return true;
    }
    if (id === "paneladmin_impuestos_toggle") {
        await interaction.showModal(
            modalConCampos("paneladmin_impuestos_toggle_modal", "Activar/desactivar regla", [
                { id: "id", label: "ID de la regla", placeholder: "3" },
                { id: "activo", label: "¿Activa?", tipo: "radio", opciones: SI_NO },
            ]),
        );
        return true;
    }
    return false;
}

async function anadirReglaModal(interaction) {
    const guildId = interaction.guildId;
    const base = opcionElegida(interaction.fields, "base").toLowerCase();
    if (!["ingreso", "compra"].includes(base)) {
        await interaction.reply({ content: "❌ La base tiene que ser `ingreso` o `compra`.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const tipoRaw = opcionElegida(interaction.fields, "tipo");
    const tipoMovimiento = base === "ingreso" && tipoRaw && tipoRaw !== "general" ? tipoRaw : null;
    if (tipoMovimiento && !dinero.TIPOS[tipoMovimiento]) {
        await interaction.reply({
            content: `❌ "${tipoMovimiento}" no es un tipo de movimiento válido. Tipos: ${Object.keys(dinero.TIPOS).join(", ")}.`,
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    const porcentaje = Number(interaction.fields.getTextInputValue("porcentaje").trim());
    if (!Number.isFinite(porcentaje) || porcentaje <= 0 || porcentaje > 100) {
        await interaction.reply({ content: "❌ El porcentaje tiene que ser un número entre 0 y 100.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const destinoRaw = opcionElegida(interaction.fields, "destino").toLowerCase();
    const destino = destinoRaw === "sumidero" ? "sumidero" : "bote";
    const regla = impuestos.anadirRegla(guildId, { base, tipoMovimiento, porcentaje, destino });
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.add", details: regla });
    await interaction.reply({ content: `✅ Regla #${regla.id} añadida.`, flags: MessageFlags.Ephemeral });
    return true;
}

async function patrimonioModal(interaction) {
    const guildId = interaction.guildId;
    const f = (campo) => interaction.fields.getTextInputValue(campo).trim();
    const r = patrimonio.guardarConfiguracion({
        umbral: f("umbral"),
        porcentaje: f("porcentaje"),
        interes: f("interes"),
        dias: f("dias"),
        destino: opcionElegida(interaction.fields, "destino"),
    });
    if (!r.ok) {
        await interaction.reply({ content: `❌ ${r.mensaje}`, flags: MessageFlags.Ephemeral });
        return true;
    }
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.patrimonio", details: r.cfg });
    await interaction.reply({ content: "✅ Impuesto de patrimonio guardado.", flags: MessageFlags.Ephemeral });
    return true;
}

async function quitarReglaModal(interaction) {
    const guildId = interaction.guildId;
    const idRegla = Number(interaction.fields.getTextInputValue("id").trim());
    const ok = impuestos.quitarRegla(guildId, idRegla);
    if (!ok) {
        await interaction.reply({ content: `❌ No hay ninguna regla #${idRegla} en este servidor.`, flags: MessageFlags.Ephemeral });
        return true;
    }
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.remove", details: { id: idRegla } });
    await interaction.reply({ content: `✅ Regla #${idRegla} borrada.`, flags: MessageFlags.Ephemeral });
    return true;
}

async function activarReglaModal(interaction) {
    const guildId = interaction.guildId;
    const idRegla = Number(interaction.fields.getTextInputValue("id").trim());
    const activo = /^(s|si|sí|y|yes|1)$/i.test(interaction.fields.getRadioGroup("activo"));
    const ok = impuestos.activarRegla(guildId, idRegla, activo);
    if (!ok) {
        await interaction.reply({ content: `❌ No hay ninguna regla #${idRegla} en este servidor.`, flags: MessageFlags.Ephemeral });
        return true;
    }
    adminAudit.logAdminAction({ guildId, actorId: interaction.user.id, action: "impuestos.toggle", details: { id: idRegla, activo } });
    await interaction.reply({ content: `✅ Regla #${idRegla} ${activo ? "activada" : "desactivada"}.`, flags: MessageFlags.Ephemeral });
    return true;
}

async function handleImpuestosModal(interaction) {
    const id = interaction.customId;
    if (await extras.modal(interaction)) return true;
    if (id === "paneladmin_impuestos_add_modal") return anadirReglaModal(interaction);
    if (id === "paneladmin_impuestos_patrimonio_modal") return patrimonioModal(interaction);
    if (id === "paneladmin_impuestos_remove_modal") return quitarReglaModal(interaction);
    if (id === "paneladmin_impuestos_toggle_modal") return activarReglaModal(interaction);
    return false;
}

module.exports = { handleImpuestosButton, handleImpuestosModal };
