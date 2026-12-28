// 🃏 Póker Texas hold'em (#531): se entra desde /casino → 🃏 Salas, que abre el formulario de las fichas (de 1.000 a
// 10.000; 2.000 si no se toca) y publica la mesa en el canal. Los botones de la mesa: sentarse, repartir, volver a jugar,
// levantarse y, en la mano, retirarse, pasar o igualar, subir, all-in y ver tus cartas en privado. Reglas en
// systems/poker/, mensaje en paneles/poker.js y la mano en juego en discord/envios/poker.js.
const mesas = require("../../systems/poker/mesas");
const mano = require("../../systems/poker/mano");
const juego = require("../../discord/envios/poker");
const { mensajeMesa, mensajeCartas, vistaMesa, vistaPrivada, modalSentarse, modalSubir } = require("../../paneles/poker");
const pokerDibujo = require("../../paneles/pokerDibujo");
const { responderConEscena } = require("../../discord/envios/salasComun");
const { registrarUsuario } = require("../../systems/casinoTransactions");
const { fmtNumero } = require("../../core/formato");
const { MessageFlags } = require("discord.js");
const { efimero, publico, diferir, avisoPrivado, sinEfimero } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("Póker");

const numero = (texto) => Number(String(texto ?? "").replace(/[.\s]/g, ""));

function registrar(interaction) {
    const u = interaction?.user;
    if (u?.id) registrarUsuario(u.id, u.username || u.id, u.tag || u.username || "");
}

/** Abre la mesa con las fichas elegidas en el formulario; si Discord falla al publicarla, la cierra y devuelve el efectivo. */
async function abrirMesa(interaction) {
    registrar(interaction);
    const texto = interaction.fields.getTextInputValue("compra");
    const compra = String(texto ?? "").trim() ? numero(texto) : mesas.COMPRA_MIN * 2;
    const r = mesas.abrir({
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        userId: interaction.user.id,
        compra,
    });
    if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
    let diferido = false;
    try {
        diferido = await diferir(interaction, "deferReply", publico({}), {
            log,
            etiqueta: `la mesa de póker ${r.mesa.id}`,
        });
        await responderConEscena(interaction, diferido ? "editReply" : "reply", {
            crearPayload: (conImagen) => publico(mensajeMesa(r.mesa, null, { conImagen })),
            dibujar: () => pokerDibujo.renderizarMesa(vistaMesa(r.mesa)),
            nombre: "poker.png",
            log,
            etiqueta: `la mesa de póker ${r.mesa.id}`,
        });
        const m = await interaction.fetchReply();
        mesas.guardarMensaje(r.mesa.id, m.id);
    } catch (e) {
        mesas.cerrar(r.mesa.id, "no se pudo publicar la mesa");
        log.warn(`No se pudo publicar la mesa de póker ${r.mesa.id}: ${e.message}`);
        await avisoPrivado(interaction, efimero("❌ No se pudo publicar la mesa; se ha devuelto el efectivo."), {
            diferido,
            metodo: "deferReply",
            log,
        });
    }
}

/** Botones de entre manos: sentarse, repartir, volver y levantarse. */
async function entreManos(client, interaction, accion, id) {
    const userId = interaction.user.id;
    if (accion === "sentarse") return interaction.showModal(modalSentarse(id));
    if (accion === "volver") {
        const ok = mesas.volver(id, userId);
        await interaction.reply(efimero(ok ? "🔙 Vuelves a jugar desde la próxima mano." : "❌ No estás sentado en esta mesa."));
        return juego.repintar(client, id);
    }
    if (accion === "levantarse") {
        if (juego.enMano(id, userId)) return interaction.reply(efimero("✋ Estás jugando esta mano: levántate cuando acabe."));
        const r = mesas.levantarse(id, userId);
        if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
        await interaction.reply(efimero(`🚪 Te levantas con **${fmtNumero(r.fichas)}** fichas, ya en tu efectivo.`));
        if (r.quedan === 0) return juego.cerrarMesa(client, id, "mesa vacía");
        return juego.repintar(client, id);
    }
    const m = mesas.obtener(id);
    if (!mesas.asiento(id, userId)) return interaction.reply(efimero("❌ Siéntate primero."));
    if (m.manos === 0 && m.abierta_por !== userId) return interaction.reply(efimero("▶️ La primera mano la reparte quien abrió la mesa."));
    const faltan = `❌ Hacen falta ${mesas.MIN_JUGADORES} jugadores con fichas (o ya hay una mano en juego).`;
    if (juego.enJuego.has(Number(id)) || mesas.jugadoresDeMano(id).length < mesas.MIN_JUGADORES) return interaction.reply(efimero(faltan));
    let diferido = false;
    try {
        diferido = await diferir(
            interaction,
            "deferReply",
            { flags: MessageFlags.Ephemeral },
            {
                log,
                etiqueta: `la mano de póker ${id}`,
            },
        );
        const ok = await juego.iniciarMano(client, id);
        const texto = ok ? "🃏 ¡Cartas!" : faltan;
        if (diferido) return await interaction.editReply(texto);
        return await interaction.reply(efimero(texto));
    } catch (e) {
        log.warn(`No se pudo repartir la mano de póker ${id}: ${e.message}`);
        return avisoPrivado(interaction, efimero("❌ No se pudo repartir la mano."), { diferido, metodo: "deferReply", log });
    }
}

/** 🃏 Mis cartas: responde en privado y, si falla tras diferir, limpia el diferido y avisa también en privado. */
async function verCartas(interaction, id) {
    const mias = juego.cartasDe(id, interaction.user.id);
    if (!mias) return interaction.reply(efimero("🃏 No estás en esta mano."));
    let diferido = false;
    try {
        diferido = await diferir(
            interaction,
            "deferReply",
            { flags: MessageFlags.Ephemeral },
            {
                log,
                etiqueta: `las cartas de la mesa ${id}`,
            },
        );
        return await responderConEscena(interaction, diferido ? "editReply" : "reply", {
            crearPayload: (conImagen) => {
                const payload = mensajeCartas(id, mias, { conImagen });
                return diferido ? sinEfimero(payload) : payload;
            },
            dibujar: () => pokerDibujo.renderizarPrivada(vistaPrivada(id, mias)),
            nombre: "poker-cartas.png",
            log,
            etiqueta: `las cartas de la mesa ${id}`,
        });
    } catch (e) {
        log.warn(`No se pudieron mostrar las cartas de la mesa ${id}: ${e.message}`);
        return avisoPrivado(interaction, efimero("❌ No se pudieron mostrar tus cartas."), {
            diferido,
            metodo: "deferReply",
            log,
        });
    }
}

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["poker_"], method: "handleButton", acl: "poker" },
        { types: ["modal"], prefixes: ["poker_modal_"], method: "handleModal", acl: "poker" },
    ],

    // poker_{acción}_{mesa}
    async handleButton(client, interaction) {
        registrar(interaction);
        const [, accion, num] = interaction.customId.split("_");
        const id = Number(num);
        if (!mesas.obtener(id) || mesas.obtener(id).estado === "cerrada") return interaction.reply(efimero("Esta mesa ya está cerrada."));
        if (["sentarse", "empezar", "volver", "levantarse"].includes(accion)) return entreManos(client, interaction, accion, id);
        if (accion === "cartas") return verCartas(interaction, id);
        const m = juego.enJuego.get(id)?.mano;
        const a = m && mano.acciones(m);
        if (accion === "subir") {
            if (!a || a.userId !== interaction.user.id) return interaction.reply(efimero("⏳ No es tu turno."));
            return interaction.showModal(modalSubir(id, a));
        }
        if (!a) return interaction.reply(efimero("❌ No hay ninguna mano en juego en esta mesa."));
        if (String(a.userId) !== String(interaction.user.id)) return interaction.reply(efimero("❌ No es tu turno."));
        // El botón de en medio es «Pasar» o «Igualar» según lo que haya en la mesa en este momento.
        const tipo = accion === "igualar" ? (a.pasar ? "pasar" : "igualar") : accion;
        const diferido = await diferir(interaction, "deferUpdate", undefined, { log, etiqueta: `la acción de póker ${id}` });
        try {
            const r = await juego.actuar(client, id, interaction.user.id, { tipo });
            if (!r.ok) return await avisoPrivado(interaction, efimero(`❌ ${r.motivo}`), { diferido, metodo: "deferUpdate", log });
            if (!diferido) return await interaction.deferUpdate();
        } catch (e) {
            log.warn(`No se pudo actuar en la mesa de póker ${id}: ${e.message}`);
            return avisoPrivado(interaction, efimero("❌ No se pudo aplicar la acción."), {
                diferido,
                metodo: "deferUpdate",
                log,
            });
        }
    },

    async handleModal(client, interaction) {
        registrar(interaction);
        const [, , que, num] = interaction.customId.split("_");
        if (que === "abrir") return abrirMesa(interaction);
        const id = Number(num);
        if (que === "sentarse") {
            const r = mesas.sentarse(id, interaction.user.id, numero(interaction.fields.getTextInputValue("compra")));
            if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
            await interaction.reply(efimero("🪑 ¡Sentado! Jugarás desde la próxima mano."));
            return juego.repintar(client, id);
        }
        const m = juego.enJuego.get(id)?.mano;
        const a = m && mano.acciones(m);
        if (!a) return interaction.reply(efimero("❌ No hay ninguna mano en juego en esta mesa."));
        if (String(a.userId) !== String(interaction.user.id)) return interaction.reply(efimero("❌ No es tu turno."));
        const diferido = await diferir(interaction, "deferUpdate", undefined, { log, etiqueta: `la subida de póker ${id}` });
        try {
            const r = await juego.actuar(client, id, interaction.user.id, {
                tipo: "subir",
                total: numero(interaction.fields.getTextInputValue("total")),
            });
            if (!r.ok) return await avisoPrivado(interaction, efimero(`❌ ${r.motivo}`), { diferido, metodo: "deferUpdate", log });
            if (!diferido) return await interaction.deferUpdate();
        } catch (e) {
            log.warn(`No se pudo subir en la mesa de póker ${id}: ${e.message}`);
            return avisoPrivado(interaction, efimero("❌ No se pudo aplicar la acción."), {
                diferido,
                metodo: "deferUpdate",
                log,
            });
        }
    },
};
