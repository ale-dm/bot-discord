// ⚖️ Botones de la comparación de logros (#994): abre las listas de lo que no comparten dos perfiles y vuelve a
// la comparación. Movido del comando `/perfil` para respetar el límite de líneas.
const compararPanel = require("../paneles/perfil/comparar");
const compararLogrosPanel = require("../paneles/perfil/compararLogros");
const { actualizar } = require("./respuestaV2");
const { origenDeId } = require("../paneles/perfil/perfilSecciones");

/** Atiende `perfil_clogros_*` y `perfil_compararver_*`; false si el botón es de otra acción. */
async function atenderCompararLogros(interaction, accion, parts, userId, targetId) {
    if (accion === "clogros") {
        const origen = origenDeId(interaction.customId);
        await actualizar(interaction, () =>
            compararLogrosPanel.buildCompararLogros(interaction.guild, userId, targetId, parts[4], parts[5], parts[6], { origen }),
        );
        return true;
    }
    if (accion === "compararver") {
        const origen = origenDeId(interaction.customId);
        await actualizar(interaction, () => compararPanel.buildComparar(interaction.guild, userId, targetId, parts[4], { origen }));
        return true;
    }
    return false;
}

module.exports = { atenderCompararLogros };
