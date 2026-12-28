// 🏆 Torneo de casino (#525): el torneo en marcha del servidor (en privado, con su botón de inscribirse) y el botón del
// mensaje público, los dos con la escena dibujada del podio (#1019). Se entra desde /casino → 🃏 Salas. Los crea y
// cancela un admin en /paneladmin → ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía. Reglas en systems/torneos.js,
// mensaje en paneles/torneo.js.
const torneos = require("../../systems/torneos");
const envios = require("../../discord/envios/torneos");
const { mensajeTorneo, vistaTorneo } = require("../../paneles/torneo");
const torneoDibujo = require("../../paneles/torneoDibujo");
const { responderConEscena } = require("../../discord/envios/salasComun");
const { registrarUsuario } = require("../../systems/casinoTransactions");
const { efimero } = require("../../discord/respuestas");
const { createLogger } = require("../../core/logger");

const log = createLogger("Torneos");

function registrar(interaction) {
    const u = interaction?.user;
    if (u?.id) registrarUsuario(u.id, u.username || u.id, u.tag || u.username || "");
}

module.exports = {
    componentHandlers: [{ types: ["button"], prefixes: ["torneo_"], method: "handleButton", acl: "torneo" }],

    async run(client, interaction) {
        if (!interaction.guildId) return interaction.reply(efimero("Esto solo funciona en un servidor."));
        const t = torneos.activo(interaction.guildId);
        if (!t) return interaction.reply(efimero("🏆 Ahora mismo no hay ningún torneo de casino. Los organizan los admins."));
        return responderConEscena(interaction, "reply", {
            crearPayload: (conImagen) => efimero(mensajeTorneo(t, { conImagen })),
            dibujar: () => torneoDibujo.renderizarEscena(vistaTorneo(t)),
            nombre: "torneo.png",
            log,
            etiqueta: `el torneo ${t.id}`,
        });
    },

    // torneo_inscribir_{id}
    async handleButton(client, interaction) {
        registrar(interaction);
        const id = Number(interaction.customId.slice("torneo_inscribir_".length));
        const r = torneos.inscribir(id, interaction.user.id);
        if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
        await interaction.reply(efimero(`🎟️ ¡Inscrito en el torneo #${id}! Juega a lo que toca cuando empiece.`));
        await envios.repintar(client, r.torneo);
    },
};
