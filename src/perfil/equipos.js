// ⭐ Equipos favoritos dentro de ⚙️ Mis ajustes (#530/#1072): lista, búsqueda por nombre sin autocompletado
// (formulario y lista de resultados) y dejar de seguir. Conserva la clave ACL `favoritos` en sus componentes.
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const favoritos = require("../systems/apuestas/favoritos");
const { MAX_OPCIONES } = require("../paneles/menuPaginado");
const { buildEquipos, buildResultadosEquipos } = require("../paneles/perfil/equipos");
const { avisoRapido, esPropia, enPrivado } = require("./ajustesComun");

const PREFIJO = "perfil_ajustes_equipo";

function datos(interaction) {
    const parts = interaction.customId.split("_");
    return { accion: parts[2], ownerId: parts[3], targetId: parts[4] };
}

function formulario(ownerId, targetId) {
    const texto = new TextInputBuilder()
        .setCustomId("texto")
        .setLabel("Nombre del equipo")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Betis")
        .setMaxLength(60)
        .setRequired(true);
    return new ModalBuilder()
        .setCustomId(`${PREFIJO}modal_${ownerId}_${targetId}`)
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
        const { accion, ownerId, targetId } = datos(interaction);
        const fallo = comprobar(interaction, ownerId, targetId);
        if (fallo) return interaction.reply(fallo.error);
        const userId = interaction.user.id;
        if (accion === "equiposseguir") return interaction.showModal(formulario(userId, userId));
        return enPrivado(interaction, () => buildEquipos(userId));
    },

    async handleModal(client, interaction) {
        const { ownerId, targetId } = datos(interaction);
        const fallo = comprobar(interaction, ownerId, targetId);
        if (fallo) return interaction.reply(fallo.error);
        const userId = interaction.user.id;
        const texto = String(interaction.fields.getTextInputValue("texto") ?? "").trim();
        if (!texto) {
            return enPrivado(interaction, () => buildEquipos(userId, { aviso: "❌ Escribe el nombre de un equipo." }));
        }
        const nombres = favoritos.equiposDisponibles({ texto, limite: MAX_OPCIONES });
        return enPrivado(interaction, () => buildResultadosEquipos(userId, texto, nombres));
    },

    async handleSelect(client, interaction) {
        const { accion, ownerId, targetId } = datos(interaction);
        const fallo = comprobar(interaction, ownerId, targetId);
        if (fallo) return interaction.reply(fallo.error);
        const userId = interaction.user.id;
        const elegido = String(interaction.values?.[0] ?? "");
        if (accion !== "equipoelegir" && accion !== "equipodejar") {
            return interaction.reply(avisoRapido("❌ Esa opción ya no existe."));
        }
        const r = accion === "equipoelegir" ? favoritos.seguir(userId, elegido) : favoritos.dejar(userId, elegido);
        const aviso = r.ok ? (accion === "equipoelegir" ? `✅ Sigues a **${r.equipo}**.` : `✅ Ya no sigues a **${r.equipo}**.`) : r.motivo;
        return enPrivado(interaction, () => buildEquipos(userId, { aviso }));
    },
};
