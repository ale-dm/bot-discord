// Herramientas (function calling) que el Duende puede usar al responder: datos del bot, Plex y Seerr.

// Partido en services/duende/herramientas/ (DT-18): una parte por dominio. Esta fachada exporta lo mismo que antes.

const { DUENDE_PLEX_TOOL_DECLARATIONS } = require("./herramientas/plex");
const { DUENDE_SEERR_TOOL_DECLARATIONS } = require("./herramientas/seerr");
const { DUENDE_CORE_TOOL_DECLARATIONS } = require("./herramientas/core");
const { DUENDE_ECONOMIA_TOOL_DECLARATIONS } = require("./herramientas/economia");
const plex = require("./herramientas/plex");
const seerr = require("./herramientas/seerr");
const core = require("./herramientas/core");
const economia = require("./herramientas/economia");
const imagen = require("./herramientas/imagen");
const sonidos = require("./herramientas/sonidos");
const voz = require("./herramientas/voz");

const DUENDE_TOOL_EXECUTORS = {
    ...plex.DUENDE_PLEX_EXECUTORS,
    ...seerr.DUENDE_SEERR_EXECUTORS,
    ...core.DUENDE_CORE_EXECUTORS,
    ...economia.DUENDE_ECONOMIA_EXECUTORS,
    ...imagen.DUENDE_IMAGEN_EXECUTORS,
    ...sonidos.DUENDE_SONIDOS_EXECUTORS,
    ...voz.DUENDE_VOZ_EXECUTORS,
};

module.exports = {
    DUENDE_CORE_TOOL_DECLARATIONS,
    DUENDE_PLEX_TOOL_DECLARATIONS,
    DUENDE_SEERR_TOOL_DECLARATIONS,
    DUENDE_ECONOMIA_TOOL_DECLARATIONS,
    DUENDE_IMAGEN_TOOL_DECLARATIONS: imagen.DUENDE_IMAGEN_TOOL_DECLARATIONS,
    DUENDE_SONIDOS_TOOL_DECLARATIONS: sonidos.DUENDE_SONIDOS_TOOL_DECLARATIONS,
    DUENDE_VOZ_TOOL_DECLARATIONS: voz.DUENDE_VOZ_TOOL_DECLARATIONS,
    DUENDE_TOOL_EXECUTORS,
};
