// Partido en adminPanel/settings/ (DT-20): una parte por sección. Esta fachada exporta lo mismo que antes.

const { buildConfigHome } = require("./settings/vistas");
const { handleSettingsButton } = require("./settings/botones");
const { handleSettingsModal } = require("./settings/modales");
const { handleStringSelect: handleSettingsStringSelect } = require("./settings/duendeDiccionario");

module.exports = {
    buildConfigHome,
    handleSettingsButton,
    handleSettingsModal,
    handleSettingsStringSelect,
};
