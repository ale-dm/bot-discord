// Panel admin → ⚽ Apuestas: lo que hay en juego (partidos con apuestas pendientes y quinielas abiertas), 💸 Liquidar
// ahora (antes /pagarapuestas; normalmente lo hace solo el cron de cada hora), 🧾 Crear la quiniela de cada
// competición (también está en la propia quiniela), el canal donde se publican los resultados (y el ⭐ partido destacado
// del día), el recordatorio por DM antes de cada partido, los 🚦 límites por jugador (tope diario y máximo por partido,
// F-AP-09) y los 🏆 premios de la liga de pronósticos.
// La presentación V2 está en apuestas/vistas.js, apuestas/resultado.js y apuestas/botones.js; este fichero reúne los
// selectores y modales.
const { MessageFlags } = require("discord.js");
const adminAudit = require("../systems/adminAudit");
const guildSettings = require("../systems/guildSettings");
const { responderFormulario } = require("./pantallaAdmin");
const { buildApuestasHome } = require("./apuestas/vistas");
const { handleApuestasButton } = require("./apuestas/botones");

const gremioDe = (interaction) => interaction.guild?.name || "";

async function handleApuestasChannelSelect(interaction) {
    if (interaction.customId !== "paneladmin_apu_canal_select") return false;
    const canalId = interaction.values[0];
    guildSettings.setSetting(interaction.guildId, "apuestas.canal_resultados", canalId);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "apuestas.canal",
        details: { canalId },
    });
    await interaction.reply({
        content: `✅ Los resultados de las apuestas se publicarán en <#${canalId}> después de cada liquidación.`,
        flags: MessageFlags.Ephemeral,
    });
    return true;
}

async function handleLimitesModal(interaction) {
    const tope = Number(interaction.fields.getTextInputValue("tope").trim());
    const partido = Number(interaction.fields.getTextInputValue("partido").trim());
    if (![tope, partido].every((n) => Number.isInteger(n) && n >= 0 && n <= 100_000_000)) {
        await interaction.reply({
            content: "❌ Los límites tienen que ser números enteros, de 0 (sin límite) en adelante.",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    guildSettings.setManySettings(interaction.guildId, { "apuestas.tope_diario": tope, "apuestas.max_partido": partido });
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "apuestas.limites",
        details: { tope, partido },
    });
    await responderFormulario(interaction, () =>
        buildApuestasHome(interaction.guildId, { aviso: "✅ Límites actualizados.", gremio: gremioDe(interaction) }),
    );
    return true;
}

async function handlePremiosModal(interaction) {
    const premios = ["p1", "p2", "p3"].map((id) => Number(interaction.fields.getTextInputValue(id).trim()));
    if (!premios.every((n) => Number.isInteger(n) && n >= 0 && n <= 100_000_000)) {
        await interaction.reply({
            content: "❌ Los premios tienen que ser números enteros, de 0 (ninguno) en adelante.",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    guildSettings.setManySettings(interaction.guildId, {
        "liga.premio_1": premios[0],
        "liga.premio_2": premios[1],
        "liga.premio_3": premios[2],
    });
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "apuestas.liga_premios",
        details: { premios },
    });
    await responderFormulario(interaction, () =>
        buildApuestasHome(interaction.guildId, { aviso: "✅ Premios de la liga actualizados.", gremio: gremioDe(interaction) }),
    );
    return true;
}

/** Un campo de texto del formulario, o null si el formulario no lo trae (uno abierto antes de añadirlo). */
function leerOpcional(fields, id) {
    try {
        return fields.getTextInputValue(id);
    } catch {
        return null;
    }
}

async function handleApuestasModal(interaction) {
    if (interaction.customId === "paneladmin_apu_limites_modal") return handleLimitesModal(interaction);
    if (interaction.customId === "paneladmin_apu_premios_modal") return handlePremiosModal(interaction);
    if (interaction.customId !== "paneladmin_apu_recordatorio_modal") return false;
    const activo = interaction.fields.getRadioGroup("activo");
    const minutos = Number(interaction.fields.getTextInputValue("minutos").trim());
    if (!Number.isInteger(minutos) || minutos < 5 || minutos > 1440) {
        await interaction.reply({
            content: "❌ Los minutos tienen que ser un número entero entre 5 y 1440.",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    // Un formulario antiguo, sin el campo de la quiniela, deja lo que había (#340).
    const textoHoras = leerOpcional(interaction.fields, "horas_quiniela");
    const horas =
        textoHoras === null
            ? guildSettings.getSettings(interaction.guildId).apuestas.recordatorio_quiniela_horas
            : Number(textoHoras.trim());
    if (!Number.isInteger(horas) || horas < 0 || horas > 72) {
        await interaction.reply({
            content: "❌ Las horas antes de cerrar la quiniela son un número entero entre 0 y 72 (0 = no avisar).",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    guildSettings.setManySettings(interaction.guildId, {
        "apuestas.recordatorio": activo,
        "apuestas.recordatorio_min": minutos,
        "apuestas.recordatorio_quiniela_horas": horas,
    });
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "apuestas.recordatorio",
        details: { activo, minutos, horasQuiniela: horas },
    });
    await responderFormulario(interaction, () =>
        buildApuestasHome(interaction.guildId, { aviso: "✅ Recordatorio actualizado.", gremio: gremioDe(interaction) }),
    );
    return true;
}

module.exports = { buildApuestasHome, handleApuestasButton, handleApuestasChannelSelect, handleApuestasModal };
