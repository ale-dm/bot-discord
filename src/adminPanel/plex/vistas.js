// 🎬 Fachada de las vistas V2 de Plex (#1363): portada, trofeos, gordos, idiomas y ranking. Se conservan los nombres
// que usaban los manejadores y los tests; cada pantalla vive en su módulo.
const { createLogger } = require("../../core/logger");

const log = createLogger("PanelAdmin");

module.exports = {
    log,
    ...require("./vistaHome"),
    ...require("./vistaTrofeos"),
};
