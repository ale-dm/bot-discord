// 🎱 Bingo de sala (#528, dibujado en #1018): abre una sala en el canal (o enseña la que ya hay) y atiende los
// botones de la sala: entrar pagando la entrada, empezar ya (quien la abrió) y ver tu cartón en privado. Se entra
// desde /casino → 🃏 Salas. Reglas en systems/bingo.js, mensaje en paneles/bingo.js y canto en discord/envios/bingo.js.
const bingo = require("../../systems/bingo");
const envios = require("../../discord/envios/bingo");
const { mensajeSala, mensajeCarton, vistaSala, vistaCarton } = require("../../paneles/bingo");
const bingoDibujo = require("../../paneles/bingoDibujo");
const { editarConEscena, responderConEscena } = require("../../discord/envios/salasComun");
const { efimero, publico, replySafe } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("Bingo");
const NOMBRE_IMAGEN = "bingo.png";
const NOMBRE_CARTON = "bingo-carton.png";

async function repintar(client, p) {
    if (!p.messageId) return;
    await editarConEscena(client, p, {
        crearPayload: () => mensajeSala(p),
        dibujar: () => bingoDibujo.renderizarSala(vistaSala(p, 0)),
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `el bingo ${p.id}`,
    });
}

/** Cuántas bolas han salido ya; mientras se juega se calculan con el tiempo (una cada 3 segundos desde que empezó). */
function bolasSalidas(p) {
    if (p.estado === "terminada") return p.bola_ganadora;
    if (p.estado !== "jugando") return 0;
    return Math.min(p.bola_ganadora, Math.floor((Date.now() - p.empezada) / 3000));
}

function verCarton(interaction, p) {
    const mio = bingo.jugadores(p.id).find((j) => j.userId === interaction.user.id);
    if (!mio) return interaction.reply(efimero("🎫 No estás en esta sala."));
    const lista = (p.bolas || []).slice(0, bolasSalidas(p));
    return responderConEscena(interaction, "reply", {
        crearPayload: (conImagen) => mensajeCarton(p, mio, lista, { conImagen }),
        dibujar: () => bingoDibujo.renderizarCarton(vistaCarton(p, mio, lista)),
        nombre: NOMBRE_CARTON,
        log,
        etiqueta: `el cartón del bingo ${p.id}`,
    });
}

/** Publica la sala en el canal; si Discord falla, la cancela y devuelve la entrada. */
async function publicarSala(interaction, r) {
    const partida = r.partida;
    try {
        await responderConEscena(interaction, "reply", {
            crearPayload: () => publico(mensajeSala(partida)),
            dibujar: () => bingoDibujo.renderizarSala(vistaSala(partida, 0)),
            nombre: NOMBRE_IMAGEN,
            log,
            etiqueta: `la sala de bingo ${partida.id}`,
        });
        const m = await interaction.fetchReply();
        bingo.guardarMensaje(partida.id, m.id);
    } catch (e) {
        const p = bingo.obtener(partida.id);
        if (p && p.estado === "esperando") bingo.cancelar(p, Date.now());
        log.warn(`No se pudo publicar la sala de bingo ${partida.id}: ${e.message}`);
        await replySafe(interaction, efimero("❌ No se pudo publicar la sala; no se ha cobrado la entrada."));
    }
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["bingo_"], method: "handleButton", acl: "bingo" }],

    async run(client, interaction) {
        if (!interaction.guildId) return interaction.reply(efimero("Esto solo funciona en un servidor."));
        const actual = bingo.activa(interaction.guildId);
        if (actual) {
            return responderConEscena(interaction, "reply", {
                crearPayload: () =>
                    efimero(mensajeSala(actual, 0, null, { aviso: `🎱 Ya hay una sala abierta en <#${actual.channelId}>.` })),
                dibujar: () => bingoDibujo.renderizarSala(vistaSala(actual, 0)),
                nombre: NOMBRE_IMAGEN,
                log,
                etiqueta: `la sala de bingo ${actual.id}`,
            });
        }
        const r = bingo.abrir({ guildId: interaction.guildId, channelId: interaction.channelId, userId: interaction.user.id });
        if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
        return publicarSala(interaction, r);
    },

    // bingo_{entrar|empezar|carton}_{id}
    async handleButton(client, interaction) {
        const [, accion, id] = interaction.customId.split("_");
        const p = bingo.obtener(Number(id));
        if (!p) return interaction.reply(efimero("Esa sala ya no existe."));
        if (accion === "carton") return verCarton(interaction, p);
        if (accion === "entrar") {
            const r = bingo.entrar(p.id, interaction.user.id);
            if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
            if (r.llena) {
                await interaction.reply(efimero("🎟️ ¡Dentro! La sala está llena: empieza el canto."));
                return envios.arrancar(client, p.id);
            }
            await interaction.reply(efimero("🎟️ ¡Dentro! Mira tu cartón con 🎫 Mi cartón."));
            return repintar(client, r.partida);
        }
        const r = await envios.arrancar(client, p.id, { porId: interaction.user.id });
        if (r.ok === false) return interaction.reply(efimero(`❌ ${r.motivo}`));
        return interaction.reply(efimero("▶️ ¡Empieza el canto!"));
    },
};
