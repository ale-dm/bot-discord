// Panel admin → ⚙️ Config Global → 🏆 Semanal: la clasificación semanal con premios (F-EC-03). Canal donde se publica
// (sin canal, ni se publica ni se paga), premio de cada categoría, cuándo fue la última y quién ganaría si fuera ahora.
// Las pantallas V2 viven en clasificacionVista.js; aquí quedan los mismos ids, reglas y auditoría.
const { MessageFlags } = require("discord.js");
const guildSettings = require("../systems/guildSettings");
const adminAudit = require("../systems/adminAudit");
const clasificacion = require("../systems/clasificacionSemanal");
const { simpleModal } = require("./common");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const { asegurar } = require("../systems/miembrosPresentes");
const { ID_HOME, buildClasificacionHome, buildPromptCanal, buildCanalGuardado } = require("./clasificacionVista");

const gremioDe = (interaction) => interaction.guild?.name || "";

async function handleClasificacionButton(interaction) {
    const id = interaction.customId;
    const gremio = gremioDe(interaction);
    const home = (aviso = "") =>
        responderPantallaAdmin(
            interaction,
            async () => buildClasificacionHome(interaction.guildId, aviso, await asegurar(interaction.guild), { gremio }),
            { edicion: true },
        );
    if (id === ID_HOME) {
        await home();
        return true;
    }
    if (id === "paneladmin_semanal_canal") {
        await interaction.reply(buildPromptCanal({ gremio }));
        return true;
    }
    if (id === "paneladmin_semanal_canal_quitar") {
        guildSettings.setSetting(interaction.guildId, "clasificacion.canal", "");
        adminAudit.logAdminAction({ guildId: interaction.guildId, actorId: interaction.user.id, action: "clasificacion.canal.quitar" });
        await home("🔕 Ya no se publica ni se paga la clasificación.");
        return true;
    }
    if (id === "paneladmin_semanal_premio") {
        const cfg = guildSettings.getSettings(interaction.guildId).clasificacion;
        await interaction.showModal(
            simpleModal("paneladmin_semanal_premio_modal", "Premio de la clasificación", [
                { id: "premio", label: "Monedas por categoría (0 = sin premio)", value: String(cfg.premio) },
            ]),
        );
        return true;
    }
    if (id === "paneladmin_semanal_premios") {
        const cfg = guildSettings.getSettings(interaction.guildId).clasificacion;
        await interaction.showModal(
            simpleModal(
                "paneladmin_semanal_premios_modal",
                "Premio de cada categoría",
                clasificacion.CATEGORIAS.map((c) => ({
                    id: c.id,
                    label: `${c.nombre} (vacío = el general)`.slice(0, 45),
                    value: Number(cfg[`premio_${c.id}`]) >= 0 ? String(cfg[`premio_${c.id}`]) : "",
                    required: false,
                })),
            ),
        );
        return true;
    }
    return false;
}

/** Guarda el premio de cada categoría (#372): vacío = usa el general (-1); si no, un entero de 0 a 1.000.000. */
async function guardarPremios(interaction) {
    const valores = {};
    for (const c of clasificacion.CATEGORIAS) {
        const texto = interaction.fields.getTextInputValue(c.id).trim();
        const n = texto === "" ? -1 : Number(texto);
        if (!Number.isInteger(n) || n < -1 || n > 1_000_000 || (texto !== "" && n < 0)) {
            await interaction.reply({
                content: `❌ ${c.nombre}: un número entero de 0 a 1.000.000, o vacío para usar el premio general.`,
                flags: MessageFlags.Ephemeral,
            });
            return true;
        }
        valores[`clasificacion.premio_${c.id}`] = n;
    }
    guildSettings.setManySettings(interaction.guildId, valores);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "clasificacion.premios",
        details: valores,
    });
    const gremio = gremioDe(interaction);
    await responderFormulario(interaction, async () =>
        buildClasificacionHome(interaction.guildId, "✅ Premios por categoría actualizados.", await asegurar(interaction.guild), {
            gremio,
        }),
    );
    return true;
}

async function handleClasificacionChannelSelect(interaction) {
    if (interaction.customId !== "paneladmin_semanal_canal_select") return false;
    const canalId = interaction.values[0];
    guildSettings.setSetting(interaction.guildId, "clasificacion.canal", canalId);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "clasificacion.canal",
        details: { canalId },
    });
    await responderPantallaAdmin(interaction, () => buildCanalGuardado(canalId, { gremio: gremioDe(interaction) }), {
        edicion: false,
        efimero: true,
    });
    return true;
}

async function handleClasificacionModal(interaction) {
    if (interaction.customId === "paneladmin_semanal_premios_modal") return guardarPremios(interaction);
    if (interaction.customId !== "paneladmin_semanal_premio_modal") return false;
    const premio = Number(interaction.fields.getTextInputValue("premio").trim());
    if (!Number.isInteger(premio) || premio < 0 || premio > 1_000_000) {
        await interaction.reply({
            content: "❌ El premio tiene que ser un número entero de 0 a 1.000.000.",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    guildSettings.setSetting(interaction.guildId, "clasificacion.premio", premio);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "clasificacion.premio",
        details: { premio },
    });
    const gremio = gremioDe(interaction);
    await responderFormulario(interaction, async () =>
        buildClasificacionHome(interaction.guildId, "✅ Premio actualizado.", await asegurar(interaction.guild), { gremio }),
    );
    return true;
}

module.exports = { handleClasificacionButton, handleClasificacionChannelSelect, handleClasificacionModal };
