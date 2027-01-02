// Partido en adminPanel/settings/ (DT-20): una parte por sección. Esta fachada exporta lo mismo que antes.

const { buildConfigHome, entradasConfig, SELECTOR_IR } = require("./settings/vistas");
const { handleSettingsButton } = require("./settings/botones");
const { handleSettingsModal } = require("./settings/modales");
const { handleStringSelect: handleSettingsStringSelect } = require("./settings/duendeDiccionario");

module.exports = {
    buildConfigHome,
    entradasConfig,
    SELECTOR_IR,
    handleSettingsButton,
    handleSettingsModal,
    handleSettingsStringSelect,
};
