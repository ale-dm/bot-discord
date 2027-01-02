// Panel admin → 🩺 Sistema (#1365): diagnóstico, 💎 TTCL, latencias, nivel de log en caliente, 🔔 alertas por DM y 🤖
// probar la IA (OpenCode o, si no está activo, el modelo de Gemini). Las vistas V2 están en sistemaVistas.js y
// sistemaAlertas.js; aquí siguen los mismos permisos, ids, auditoría y reglas de siempre.
const { MessageFlags } = require("discord.js");
const adminAudit = require("../systems/adminAudit");
const logger = require("../core/logger");
const { paginaDeId } = require("../paneles/menuPaginado");
const { COLOR_EXITO, COLOR_AVISO, COLOR_ERROR, responderPantallaAdmin } = require("./pantallaAdmin");
const { PAGINAS_SIS_HOME, buildDiagnostico, buildTtcl, buildLatencias, buildResultadoSistema } = require("./sistemaVistas");
const { buildAlertas, probarAlertas, alternarCategoria, abrirModalAlertas, handleAlertasModal } = require("./sistemaAlertas");
const { handleExtrasButton, handleExtrasSelect } = require("./sistemaExtras");

const log = logger.createLogger("Diagnóstico");

const gremioDe = (interaction) => interaction.guild?.name || "";

// 🤖 Probar IA: el proveedor que responde de verdad. Con OPENCODE_CHAT=1 se prueba OpenCode (no gasta saldo de Gemini,
// que queda de respaldo); si no, el modelo de Gemini del servidor con una llamada de herramienta, como antes.
async function probarIA(interaction) {
    const opencode = require("../services/llm/opencode");
    if (!opencode.chatActivo()) return probarGemini(interaction);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const modelo = opencode.config().modeloChat;
    const t0 = Date.now();
    try {
        const texto = await opencode.generarTexto({ prompt: "Responde solo: ok", maxTokens: 64, temperature: 0, timeoutMs: 30000 });
        log.info(`Prueba de OpenCode por ${interaction.user.tag}: ok con ${modelo} (${Date.now() - t0} ms)`);
        await interaction.editReply(
            buildResultadoSistema({
                titulo: "✅ OpenCode responde",
                detalle:
                    `OpenCode con **${modelo}** responde en ${((Date.now() - t0) / 1000).toFixed(1)} s («${texto.slice(0, 80)}»).\n` +
                    "Gemini queda de respaldo y no se prueba aquí para no gastar saldo.",
                color: COLOR_EXITO,
                gremio: gremioDe(interaction),
            }),
        );
    } catch (e) {
        log.warn(`Prueba de OpenCode por ${interaction.user.tag}: ${e.message}`);
        await interaction.editReply(
            buildResultadoSistema({
                titulo: "❌ OpenCode no responde",
                detalle:
                    `OpenCode con **${modelo}** no responde: ${String(e.message || e).slice(0, 1500)}\n` +
                    "Mientras tanto, el Duende tira de Gemini.",
                color: COLOR_ERROR,
                gremio: gremioDe(interaction),
            }),
        );
    }
    return true;
}

function resultadoGemini(r, gremio) {
    const detalle = require("../services/duende/gemini").textoComprobacion(r);
    if (r.ok) return buildResultadoSistema({ titulo: "✅ Gemini responde", detalle, color: COLOR_EXITO, gremio });
    if (!r.existe) {
        return buildResultadoSistema({ titulo: "❌ El modelo de Gemini no existe", detalle, color: COLOR_ERROR, gremio });
    }
    if (r.error) return buildResultadoSistema({ titulo: "❌ Gemini no responde", detalle, color: COLOR_ERROR, gremio });
    return buildResultadoSistema({ titulo: "⚠️ Gemini no pasó la prueba", detalle, color: COLOR_AVISO, gremio });
}

async function probarGemini(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { comprobarModelo, modeloDe } = require("../services/duende/gemini");
    try {
        const r = await comprobarModelo(modeloDe(interaction.guildId));
        log.info(`Comprobación del modelo de Gemini por ${interaction.user.tag}: ${r.ok ? "ok" : r.motivo}`);
        await interaction.editReply(resultadoGemini(r, gremioDe(interaction)));
    } catch (e) {
        log.warn(`Comprobación del modelo de Gemini por ${interaction.user.tag}: ${e.message}`);
        await interaction.editReply(
            buildResultadoSistema({
                titulo: "❌ Gemini no responde",
                detalle: String(e?.message || e).slice(0, 1500),
                color: COLOR_ERROR,
                gremio: gremioDe(interaction),
            }),
        );
    }
    return true;
}

// Genera una frase con la voz global del servidor (Edge y, si falla, Gemini, como /voz y el Duende) y la adjunta para oírla.
async function probarVoz(interaction) {
    const { enviarMuestra } = require("../services/vozMuestra");
    const vozAjustes = require("../systems/duende/vozAjustes");
    const ajustes = vozAjustes.vozGlobal(interaction.guildId);
    return enviarMuestra(
        interaction,
        ajustes,
        `🔊 Voz (${vozAjustes.describir(ajustes)})`,
        "Hola, soy el Duende. Si me oyes, la voz funciona.",
    );
}

const mostrarDiagnostico = (interaction, aviso, pagina) =>
    responderPantallaAdmin(
        interaction,
        () => buildDiagnostico(interaction.client, interaction.guildId, aviso, pagina, { gremio: gremioDe(interaction) }),
        { edicion: true },
    );

async function handleSistemaButton(interaction) {
    const id = interaction.customId;
    if (await handleExtrasButton(interaction)) return true;
    const categoria = /^paneladmin_sis_alertas_tipo_(\w+)$/.exec(id)?.[1];
    if (categoria) return alternarCategoria(interaction, categoria);
    if (id === "paneladmin_sis_home") {
        await mostrarDiagnostico(interaction, "", 0);
        return true;
    }
    const paginaDiagnostico = paginaDeId(PAGINAS_SIS_HOME, id);
    if (paginaDiagnostico !== null) {
        await mostrarDiagnostico(interaction, "", paginaDiagnostico);
        return true;
    }
    if (id === "paneladmin_sis_ttcl") {
        await responderPantallaAdmin(interaction, () => buildTtcl(interaction.guildId, { gremio: gremioDe(interaction) }), {
            edicion: true,
        });
        return true;
    }
    if (id === "paneladmin_sis_alertas") {
        await responderPantallaAdmin(interaction, () => buildAlertas(interaction.guild, "", { gremio: gremioDe(interaction) }), {
            edicion: true,
        });
        return true;
    }
    if (id === "paneladmin_sis_latencias") {
        await responderPantallaAdmin(interaction, () => buildLatencias({ gremio: gremioDe(interaction) }), { edicion: true });
        return true;
    }
    if (id === "paneladmin_sis_alertas_editar") return abrirModalAlertas(interaction);
    if (id === "paneladmin_sis_alertas_probar") return probarAlertas(interaction);
    // 📊 Vista previa del resumen semanal (F-AD-02): lo que llegaría ahora, solo a quien pulsa (no cuenta como enviado).
    if (id === "paneladmin_sis_resumen") {
        const { construir } = require("../systems/resumenAdmin");
        const { embedResumen } = require("../discord/mensajes/resumenSemanal");
        await interaction.reply({
            content: "📊 Así va el resumen de esta semana (llega por DM los lunes a las 09:00 a quien recibe las alertas):",
            embeds: [embedResumen(construir())],
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    if (id === "paneladmin_sis_gemini") return probarIA(interaction);
    if (id === "paneladmin_sis_voz") return probarVoz(interaction);
    return false;
}

// Nivel de log en caliente (vuelve al de .env al reiniciar).
async function handleSistemaSelect(interaction) {
    if (await handleExtrasSelect(interaction)) return true;
    if (interaction.customId !== "paneladmin_sis_log") return false;
    const nuevo = interaction.values[0];
    const anterior = logger.getLogStats().level;
    logger.setLogLevel(nuevo);
    log.warn(`Nivel de log cambiado de ${anterior} a ${nuevo} por ${interaction.user.tag}`);
    adminAudit.logAdminAction({
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        action: "logs.level",
        details: { anterior, nuevo },
    });
    await mostrarDiagnostico(interaction, `✅ Nivel de log: **${nuevo}** (antes ${anterior}). Vuelve al de .env al reiniciar.`, 0);
    return true;
}

module.exports = {
    handleSistemaButton,
    handleSistemaSelect,
    handleSistemaModal: handleAlertasModal,
    buildDiagnostico,
    buildTtcl,
    buildLatencias,
    PAGINAS_SIS_HOME,
};
