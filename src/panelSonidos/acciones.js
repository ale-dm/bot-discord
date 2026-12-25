// 🎬 Acciones de los botones del panel público nuevo (#858): pulsar, azar, parar, página y categoría.
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const control = require("../systems/sonidos/control");
const sonando = require("../systems/sonidos/sonando");
const { registrarEspera } = require("../systems/sonidos/latencia");
const { esAdmin, canalesVoz } = require("../core/permisos");
const { efimero } = require("../discord/respuestas");
const registro = require("./registro");
const lista = require("./lista");
const { pantallaPanel } = require("./panel");
const { premiarSonido } = require("./premiar");
const myinstants = require("./myinstants");
const menu = require("./opciones/menu");
const { TODAS, PANEL_ANTIGUO } = require("./constantes");

const quienDe = (interaction) => interaction.member?.displayName || interaction.user?.globalName || interaction.user?.username || "";
const vistaDe = (fila) => ({ pagina: fila.pagina, categoria: fila.categoria, orden: fila.orden });
const panelAntiguo = (interaction) => interaction.reply(efimero(PANEL_ANTIGUO));

/** Pide un sonido; si suena bien no contesta nada y solo hay aviso privado si no se puede. */
async function pedirSonido(interaction, sonido, deps = {}) {
    const sistema = deps.sonidos || sonidos;
    const ajustesUsados = deps.ajustes || ajustes;
    const acceso = ajustesUsados.puedeUsar(sonido.id, interaction.member);
    if (!acceso.ok) {
        return interaction.reply(efimero(`🔒 Ese sonido es solo para ${acceso.roles.map((r) => `<@&${r}>`).join(", ")}.`));
    }
    await interaction.deferUpdate();
    const canal = interaction.member?.voice?.channel ?? null;
    let dejaDeSonar = null;
    const anunciar = deps.sonando || sonando;
    const premiar = deps.premiarSonido || premiarSonido;
    const r = await sistema.reproducir(interaction.guildId, canal, sonido, {
        userId: interaction.user.id,
        alEmpezar: (info) => {
            registrarEspera(interaction, info);
            dejaDeSonar = anunciar.anunciar({
                guildId: interaction.guildId,
                sonidoId: sonido.id,
                nombre: sonido.nombre,
                quien: quienDe(interaction),
                ...(info?.efecto && { efecto: info.efecto }),
            });
            premiar(interaction, { autorId: sonido.creado_por });
        },
    });
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** Un sonido al azar de los que esa persona puede usar. */
function sonidoAlAzar(interaction, deps = {}) {
    const sistema = deps.sonidos || sonidos;
    const ajustesUsados = deps.ajustes || ajustes;
    const usables = sistema.listar(interaction.guildId).filter((s) => ajustesUsados.puedeUsar(s.id, interaction.member).ok);
    const sonido = usables[Math.floor(Math.random() * usables.length)] ?? null;
    const pedir = deps.pedirSonido || pedirSonido;
    return sonido ? pedir(interaction, sonido, deps) : interaction.reply(efimero("Todavía no hay sonidos para elegir."));
}

/** ⏹️ Parar: admins o quien esté en el canal de voz del bot. */
function pararSonidos(interaction, deps = {}) {
    const sistema = deps.sonidos || sonidos;
    const controlador = deps.control || control;
    const { canalMiembro, canalBot } = canalesVoz(interaction);
    if (!controlador.puedeControlarVoz(esAdmin(interaction), canalMiembro, canalBot)) {
        return interaction.reply(efimero("Para parar los sonidos, entra en el canal de voz donde estoy."));
    }
    if (!sistema.parar(interaction.guildId)) return interaction.reply(efimero("No está sonando nada."));
    return interaction.deferUpdate();
}

function filaRegistrada(interaction) {
    return registro.porMensaje(interaction.message?.id);
}

function guardarYRepintar(interaction, fila, propuesta) {
    const vista = lista.preparar(interaction.guildId, propuesta).vista;
    registro.guardarVista(fila.canalId ?? interaction.channelId ?? interaction.channel?.id, vista);
    return interaction.update(pantallaPanel(interaction.guildId, vista));
}

/** Cambia de página leyendo la vista del registro; la página se ajusta a las que existen. */
function cambiarPagina(interaction, destino) {
    const fila = filaRegistrada(interaction);
    if (!fila) return panelAntiguo(interaction);
    return guardarYRepintar(interaction, fila, { ...vistaDe(fila), pagina: destino });
}

/** Cambia la categoría (vuelve a la página 0); una categoría que ya no existe se trata como «Todas». */
function elegirCategoria(interaction, valor) {
    const fila = filaRegistrada(interaction);
    if (!fila) return panelAntiguo(interaction);
    const categoria = valor === TODAS ? "" : String(valor ?? "");
    return guardarYRepintar(interaction, fila, { pagina: 0, categoria, orden: fila.orden });
}

const abrirMyInstants = (interaction, deps = {}) => myinstants.abrir(interaction, deps);
const abrirOpciones = (interaction, deps = {}) => menu.abrir(interaction, deps);

module.exports = {
    pedirSonido,
    sonidoAlAzar,
    pararSonidos,
    cambiarPagina,
    elegirCategoria,
    abrirMyInstants,
    abrirOpciones,
    panelAntiguo,
};
