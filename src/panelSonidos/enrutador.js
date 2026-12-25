// 🧭 Reparte los componentes snd_* del panel nuevo a sus acciones (#858).
const sonidos = require("../systems/sonidos");
const { efimero } = require("../discord/respuestas");
const registro = require("./registro");
const acciones = require("./acciones");
const myinstants = require("./myinstants");
const menu = require("./opciones/menu");
const entrada = require("./opciones/entrada");
const salida = require("./opciones/salida");
const favoritos = require("./opciones/favoritos");
const escuchar = require("./opciones/escuchar");
const formularios = require("./opciones/formularios");
const importar = require("./opciones/importar");
const buscar = require("./opciones/buscar");
const historial = require("./opciones/historial");
const { PANEL_ANTIGUO } = require("./constantes");

const PANEL = /^snd_play_(\d+)$/;
const PAGINA = /^snd_pag_(\d+)$/;
const MY_PAGINA = /^snd_mi_pag\|\d+$/;
const MY_RESULTADO = /^snd_mi_p\|/;
const MY_EXACTOS = new Set(["snd_mi_volver", "snd_mi_buscar", "snd_mi_pop", "snd_mi_guardar", "snd_modal_mi"]);
const IMPORTAR = /^snd_imp_(play|ok|no)_/;

function filaDelPanel(interaction) {
    const mensajeId = interaction.message?.id;
    if (mensajeId) {
        const reg = registro.porMensaje(mensajeId);
        return reg && String(reg.guildId) === String(interaction.guildId) ? reg : null;
    }
    if (String(interaction.customId ?? "").startsWith("snd_modal_") && interaction.channelId) {
        const reg = registro.delCanal(interaction.channelId);
        return reg && String(reg.guildId) === String(interaction.guildId) && reg.modo === "myinstants" ? reg : null;
    }
    return null;
}

function esPanelRegistrado(interaction) {
    return Boolean(filaDelPanel(interaction));
}

function manejarSonido(interaction, id) {
    const sonido = sonidos.obtener(interaction.guildId, id);
    if (!sonido) return interaction.reply(efimero("Ese sonido ya no existe."));
    return acciones.pedirSonido(interaction, sonido);
}

/** Ids de ⚙️ Opciones y sus formularios/vistas previas: viven en mensajes privados, no en el panel registrado. */
function manejarPrivado(client, interaction, deps) {
    const id = String(interaction.customId ?? "");
    if (id.startsWith("snd_op_entrada")) return entrada.manejar(interaction, deps);
    if (id.startsWith("snd_op_salida")) return salida.manejar(interaction, deps);
    if (id.startsWith("snd_op_fav")) return favoritos.manejar(interaction, deps);
    if (id.startsWith("snd_op_oir")) return escuchar.manejar(interaction, deps);
    if (id.startsWith("snd_op_buscar")) return buscar.manejar(interaction, deps);
    if (id.startsWith("snd_op_hist")) return historial.manejar(interaction, deps);
    if (id.startsWith("snd_op_")) return menu.manejar(client, interaction, deps);
    if (id === "snd_modal_vol") return menu.enviarVolumen(interaction, { ...deps, client: deps.client ?? client });
    if (id === "snd_modal_buscar") return buscar.enviarBusqueda(interaction, deps);
    if (id === "snd_modal_decir") return formularios.decir(interaction, deps);
    if (id === "snd_modal_proponer") return formularios.enviarPropuesta(interaction, deps);
    if (id === "snd_modal_yt") return importar.enviarYoutube(interaction, deps);
    if (IMPORTAR.test(id)) return importar.manejar(interaction, deps);
    return null;
}

/** Atiende un botón, selector o modal snd_*; los botones son públicos. */
async function manejar(client, interaction, deps = {}) {
    const privado = manejarPrivado(client, interaction, deps);
    if (privado !== null) return privado;
    const ficha = filaDelPanel(interaction);
    if (!ficha) return acciones.panelAntiguo(interaction);
    const id = String(interaction.customId ?? "");
    const play = PANEL.exec(id);
    if (play) return manejarSonido(interaction, play[1]);
    const pagina = PAGINA.exec(id);
    if (pagina) return acciones.cambiarPagina(interaction, Number(pagina[1]), deps);
    if (id === "snd_cat") return acciones.elegirCategoria(interaction, interaction.values?.[0], deps);
    if (id === "snd_azar") return acciones.sonidoAlAzar(interaction, deps);
    if (id === "snd_parar") {
        if (ficha.modo === "myinstants") myinstants.renovar(interaction, deps.client ?? client);
        return acciones.pararSonidos(interaction, deps);
    }
    if (id === "snd_mi_abrir") return acciones.abrirMyInstants(interaction, { ...deps, client: deps.client ?? client });
    if (MY_EXACTOS.has(id) || MY_PAGINA.test(id) || MY_RESULTADO.test(id)) {
        return myinstants.manejar(interaction, { ...deps, client: deps.client ?? client });
    }
    if (id === "snd_op") return acciones.abrirOpciones(interaction, deps);
    return interaction.reply(efimero(PANEL_ANTIGUO));
}

module.exports = { manejar, esPanelRegistrado };
