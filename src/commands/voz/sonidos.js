// 🔊 /sonidos: panel de sonidos del servidor en Components V2 (#891). Público: cualquiera pulsa un sonido y el bot lo toca.
// También atiende los ids clásicos (sonido_* y sonido_modal_*) de los paneles ya publicados.
const { SlashCommandBuilder } = require("discord.js");
const enrutador = require("../../panelSonidos/enrutador");
const antiguos = require("../../panelSonidos/antiguos");
const { publicar } = require("../../panelSonidos/publicar");

module.exports = {
    componentHandlers: [
        { types: ["button", "stringSelect"], prefixes: ["snd_"], method: "handleComponent", acl: "sonidos" },
        { types: ["modal"], prefixes: ["snd_modal_"], method: "handleComponent", acl: "sonidos" },
        { types: ["button", "stringSelect"], prefixes: ["sonido_"], method: "handleAntiguo", acl: "sonidos" },
        { types: ["modal"], prefixes: ["sonido_modal_"], method: "handleAntiguo", acl: "sonidos" },
    ],
    data: new SlashCommandBuilder().setName("sonidos").setDescription("🔊 Panel de sonidos: pulsa uno y el bot lo reproduce"),

    async run(client, interaction) {
        return publicar(interaction);
    },

    async handleComponent(client, interaction) {
        return enrutador.manejar(client, interaction);
    },

    async handleAntiguo(client, interaction) {
        return antiguos.manejar(interaction);
    },
};
