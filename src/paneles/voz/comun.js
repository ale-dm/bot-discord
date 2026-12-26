// 🧰 Piezas comunes del panel /voz (#965): autor visible y textos limpios de menciones y markdown.
const { escapeMarkdown, quitarMenciones } = require("../../panelSonidos/v2");

const quienDe = (interaction) => interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "alguien";

/** Texto seguro para pintar: quita menciones y escapa markdown. */
const limpio = (valor) => escapeMarkdown(quitarMenciones(String(valor ?? "")));

module.exports = { quienDe, limpio };
