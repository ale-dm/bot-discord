// 🔊 Piezas comunes de las vistas V2 de sonidos y propuestas (#1367): ids y etiquetas de vuelta, estados en una
// línea, nombres seguros y pantallas de resultado o aviso. Conserva datos, reglas y menciones seguras.
const { escapeMarkdown } = require("discord.js");
const silencio = require("../systems/sonidos/silencio");
const { quitarMenciones } = require("../panelSonidos/v2");
const { COLOR_EXITO, COLOR_ERROR, pantallaAdmin, pantallaResultadoAdmin } = require("./pantallaAdmin");

const ID_HOME = "paneladmin_sonidos_home";
const ID_AJUSTES = "paneladmin_sonidos_ajustes";
const VOLVER_HOME = "◀ Sonidos";
const VOLVER_AJUSTES = "◀ Ajustes";
const VOLVER_EVENTOS = "◀ Eventos";
const MAX_FILAS = 6;
const PRESUPUESTO = 2200;

/** Nombre seguro para pintar: sin menciones y con el markdown escapado. */
const limpio = (valor) => escapeMarkdown(quitarMenciones(String(valor ?? "")));

/** El estado del modo caos, en una línea. */
const lineaCaos = (cfg) =>
    cfg.caos ? "🎲 Modo caos **activado**: un sonido al azar cada 5–15 min mientras esté en voz con alguien." : "🎲 Modo caos desactivado.";

/** El estado del silencio, en una línea. */
function lineaSilencio(cfg) {
    if (cfg.apagado) return "🌙 Sonidos **apagados** del todo.";
    const horario = silencio.validarHorario(cfg.silencio_desde, cfg.silencio_hasta);
    return horario.ok && horario.desde
        ? `🌙 En silencio de **${horario.desde}** a **${horario.hasta}** (hora de Madrid).`
        : "🌙 Sin horario de silencio.";
}

/** Resultado (o error) de una acción de sonidos en V2, con título corto, detalle y vuelta. */
function buildResultadoSonidos({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    volverId = ID_HOME,
    volverEtiqueta = VOLVER_HOME,
    gremio = "",
} = {}) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId, volverEtiqueta, gremio });
}

/** Aviso V2 efímero para respuestas nuevas (probar un sonido no edita el mensaje del panel). */
function buildAvisoSonidos({ titulo, detalle = "", color = COLOR_EXITO, gremio = "" } = {}) {
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: `## ${titulo}`,
        gremio,
        sinDibujo: true,
        color,
        bloques: detalle ? [detalle] : [],
        efimero: true,
    });
}

/** Error de sonido inexistente, con vuelta a la pantalla indicada. */
const buildSonidoNoExiste = ({ gremio = "", volverId = ID_HOME, volverEtiqueta = VOLVER_HOME } = {}) =>
    buildResultadoSonidos({
        titulo: "❌ Ese sonido ya no existe",
        detalle: "Vuelve a Sonidos para ver la lista actual.",
        color: COLOR_ERROR,
        volverId,
        volverEtiqueta,
        gremio,
    });

module.exports = {
    ID_HOME,
    ID_AJUSTES,
    VOLVER_HOME,
    VOLVER_AJUSTES,
    VOLVER_EVENTOS,
    MAX_FILAS,
    PRESUPUESTO,
    limpio,
    lineaCaos,
    lineaSilencio,
    buildResultadoSonidos,
    buildAvisoSonidos,
    buildSonidoNoExiste,
};
