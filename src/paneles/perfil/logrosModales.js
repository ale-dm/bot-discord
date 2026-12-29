// Formularios de 🏅 Logros (#688/#665): buscar por nombre y saltar a una página. Separados de logros.js para no
// pasar el límite de líneas del fichero.
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");

function sufijoFiltro(filtro) {
    return filtro && filtro !== "todos" ? `_${filtro}` : "";
}

/** Formulario para buscar logros por nombre (#688). */
function modalBuscarLogros(ownerId, targetId, includeHidden) {
    const input = new TextInputBuilder()
        .setCustomId("texto")
        .setLabel("Nombre del logro")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(40);
    return new ModalBuilder()
        .setCustomId(`perfil_modalbuscarlogros_${ownerId}_${targetId}_${includeHidden ? 1 : 0}`)
        .setTitle("Buscar logros por nombre")
        .addComponents(new ActionRowBuilder().addComponents(input));
}

/** Formulario para saltar a una página concreta de 🏅 Logros (#665). */
function modalPaginaLogros(ownerId, targetId, includeHidden, filtro) {
    const input = new TextInputBuilder()
        .setCustomId("pagina")
        .setLabel("Número de página (1 = primera)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(4);
    return new ModalBuilder()
        .setCustomId(`perfil_modalpagina_${ownerId}_${targetId}_${includeHidden ? 1 : 0}${sufijoFiltro(filtro)}`)
        .setTitle("Ir a una página de logros")
        .addComponents(new ActionRowBuilder().addComponents(input));
}

module.exports = { modalBuscarLogros, modalPaginaLogros, sufijoFiltro };
