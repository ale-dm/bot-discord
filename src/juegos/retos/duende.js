// 🧙 Botones de lo que propone el Duende desde el chat (duende_acepto_* y duende_no_*, F-DU-03): solo los pulsa a quien
// se lo propuso, y es aquí, al aceptar, cuando se mueve el dinero. Un reto aceptado convierte la propuesta en el mensaje
// del reto (se juega y se repinta como cualquier otro: juegos/retos/retos); un préstamo, en su resumen.
// También el cron de los préstamos vencidos (revisarPrestamos), que avisa por DM de lo cobrado y de lo que se debe.
const retos = require("../../systems/retos");
const prestamos = require("../../systems/prestamos");
const avisosDm = require("../../systems/avisosDm");
const paneles = require("../../paneles/retos");
const propuestas = require("../../paneles/duendeEconomia");
const { interaccionV2 } = require("../../paneles/v2");
const { edicionV2 } = require("../../paneles/v2Comun");
const { createLogger } = require("../../core/logger");
const { efimero: privado } = require("../../discord/respuestas");
const { fmtNumero } = require("../../core/formato");

const log = createLogger("Duende");

/** Cron: cobra los préstamos vencidos y avisa a cada uno por DM (best-effort). */
async function revisarPrestamos(client) {
    const cobros = prestamos.vencer();
    for (const c of cobros) {
        const texto =
            c.falta > 0
                ? `🧙 Tu préstamo del Duende ha vencido: te he cobrado **${fmtNumero(c.cobrado)}** 🪙 y aún debes **${fmtNumero(c.falta)}** 🪙. ` +
                  "Se irá cobrando de lo que ganes, y hasta saldarlo no hay otro préstamo ni apuestas conmigo."
                : `🧙 Tu préstamo del Duende ha vencido y te he cobrado los **${fmtNumero(c.cobrado)}** 🪙 que faltaban. Estamos en paz.`;
        if (avisosDm.silenciado(c.userId, "prestamo")) continue;
        try {
            const usuario = await client.users.fetch(c.userId);
            await usuario.send(texto);
        } catch (e) {
            log.debug(`No se pudo avisar por DM del préstamo vencido de ${c.userId}: ${e.message}`);
        }
    }
    return cobros.length;
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["duende_acepto_", "duende_no_"], method: "handleButton", acl: "duende" }],

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction, { caerAPrivado: true, log });
        const p = propuestas.leerPropuesta(interaction.customId);
        if (!p) return interaction.reply(privado("❌ Esta propuesta no es válida."));
        if (p.userId !== interaction.user.id)
            return interaction.reply(privado("⛔ Esto el Duende se lo ha propuesto a otra persona: pídele tú lo tuyo."));
        if (p.accion === "no") return interaction.update(propuestas.mensajeCerrada(p, "no"));
        if (Date.now() > p.caduca) return interaction.update(propuestas.mensajeCerrada(p, "caducada"));

        if (p.tipo === "prestamo") {
            const r = prestamos.aceptar(p.userId, p.cantidad, interaction.guildId);
            if (!r.ok) return interaction.reply(privado(r.mensaje));
            return interaction.update(propuestas.mensajePrestamo(r.prestamo));
        }
        const r = retos.crearContraDuende({
            userId: p.userId,
            cantidad: p.cantidad,
            ...(p.tipo === "partido" ? { matchId: p.matchId, eleccion: p.eleccion } : {}),
            guildId: interaction.guildId,
            channelId: interaction.channelId,
            messageId: interaction.message?.id,
        });
        if (!r.ok) return interaction.reply(privado(r.mensaje));
        log.info(`${interaction.user.tag} acepta el reto ${r.reto.id} contra el Duende (${p.tipo}, ${p.cantidad})`);
        return interaction.update(edicionV2(paneles.mensajeReto(r.reto)));
    },

    revisarPrestamos,
};
