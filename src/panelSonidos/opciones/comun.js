// 🧰 Piezas comunes de ⚙️ Opciones del panel nuevo (#860): avisos, textos limpios y pantallas privadas en V2.
const { efimero } = require("../../discord/respuestas");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../constantes");
const { SIN_MENCIONES, contenedor, escapeMarkdown, privadoV2, quitarMenciones, texto } = require("../v2");

const PANEL_YA_NO = "El panel de /sonidos2 de este canal ya no está";
const MYINSTANTS_OCUPADO = "Alguien está buscando en MyInstants; prueba en un momento.";

const limpio = (valor) => escapeMarkdown(quitarMenciones(String(valor ?? "")));

const quienDe = (interaction) => interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "alguien";

/** Pantalla privada V2 con el contenedor azul del panel. */
function pantallaPrivada(color, ...hijos) {
    return privadoV2({ components: [contenedor(color, ...hijos)], allowedMentions: SIN_MENCIONES });
}

/** Aviso de una línea en un contenedor V2 (para actualizar una vista previa sin cambiar a texto plano). */
const pantallaAviso = (linea) => pantallaPrivada(COLOR_AZUL, texto(linea));

const caducado = (interaction) => interaction.reply(efimero(PANEL_ANTIGUO));

module.exports = {
    PANEL_YA_NO,
    MYINSTANTS_OCUPADO,
    limpio,
    quienDe,
    pantallaPrivada,
    pantallaAviso,
    caducado,
};
