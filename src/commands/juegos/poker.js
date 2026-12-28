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
const { efimero, publico, replySafe } = require("../../discord/respuestas");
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
    try {
        await responderConEscena(interaction, "reply", {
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
        await replySafe(interaction, efimero("❌ No se pudo publicar la mesa; se ha devuelto el efectivo."));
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
    if (!(await juego.iniciarMano(client, id)))
        return interaction.reply(efimero(`❌ Hacen falta ${mesas.MIN_JUGADORES} jugadores con fichas (o ya hay una mano en juego).`));
    return interaction.reply(efimero("🃏 ¡Cartas!"));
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
        if (accion === "cartas") {
            const mias = juego.cartasDe(id, interaction.user.id);
            if (!mias) return interaction.reply(efimero("🃏 No estás en esta mano."));
            return responderConEscena(interaction, "reply", {
                crearPayload: (conImagen) => mensajeCartas(id, mias, { conImagen }),
                dibujar: () => pokerDibujo.renderizarPrivada(vistaPrivada(id, mias)),
                nombre: "poker-cartas.png",
                log,
                etiqueta: `las cartas de la mesa ${id}`,
            });
        }
        if (accion === "subir") {
            const m = juego.enJuego.get(id)?.mano;
            const a = m && mano.acciones(m);
            if (!a || a.userId !== interaction.user.id) return interaction.reply(efimero("⏳ No es tu turno."));
            return interaction.showModal(modalSubir(id, a));
        }
        // El botón de en medio es «Pasar» o «Igualar» según lo que haya en la mesa en este momento.
        let tipo = accion;
        if (accion === "igualar") {
            const m = juego.enJuego.get(id)?.mano;
            tipo = m && mano.acciones(m)?.pasar ? "pasar" : "igualar";
        }
        const r = await juego.actuar(client, id, interaction.user.id, { tipo });
        if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
        return interaction.deferUpdate();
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
        const r = await juego.actuar(client, id, interaction.user.id, {
            tipo: "subir",
            total: numero(interaction.fields.getTextInputValue("total")),
        });
        if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
        return interaction.deferUpdate();
    },
};
