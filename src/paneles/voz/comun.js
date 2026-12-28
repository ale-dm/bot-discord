// 🧰 Piezas comunes del panel /voz (#965, #702): autor visible, textos limpios y pantallas privadas en Components V2.
const { SIN_MENCIONES, contenedor, escapeMarkdown, privadoV2, quitarMenciones, texto } = require("../../panelSonidos/v2");
const { COLOR_AZUL } = require("./constantes");

const quienDe = (interaction) => interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "alguien";

/** Texto seguro para pintar: quita menciones y escapa markdown. */
const limpio = (valor) => escapeMarkdown(quitarMenciones(String(valor ?? "")));

/** Pantalla privada V2 con el contenedor azul del panel. */
function pantallaPrivada(...hijos) {
    return privadoV2({ components: [contenedor(COLOR_AZUL, ...hijos)], allowedMentions: SIN_MENCIONES });
}

/** Aviso de una línea en un contenedor V2 (para actualizar una vista previa sin cambiar a texto plano). */
const pantallaAviso = (linea, ...hijos) => pantallaPrivada(texto(linea), ...hijos);

module.exports = { quienDe, limpio, pantallaPrivada, pantallaAviso };
