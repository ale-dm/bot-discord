// 🧭 Reparte los componentes snd_* del panel nuevo a sus acciones (#858).
const sonidos = require("../systems/sonidos");
const { efimero } = require("../discord/respuestas");
const registro = require("./registro");
const acciones = require("./acciones");
const { PANEL_ANTIGUO } = require("./constantes");

const PANEL = /^snd_play_(\d+)$/;
const PAGINA = /^snd_pag_(\d+)$/;

function esPanelRegistrado(interaction) {
    const fila = registro.porMensaje(interaction.message?.id);
    return Boolean(fila && String(fila.guildId) === String(interaction.guildId));
}

function manejarSonido(interaction, id) {
    const sonido = sonidos.obtener(interaction.guildId, id);
    if (!sonido) return interaction.reply(efimero("Ese sonido ya no existe."));
    return acciones.pedirSonido(interaction, sonido);
}

/** Atiende un botón o selector snd_*; los botones son públicos. */
async function manejar(client, interaction, deps = {}) {
    if (!esPanelRegistrado(interaction)) return acciones.panelAntiguo(interaction);
    const id = String(interaction.customId ?? "");
    const play = PANEL.exec(id);
    if (play) return manejarSonido(interaction, play[1]);
    const pagina = PAGINA.exec(id);
    if (pagina) return acciones.cambiarPagina(interaction, Number(pagina[1]), deps);
    if (id === "snd_cat") return acciones.elegirCategoria(interaction, interaction.values?.[0], deps);
    if (id === "snd_azar") return acciones.sonidoAlAzar(interaction, deps);
    if (id === "snd_parar") return acciones.pararSonidos(interaction, deps);
    if (id === "snd_mi_abrir") return acciones.abrirMyInstants(interaction);
    if (id === "snd_op") return acciones.abrirOpciones(interaction);
    return interaction.reply(efimero(PANEL_ANTIGUO));
}

module.exports = { manejar, esPanelRegistrado };
