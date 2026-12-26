// 🎙️ /voz (#965): panel público en Components V2 que sustituye al antiguo comando de lectura. Solo reparte entre las piezas de paneles/voz/.
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const usoComandos = require("../../systems/usoComandos");
const acciones = require("../../paneles/voz/acciones");
const { publicar } = require("../../paneles/voz/publicar");
const { IDS, PREFIJO_BOTON, PREFIJO_MODAL, PANEL_ANTIGUO } = require("../../paneles/voz/constantes");

async function registrarUso(interaction, accion) {
    try {
        const r = await accion();
        usoComandos.registrar(interaction.guildId, "voz");
        return r;
    } catch (e) {
        usoComandos.registrar(interaction.guildId, "voz", false);
        throw e;
    }
}

const responderAntiguo = (interaction) => interaction.reply({ content: PANEL_ANTIGUO, flags: MessageFlags.Ephemeral });

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: [PREFIJO_BOTON], method: "handleButton", acl: "voz" },
        { types: ["modal"], prefixes: [PREFIJO_MODAL], method: "handleModal", acl: "voz" },
    ],

    data: new SlashCommandBuilder().setName("voz").setDescription("🎙️ Panel de voz: di algo en voz alta, mira la cola o abre los sonidos"),

    async run(client, interaction) {
        return publicar(interaction);
    },

    async handleButton(client, interaction) {
        const id = String(interaction.customId ?? "");
        if (id === IDS.decir) return registrarUso(interaction, () => acciones.abrirDecir(interaction));
        if (id === IDS.cola) return registrarUso(interaction, () => acciones.abrirCola(interaction));
        if (id === IDS.sonidos) return registrarUso(interaction, () => acciones.abrirSonidos(interaction));
        if (id.startsWith(IDS.saltar)) {
            const lecturaId = id.slice(IDS.saltar.length);
            return registrarUso(interaction, () => acciones.saltarLectura(interaction, lecturaId));
        }
        return responderAntiguo(interaction);
    },

    async handleModal(client, interaction) {
        if (String(interaction.customId ?? "") === IDS.modalDecir) {
            return registrarUso(interaction, () => acciones.enviarDecir(interaction));
        }
        return responderAntiguo(interaction);
    },
};
