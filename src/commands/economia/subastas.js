// 🔨 /subastas (#519): la casa de subastas de objetos entre jugadores. Las abiertas, en las que pujas y las tuyas; pujar
// (se retiene del efectivo y se devuelve si te superan), subastar un objeto del inventario y cancelar mientras nadie haya
// pujado. Reglas en systems/subastas.js, pantallas en paneles/subastas.js y avisos en discord/envios/subastas.js.
const { SlashCommandBuilder } = require("discord.js");
const { paginaDeId } = require("../../paneles/menuPaginado");
const subastas = require("../../systems/subastas");
const { inventarioDe } = require("../../systems/objetos");
const envios = require("../../discord/envios/subastas");
const {
    pantallaSubastas,
    pantallaPortadaSubastas,
    pantallaInfoSubastas,
    pantallaSubasta,
    pantallaElegirObjeto,
    modalPuja,
    modalCrear,
} = require("../../paneles/subastas");
const { responderPantalla } = require("../../perfil/tiendaRespuesta");
const { interaccionV2 } = require("../../paneles/v2");
const { fmtNumero, parsearNumero } = require("../../core/formato");
const { efimero, duenoDelMensaje } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("Subastas");
const AVISO_AJENO = "⛔ Solo quien abrió las subastas puede usar estos botones.";
const esAjeno = (interaction) => {
    const ownerId = duenoDelMensaje(interaction);
    return Boolean(ownerId && ownerId !== interaction.user.id);
};

async function pujar(interaction, subastaId) {
    const r = subastas.pujar(subastaId, interaction.user.id, parsearNumero(interaction.fields.getTextInputValue("cantidad")));
    if (!r.ok) {
        return responderPantalla(interaction, () => pantallaSubasta(interaction.user.id, subastaId, `❌ ${r.motivo}`), {
            edicion: true,
        });
    }
    const aviso = `💰 ¡Pujado! Vas ganando con **${fmtNumero(subastas.pujaMayor(subastaId).cantidad)}** 🪙.${r.prorrogada ? " ⏰ El cierre se ha alargado 2 minutos." : ""}`;
    await responderPantalla(interaction, () => pantallaSubasta(interaction.user.id, subastaId, aviso), { edicion: true });
    await envios.avisarSuperado(interaction.client, r.subasta, r.superado);
}

function crear(interaction, objetoId) {
    const campo = (id) => interaction.fields.getTextInputValue(id);
    const r = subastas.crear({
        guildId: interaction.guildId,
        userId: interaction.user.id,
        objetoId,
        precio: parsearNumero(campo("precio")),
        incremento: parsearNumero(campo("incremento")),
        horas: parsearNumero(campo("horas")),
    });
    if (!r.ok) {
        return responderPantalla(interaction, () => pantallaSubastas(interaction.user.id, "mias", 0, `❌ ${r.motivo}`), {
            edicion: true,
        });
    }
    return responderPantalla(
        interaction,
        () =>
            pantallaSubasta(
                interaction.user.id,
                r.subasta.id,
                `🔨 ¡Subasta abierta! **${r.subasta.nombre}** ya está en la casa de subastas.`,
            ),
        { edicion: true },
    );
}

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["subastas_"], method: "handleButton", acl: "subastas" },
        { types: ["stringSelect"], ids: ["subastas_sel_objeto"], method: "handleSelect", acl: "subastas" },
        { types: ["modal"], prefixes: ["subastas_modal_"], method: "handleModal", acl: "subastas" },
    ],
    data: new SlashCommandBuilder().setName("subastas").setDescription("🔨 Casa de subastas de objetos entre jugadores"),

    async run(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (!interaction.guildId) return interaction.reply(efimero("Esto solo funciona en un servidor."));
        return responderPantalla(interaction, () => pantallaSubastas(interaction.user.id), { efimero: true });
    },

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (esAjeno(interaction)) return interaction.reply(efimero(AVISO_AJENO));
        const id = interaction.customId;
        const userId = interaction.user.id;
        if (id === "subastas_info") return interaction.reply(pantallaInfoSubastas());
        if (id === "subastas_portada") {
            return responderPantalla(interaction, () => pantallaPortadaSubastas(userId), { edicion: true });
        }
        const vista = /^subastas_vista_(activas|pujas|mias)$/.exec(id);
        if (vista) return responderPantalla(interaction, () => pantallaSubastas(userId, vista[1]), { edicion: true });
        const pag = /^subastas_pag_(activas|pujas|mias)_(\d+)$/.exec(id);
        if (pag) {
            return responderPantalla(interaction, () => pantallaSubastas(userId, pag[1], Number(pag[2])), { edicion: true });
        }
        const elegir = (pagina = 0) => pantallaElegirObjeto(subastas.subastables(inventarioDe(userId)), pagina);
        if (id === "subastas_nueva") return responderPantalla(interaction, () => elegir(), { edicion: true });
        const pagObjetos = paginaDeId("subastas_objetos_", id);
        if (pagObjetos !== null) return responderPantalla(interaction, () => elegir(pagObjetos), { edicion: true });
        const [, accion, num] = /^subastas_(ver|pujar|cancelar)_(\d+)$/.exec(id) || [];
        if (accion === "ver") return responderPantalla(interaction, () => pantallaSubasta(userId, Number(num)), { edicion: true });
        if (accion === "pujar") {
            const s = subastas.obtener(Number(num));
            if (!s || s.estado !== "abierta" || s.cierra <= Date.now()) {
                return responderPantalla(interaction, () => pantallaSubasta(userId, Number(num), "❌ Esta subasta ya está cerrada."), {
                    edicion: true,
                });
            }
            return interaction.showModal(modalPuja(s));
        }
        if (accion === "cancelar") {
            const r = subastas.cancelar(Number(num), userId);
            return responderPantalla(
                interaction,
                () =>
                    pantallaSubastas(
                        userId,
                        "mias",
                        0,
                        r.ok ? `✖️ Subasta cancelada: **${r.subasta.nombre}** vuelve a tu inventario.` : `❌ ${r.motivo}`,
                    ),
                { edicion: true },
            );
        }
    },

    async handleSelect(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (esAjeno(interaction)) return interaction.reply(efimero(AVISO_AJENO));
        const objetoId = Number(interaction.values[0]);
        const objeto = subastas.subastables(inventarioDe(interaction.user.id)).find((o) => o.id === objetoId);
        if (!objeto) {
            return responderPantalla(interaction, () => pantallaSubastas(interaction.user.id, "mias", 0, "❌ Ya no tienes ese objeto."), {
                edicion: true,
            });
        }
        return interaction.showModal(modalCrear(objeto));
    },

    async handleModal(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        if (esAjeno(interaction)) return interaction.reply(efimero(AVISO_AJENO));
        const puja = /^subastas_modal_puja_(\d+)$/.exec(interaction.customId);
        if (puja) return pujar(interaction, Number(puja[1]));
        const nueva = /^subastas_modal_crear_(\d+)$/.exec(interaction.customId);
        if (nueva) return crear(interaction, Number(nueva[1]));
    },
};
