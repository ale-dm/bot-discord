// ⭐ Equipos favoritos dentro de ⚙️ Mis ajustes (#530/#1072/#1261): lista, búsqueda por nombre sin autocompletado
// (formulario y lista de resultados) y dejar de seguir. Conserva la clave ACL `favoritos` en sus componentes y el
// origen `_sec_personal` para que ⚙️ Mis ajustes vuelva a su sección.
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const favoritos = require("../systems/apuestas/favoritos");
const { MAX_OPCIONES } = require("../paneles/menuPaginado");
const { buildEquipos, buildResultadosEquipos } = require("../paneles/perfil/equipos");
const { conOrigen, origenDeId } = require("../paneles/perfil/secciones");
const { avisoRapido, esPropia, enPrivado } = require("./ajustesComun");

const PREFIJO = "perfil_ajustes_equipo";
const ORIGENES = ["personal"];

function datos(interaction) {
    const parts = interaction.customId.split("_");
    return {
        accion: parts[2],
        ownerId: parts[3],
        targetId: parts[4],
        origen: origenDeId(interaction.customId, ORIGENES),
    };
}

function formulario(ownerId, targetId, origen = null) {
    const texto = new TextInputBuilder()
        .setCustomId("texto")
        .setLabel("Nombre del equipo")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Betis")
        .setMaxLength(60)
        .setRequired(true);
    return new ModalBuilder()
        .setCustomId(conOrigen(`${PREFIJO}modal_${ownerId}_${targetId}`, origen))
        .setTitle("⭐ Seguir un equipo")
        .addComponents(new ActionRowBuilder().addComponents(texto));
}

function comprobar(interaction, ownerId, targetId) {
    if (!esPropia(interaction, ownerId, targetId)) {
        return { error: avisoRapido("⛔ Solo puedes ver y cambiar tus propios ajustes.") };
    }
    if (!interaction.guildId) return { error: avisoRapido("Este ajuste solo funciona en servidores.") };
    return null;
}

module.exports = {
    formulario,
    componentHandlers: [
        { types: ["button"], prefixes: [PREFIJO], method: "handleButton", acl: "favoritos" },
        { types: ["stringSelect"], prefixes: [PREFIJO], method: "handleSelect", acl: "favoritos" },
        { types: ["modal"], prefixes: [PREFIJO], method: "handleModal", acl: "favoritos" },
    ],

    async handleButton(client, interaction) {
        const { accion, ownerId, targetId, origen } = datos(interaction);
        const fallo = comprobar(interaction, ownerId, targetId);
        if (fallo) return interaction.reply(fallo.error);
        const userId = interaction.user.id;
        if (accion === "equiposseguir") return interaction.showModal(formulario(userId, userId, origen));
        return enPrivado(interaction, () => buildEquipos(userId, { origen }));
    },

    async handleModal(client, interaction) {
        const { ownerId, targetId, origen } = datos(interaction);
        const fallo = comprobar(interaction, ownerId, targetId);
        if (fallo) return interaction.reply(fallo.error);
        const userId = interaction.user.id;
        const texto = String(interaction.fields.getTextInputValue("texto") ?? "").trim();
        if (!texto) {
            return enPrivado(interaction, () => buildEquipos(userId, { aviso: "❌ Escribe el nombre de un equipo.", origen }));
        }
        const nombres = favoritos.equiposDisponibles({ texto, limite: MAX_OPCIONES });
        return enPrivado(interaction, () => buildResultadosEquipos(userId, texto, nombres, { origen }));
    },

    async handleSelect(client, interaction) {
        const { accion, ownerId, targetId, origen } = datos(interaction);
        const fallo = comprobar(interaction, ownerId, targetId);
        if (fallo) return interaction.reply(fallo.error);
        const userId = interaction.user.id;
        const elegido = String(interaction.values?.[0] ?? "");
        if (accion !== "equipoelegir" && accion !== "equipodejar") {
            return interaction.reply(avisoRapido("❌ Esa opción ya no existe."));
        }
        const r = accion === "equipoelegir" ? favoritos.seguir(userId, elegido) : favoritos.dejar(userId, elegido);
        const aviso = r.ok ? (accion === "equipoelegir" ? `✅ Sigues a **${r.equipo}**.` : `✅ Ya no sigues a **${r.equipo}**.`) : r.motivo;
        return enPrivado(interaction, () => buildEquipos(userId, { aviso, origen }));
    },
};
