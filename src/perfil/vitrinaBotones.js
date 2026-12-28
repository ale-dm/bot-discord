// Botones de ⭐ Vitrina dentro de /perfil, sacados del comando para no recortar comentarios ni pasar de 400 líneas.
const { MessageFlags } = require("discord.js");
const vitrinaPanel = require("../paneles/perfil/vitrina");
const vitrinaSistema = require("../systems/logros/vitrina");
const { actualizar, responderPrivado } = require("./respuestaV2");
const { decodificarPendiente } = require("../paneles/perfil/vitrinaCodigo");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
const avisoSeleccionRota = "⚠️ No se pudo recuperar parte de la selección sin guardar; vuelve a marcar los logros.";
const PREFIJO_PENDIENTE = "perfil_vtr_";

const leerPagina = (parts, indice) => Math.max(0, parseInt(parts[indice], 10) || 0);

/** Botones de ⭐ Vitrina (abrir privada, cambiar de página, vaciar y buscar). true si lo atendió. */
async function atenderVitrina(interaction, accion, parts, userId, targetId) {
    if (!["vitrina", "vitrinapag", "vitrinavaciar", "vitrinabuscar"].includes(accion)) return false;
    if (String(targetId) !== String(userId)) {
        await interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
        return true;
    }
    if (accion === "vitrina") {
        const page = leerPagina(parts, 4);
        await responderPrivado(interaction, () =>
            vitrinaPanel.pantalla(interaction.guildId, userId, targetId, { page, guild: interaction.guild }),
        );
        return true;
    }
    if (accion === "vitrinapag") {
        await actualizar(interaction, () =>
            vitrinaPanel.pantalla(interaction.guildId, userId, targetId, {
                page: leerPagina(parts, 4),
                busqueda: vitrinaPanel.textoDeToken(parts[5]),
                guild: interaction.guild,
            }),
        );
        return true;
    }
    if (accion === "vitrinavaciar") {
        await actualizar(interaction, () => {
            vitrinaSistema.fijar(interaction.guildId, userId, []);
            return vitrinaPanel.pantalla(interaction.guildId, userId, targetId, {
                aviso: "🧹 Vitrina vacía.",
                guild: interaction.guild,
            });
        });
        return true;
    }
    if (accion === "vitrinabuscar") {
        await interaction.showModal(vitrinaPanel.modalBuscar(userId, targetId));
        return true;
    }
    return false;
}

async function guardarPendiente(interaction, parts, userId) {
    const page = leerPagina(parts, 4);
    const busqueda = vitrinaPanel.textoDeToken(parts[6]);
    const dec = decodificarPendiente(interaction.guildId, parts[5]);
    if (!dec.hay || dec.invalidos) {
        return interaction.reply(avisoRapido("❌ La selección sin guardar ya no es válida. Vuelve a marcar los logros."));
    }
    const r = vitrinaSistema.fijar(interaction.guildId, userId, dec.ids);
    if (!r.ok) return interaction.reply(avisoRapido(`❌ ${r.msg}`));
    return actualizar(interaction, () =>
        vitrinaPanel.pantalla(interaction.guildId, userId, userId, {
            page,
            busqueda,
            aviso: "✅ Vitrina guardada.",
            guild: interaction.guild,
        }),
    );
}

async function cancelarPendiente(interaction, parts, userId) {
    const page = leerPagina(parts, 4);
    const busqueda = vitrinaPanel.textoDeToken(parts[5]);
    return actualizar(interaction, () =>
        vitrinaPanel.pantalla(interaction.guildId, userId, userId, {
            page,
            busqueda,
            aviso: "↩️ Cambios descartados.",
            guild: interaction.guild,
        }),
    );
}

async function paginaPendiente(interaction, parts, userId) {
    const page = leerPagina(parts, 4);
    const busqueda = vitrinaPanel.textoDeToken(parts[6]);
    const dec = decodificarPendiente(interaction.guildId, parts[5]);
    const pendiente = dec.invalidos ? null : dec.hay ? dec.ids : null;
    return actualizar(interaction, () =>
        vitrinaPanel.pantalla(interaction.guildId, userId, userId, {
            page,
            busqueda,
            pendiente,
            aviso: dec.invalidos ? avisoSeleccionRota : null,
            guild: interaction.guild,
        }),
    );
}

/** Botones y modal de la selección pendiente de ⭐ Vitrina (`perfil_vtr_*`). */
async function atenderVitrinaPendiente(interaction, parts, userId) {
    const ownerId = parts[2];
    if (String(ownerId) !== String(userId)) {
        await interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
        return true;
    }
    const accion = parts[3];
    if (accion === "g") {
        await guardarPendiente(interaction, parts, userId);
        return true;
    }
    if (accion === "c") {
        await cancelarPendiente(interaction, parts, userId);
        return true;
    }
    if (accion === "p") {
        await paginaPendiente(interaction, parts, userId);
        return true;
    }
    if (accion === "b") {
        await interaction.showModal(vitrinaPanel.modalBuscar(userId, userId, parts[5]));
        return true;
    }
    return false;
}

module.exports = { atenderVitrina, atenderVitrinaPendiente, PREFIJO_PENDIENTE };
