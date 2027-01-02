// 🤝 /prestamo (#520): préstamos entre jugadores. `proponer` manda la propuesta por DM (cantidad, interés y plazo) y `ver`
// enseña los tuyos para aceptar, rechazar, cancelar o pagar. Los botones también funcionan en el DM. Reglas en
// systems/prestamosJugadores.js, pantallas en paneles/prestamosJugadores.js y avisos en discord/envios/prestamosJugadores.js.
const { MessageFlags, SlashCommandBuilder } = require("discord.js");
const prestamos = require("../../systems/prestamosJugadores");
const prestamosDuende = require("../../systems/prestamos");
const envios = require("../../discord/envios/prestamosJugadores");
const {
    pantallaPortadaPrestamos,
    pantallaPrestamos,
    pantallaInfoPrestamos,
    pantallaPrestamo,
    modalPagar,
} = require("../../paneles/prestamosJugadores");
const { responderPantalla, cuerpoNueva } = require("../../perfil/tiendaRespuesta");
const { enviarConImagen } = require("../../paneles/perfil/imagen");
const { interaccionV2 } = require("../../paneles/v2");
const { paginaDeId } = require("../../paneles/menuPaginado");
const { fmtNumero, parsearNumero } = require("../../core/formato");
const { efimero, duenoDelMensaje } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("PrestamosJugadores");
const AVISO_AJENO = "⛔ Solo quien abrió este mensaje puede usar estos botones.";
const esAjeno = (interaction) => {
    const ownerId = duenoDelMensaje(interaction);
    return Boolean(ownerId && ownerId !== interaction.user.id);
};

async function proponer(interaction) {
    const usuario = interaction.options.getUser("usuario");
    if (usuario.bot) return interaction.reply(efimero("🤖 A un bot no se le presta dinero."));
    const r = prestamos.proponer({
        guildId: interaction.guildId,
        prestamista: interaction.user.id,
        prestatario: usuario.id,
        cantidad: interaction.options.getInteger("cantidad"),
        interes: interaction.options.getInteger("interes"),
        dias: interaction.options.getInteger("dias"),
    });
    if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
    // Primero se responde a Discord (defer) y después se dibuja el DM y la ficha.
    if (typeof interaction.deferReply === "function" && typeof interaction.editReply === "function") {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const llego = await envios.enviarPropuesta(interaction.client, r.prestamo, { prestamista: interaction.user });
        const aviso = llego
            ? `📨 Propuesta enviada por DM a <@${usuario.id}>.`
            : `📨 Propuesta creada, pero <@${usuario.id}> tiene los DM cerrados: puede aceptarla con \`/prestamo ver\`.`;
        return enviarConImagen(interaction, "editReply", pantallaPrestamo(interaction.user.id, r.prestamo.id, aviso), {
            cuerpo: cuerpoNueva,
        });
    }
    const llego = await envios.enviarPropuesta(interaction.client, r.prestamo, { prestamista: interaction.user });
    const aviso = llego
        ? `📨 Propuesta enviada por DM a <@${usuario.id}>.`
        : `📨 Propuesta creada, pero <@${usuario.id}> tiene los DM cerrados: puede aceptarla con \`/prestamo ver\`.`;
    return responderPantalla(interaction, () => pantallaPrestamo(interaction.user.id, r.prestamo.id, aviso), { efimero: true });
}

/** Aceptar, rechazar, cancelar o pagar todo, y repintar la ficha (o el DM, si viene de ahí). */
async function accion(interaction, que, id) {
    const userId = interaction.user.id;
    let r;
    let hecho;
    if (que === "aceptar") {
        r = prestamos.aceptar(id, userId);
        hecho = r.ok && `✅ Aceptado: tienes **${fmtNumero(r.prestamo.cantidad)}** 🪙 más en el banco.`;
    } else if (que === "pagartodo") {
        r = prestamos.pagar(id, userId);
        hecho = r.ok && `💸 Has pagado **${fmtNumero(r.pagado)}** 🪙.${r.prestamo.estado === "devuelto" ? " ¡Préstamo saldado!" : ""}`;
    } else {
        r = prestamos.descartar(id, userId);
        hecho = r.ok && (r.prestamo.estado === "rechazado" ? "❌ Propuesta rechazada." : "✖️ Propuesta cancelada.");
    }
    await responderPantalla(interaction, () => pantallaPrestamo(userId, id, r.ok ? hecho : `❌ ${r.motivo}`), { edicion: true });
    if (r.ok && (que === "aceptar" || r.prestamo.estado === "rechazado")) await envios.avisarRespuesta(interaction.client, r.prestamo);
}

/** Devolver el préstamo del Duende: la misma acción que /perfil (systems/prestamos.devolver), sin cambiar reglas. */
function devolverDuende(interaction) {
    const r = prestamosDuende.devolver(interaction.user.id);
    if (r.ok) log.info(`${interaction.user.tag || interaction.user.id}: ${r.mensaje.replace(/\*/g, "")}`);
    return responderPantalla(interaction, () => pantallaPortadaPrestamos(interaction.user.id, r.mensaje), { edicion: true });
}

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["prest_"], method: "handleButton", acl: "prestamo" },
        { types: ["stringSelect"], ids: ["prest_sel"], method: "handleSelect", acl: "prestamo" },
        { types: ["modal"], prefixes: ["prest_modal_"], method: "handleModal", acl: "prestamo" },
    ],
    data: new SlashCommandBuilder()
        .setName("prestamo")
        .setDescription("🤝 Préstamos entre jugadores, con interés y plazo")
        .addSubcommand((s) =>
            s
                .setName("proponer")
                .setDescription("Ofrece un préstamo a alguien (de tu banco al suyo)")
                .addUserOption((o) => o.setName("usuario").setDescription("A quién").setRequired(true))
                .addIntegerOption((o) => o.setName("cantidad").setDescription("Cuánto prestas").setRequired(true).setMinValue(1))
                .addIntegerOption((o) =>
                    o
                        .setName("interes")
                        .setDescription(`Interés total, de 0 a ${prestamos.INTERES_MAX} %`)
                        .setRequired(true)
                        .setMinValue(0)
                        .setMaxValue(prestamos.INTERES_MAX),
                )
                .addIntegerOption((o) =>
                    o
                        .setName("dias")
                        .setDescription(`Plazo para devolverlo, de 1 a ${prestamos.PLAZO_MAX} días`)
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(prestamos.PLAZO_MAX),
                ),
        )
        .addSubcommand((s) => s.setName("ver").setDescription("Tus préstamos dados y recibidos")),

    async run(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (!interaction.guildId) return interaction.reply(efimero("Esto solo funciona en un servidor."));
        if (interaction.options.getSubcommand() === "proponer") return proponer(interaction);
        return responderPantalla(interaction, () => pantallaPortadaPrestamos(interaction.user.id), { efimero: true });
    },

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (esAjeno(interaction)) return interaction.reply(efimero(AVISO_AJENO));
        const id = interaction.customId;
        const userId = interaction.user.id;
        if (id === "prest_portada") {
            return responderPantalla(interaction, () => pantallaPortadaPrestamos(userId), { edicion: true });
        }
        if (id === "prest_entre" || id === "prest_inicio") {
            return responderPantalla(interaction, () => pantallaPrestamos(userId), { edicion: true });
        }
        if (id === "prest_info") return interaction.reply(pantallaInfoPrestamos());
        if (id === "prest_devolver") return devolverDuende(interaction);
        const pagina = paginaDeId("prest_pag_", id);
        if (pagina !== null) {
            return responderPantalla(interaction, () => pantallaPrestamos(userId, "", pagina), { edicion: true });
        }
        const ver = /^prest_ver_(\d+)$/.exec(id);
        if (ver) return responderPantalla(interaction, () => pantallaPrestamo(userId, Number(ver[1])), { edicion: true });
        const m = /^prest_(aceptar|rechazar|cancelar|pagartodo|pagarparte)_(\d+)$/.exec(id);
        if (!m) return;
        if (m[1] !== "pagarparte") return accion(interaction, m[1], Number(m[2]));
        const p = prestamos.obtener(Number(m[2]));
        if (!p || p.prestatario !== userId || !["activo", "deuda"].includes(p.estado)) {
            return responderPantalla(interaction, () => pantallaPrestamo(userId, Number(m[2]), "❌ Ese préstamo ya no está abierto."), {
                edicion: true,
            });
        }
        return interaction.showModal(modalPagar(p));
    },

    async handleSelect(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (esAjeno(interaction)) return interaction.reply(efimero(AVISO_AJENO));
        return responderPantalla(interaction, () => pantallaPrestamo(interaction.user.id, Number(interaction.values[0])), {
            edicion: true,
        });
    },

    async handleModal(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (esAjeno(interaction)) return interaction.reply(efimero(AVISO_AJENO));
        const id = Number(interaction.customId.slice("prest_modal_pagar_".length));
        const r = prestamos.pagar(id, interaction.user.id, parsearNumero(interaction.fields.getTextInputValue("cantidad")));
        const aviso = r.ok
            ? `💰 Has pagado **${fmtNumero(r.pagado)}** 🪙.${r.prestamo.estado === "devuelto" ? " ¡Préstamo saldado!" : ""}`
            : `❌ ${r.motivo}`;
        return responderPantalla(interaction, () => pantallaPrestamo(interaction.user.id, id, aviso), { edicion: true });
    },
};
