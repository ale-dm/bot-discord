// /casino → 🎡 Ruleta: cobra la apuesta, enseña el GIF de la rueda girando hasta parar en el número que sale y
// después el resultado dibujado con lo ganado o perdido. Las reglas y los cobros viven en systems/casino/ruleta.
const { MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario, descontarApuesta, obtenerSaldo } = require("../../systems/casinoTransactions");
const activeGames = require("../../systems/activeGames");
const { tirarNumero, liquidarTirada, esCalleValida, ultimosNumeros } = require("../../systems/casino/ruleta");
const { createLogger } = require("../../core/logger");
const respuesta = require("./respuesta");
const ruletaImagen = require("./ruletaImagen");
const vista = require("./ruletaVista");

const log = createLogger("Ruleta");

// Una tirada a la vez por jugador: un doble clic (o Repetir durante el giro) no cobra dos apuestas ni pisa el mensaje.
const enCurso = new Set();

function tomarTurno(userId) {
    if (enCurso.has(userId)) return false;
    enCurso.add(userId);
    return true;
}

function soltarTurno(userId) {
    enCurso.delete(userId);
}

// Primeros fotogramas: diferir dentro de los 3 s de Discord, enviar el GIF del número y esperar a que pare.
async function mostrarGiro(interaction, apuesta, apDescCorta, numeroSalido) {
    try {
        await interaction.deferUpdate();
    } catch (e) {
        log.warn(`deferUpdate falló (${interaction.customId}): ${e.message}`);
    }
    const gif = ruletaImagen.leerGif(numeroSalido);
    await respuesta.responderConImagen(interaction, "editReply", {
        payload: vista.payloadGiro(apuesta, apDescCorta),
        imagen: gif,
        nombre: ruletaImagen.NOMBRE_GIF,
        log,
        etiqueta: "ruleta",
    });
    await ruletaImagen.esperarGiro();
}

// Con la rueda parada se liquida una sola vez y se enseña el resultado (o el error, sin anunciarlo).
async function mostrarResultado(interaction, userId, { apuesta, tipo, valor, numeroSalido, apDescCorta }) {
    const saldoAntes = obtenerSaldo(userId);
    // Se leen antes de liquidar para que la imagen muestre las 6 tiradas anteriores y no la actual; si falla, la
    // tirada se liquida y se paga igual.
    let ultimos = [];
    try {
        ultimos = ultimosNumeros(6);
    } catch (e) {
        log.warn(`No se pudieron leer los últimos números (${userId}): ${e.message}`);
    }
    const { exito, gananciaNet } = liquidarTirada(userId, interaction.guildId, { apuesta, tipo, valor, numero: numeroSalido });
    if (!exito) {
        activeGames.cerrar(userId, "ruleta");
        log.error(`Ruleta: no se pudo registrar el resultado de ${userId} (apuesta ${apuesta})`);
        await respuesta.enviar(
            interaction,
            "editReply",
            { content: vista.ERROR_PAGO_RULETA, embeds: [], components: [] },
            { log, etiqueta: "ruleta" },
        );
        return;
    }
    const saldoDespues = obtenerSaldo(userId);
    activeGames.cerrar(userId, "ruleta");
    const payload = vista.payloadResultado(numeroSalido, {
        apuesta,
        tipo,
        valor,
        apDescCorta,
        gananciaNet,
        saldoAntes,
        saldoDespues,
        userId,
    });
    const png = await ruletaImagen.dibujarResultado(vista.vistaResultado(numeroSalido, { apuesta, tipo, valor, gananciaNet, ultimos }));
    await respuesta.responderConImagen(interaction, "editReply", {
        payload,
        imagen: png,
        nombre: ruletaImagen.NOMBRE_PNG,
        log,
        etiqueta: "ruleta",
    });
}

async function animarYGirar(interaction, userId, apuesta, tipo, valor) {
    // 0. Una calle tiene que ser una fila del tapete (#459): si no, no se cobra nada.
    if (tipo === "calle" && !esCalleValida(valor))
        return interaction.reply({ content: vista.MENSAJE_CALLE_INVALIDA, flags: MessageFlags.Ephemeral });
    if (!tomarTurno(userId)) return interaction.reply({ content: vista.MENSAJE_EN_CURSO, flags: MessageFlags.Ephemeral });
    try {
        // 1. Descontar apuesta — comprometida antes de animar; activeGames la devuelve si el bot se reinicia a medias.
        const descuento = descontarApuesta(userId, apuesta, interaction.guildId, "ruleta");
        if (!descuento.exito) {
            await interaction.reply({ content: `❌ ${descuento.mensaje}`, flags: MessageFlags.Ephemeral });
            return;
        }
        activeGames.registrar(userId, "ruleta", interaction.guildId, apuesta, descuento.negro || 0);
        const numeroSalido = tirarNumero();
        const apDescCorta = vista.descApuesta(tipo, valor);
        // 2. Girar, parar y liquidar.
        await mostrarGiro(interaction, apuesta, apDescCorta, numeroSalido);
        await mostrarResultado(interaction, userId, { apuesta, tipo, valor, numeroSalido, apDescCorta });
    } finally {
        soltarTurno(userId);
    }
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["ruleta_"], method: "handleButton", acl: "casino" }],

    async run(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        registrarUsuario(userId, interaction.user.username, interaction.user.tag);

        const apuesta = interaction.options.getInteger("apuesta");
        const numeroExacto = interaction.options.getInteger("numero");
        const tipoStr = interaction.options.getString("tipo");

        let tipo, valor;
        if (numeroExacto !== null && numeroExacto !== undefined) {
            tipo = "numero";
            valor = String(numeroExacto);
        } else if (tipoStr) {
            [tipo, valor] = tipoStr.split(":");
        } else {
            await interaction.reply({
                content: "❌ Elige un **tipo** de apuesta o especifica un **número**.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const saldo = obtenerSaldo(userId);
        if (saldo < apuesta) {
            await interaction.reply({
                content: `❌ Saldo insuficiente. Tienes **${saldo.toLocaleString("es")}** 🪙.`,
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        // Adaptador: animarYGirar está hecho para botones (deferUpdate + editReply). Desde el comando,
        // "diferir" es deferReply, y el aviso de cobro fallido (antes de diferir) es una respuesta normal.
        const wrapped = {
            ...interaction,
            deferUpdate: async () => interaction.deferReply(),
            update: async (p) => interaction.editReply(p),
            reply: async (p) => interaction.reply(p),
            editReply: async (p) => interaction.editReply(p),
        };
        await animarYGirar(wrapped, userId, apuesta, tipo, valor);
    },

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction);
        const id = interaction.customId;
        const userId = interaction.user.id;

        // Owner check — solo quien originó el mensaje puede usar los botones
        const ownerId = interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id;
        if (ownerId && ownerId !== userId) {
            await interaction.reply({ content: "⛔ Solo quien usó el comando puede interactuar.", flags: MessageFlags.Ephemeral });
            return;
        }

        if (id.startsWith("ruleta_rept_")) {
            // ruleta_rept_{apuesta}_{tipo}_{valor}
            const sin = id.replace("ruleta_rept_", "");
            const i1 = sin.indexOf("_");
            const i2 = sin.indexOf("_", i1 + 1);
            const apuesta = parseInt(sin.slice(0, i1));
            const tipo = sin.slice(i1 + 1, i2);
            const valor = sin.slice(i2 + 1);

            const saldo = obtenerSaldo(userId);
            if (saldo < apuesta) {
                await interaction.reply({
                    content: `❌ No tienes **${apuesta.toLocaleString("es")}** 🪙 para repetir. Tienes **${saldo.toLocaleString("es")}**.`,
                    flags: MessageFlags.Ephemeral,
                });
                return;
            }

            await animarYGirar(interaction, userId, apuesta, tipo, valor);
        }
    },
};
