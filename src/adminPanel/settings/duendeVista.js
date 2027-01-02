// 🤖 Config Global → Duende IA (#1354): pantalla V2 por filas (modelo, canal, mensajes solos, tono, voz y
// probabilidad) con su botón y accesos a Apodos, Perfiles y Pronunciación. Solo presentación: se conservan los mismos
// ids, formularios, permisos y auditoría; los modales de tono y voz pintan aquí o responden en privado como antes.
const { ButtonStyle, MessageFlags } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const vozAjustes = require("../../systems/duende/vozAjustes");
const opencode = require("../../services/llm/opencode");
const probabilidadCanal = require("../../systems/duende/probabilidadCanal");
const { recortar } = require("../../core/formato");
const { pantallaAdmin, responderPantallaAdmin, vieneDeMensaje, boton, fila, filaBotones } = require("../pantallaAdmin");

const MAX_TEXTO = 400;
const hora = (h) => `${String(h).padStart(2, "0")}:00`;
const gremioDe = (interaction) => interaction.guild?.name || "";

/** Líneas de la fila de modelo: con OpenCode activo enseña su modelo y el de Gemini de respaldo. */
function resumenModelo(d) {
    const comun = `Temperatura: ${d.temperature} · Historial: ${d.history_limit}`;
    if (opencode.chatActivo()) {
        return [
            `OpenCode: ${recortar(opencode.config().modeloChat, MAX_TEXTO)}`,
            `Gemini de respaldo: ${recortar(d.model || "default", MAX_TEXTO)}`,
            comun,
        ];
    }
    return [`Modelo: ${recortar(d.model || "default", MAX_TEXTO)}`, comun];
}

function resumenEspontaneo(d) {
    if (!d.espontaneo_enabled) return "Desactivados";
    if (!d.espontaneo_channel_id) return "Activos, pero sin canal elegido (no sale ninguno)";
    return `Activos en <#${recortar(d.espontaneo_channel_id, 40)}>`;
}

/** Canales formales en una línea; si hay muchos se recortan con «y N más» sin pasar del presupuesto. */
function listaFormales(d) {
    const ids = guildSettings.parseCsvIds(d.canales_formales);
    if (!ids.length) return "👔 Ningún canal formal";
    const partes = [];
    let largo = 0;
    for (const id of ids) {
        const trozo = `<#${recortar(id, 30)}>`;
        if (partes.length && largo + trozo.length + 2 > 320) {
            return `👔 Más formal en ${partes.join(", ")} y ${ids.length - partes.length} más`;
        }
        partes.push(trozo);
        largo += trozo.length + 2;
    }
    return `👔 Más formal en ${partes.join(", ")}`;
}

function resumenTono(d) {
    return [
        d.madrugada_activa
            ? `🌙 Más borde de ${hora(d.madrugada_desde)} a ${hora(d.madrugada_hasta)}`
            : "🌙 De madrugada: igual que siempre",
        listaFormales(d),
    ];
}

function resumenProbabilidad(guildId) {
    const n = probabilidadCanal.listar(guildId).length;
    if (!n) return "Sin canales ajustados: todos usan la probabilidad global";
    return n === 1 ? "1 canal ajustado" : `${n} canales ajustados`;
}

const filaDuende = (titulo, resumen, customId, etiqueta, estilo = ButtonStyle.Secondary) =>
    fila({ titulo, resumen, boton: boton(customId, etiqueta, estilo) });

/** Pantalla V2 de 🤖 Duende IA: una fila por apartado con su botón y accesos al resto del Duende. */
function buildDuendePanel(guildId, { gremio = "", aviso = "" } = {}) {
    const d = guildSettings.getSettings(guildId).duende;
    const canal = d.allowed_channel_id ? `<#${recortar(d.allowed_channel_id, 40)}>` : "cualquiera";
    const elementos = [
        filaDuende("🧠 Modelo", resumenModelo(d), "paneladmin_cfg_duende_edit", "✏️ Editar", ButtonStyle.Primary),
        filaDuende("📺 Canal permitido", canal, "paneladmin_cfg_duende_channel", "# Canal"),
        filaDuende("💬 Mensajes solos", resumenEspontaneo(d), "paneladmin_cfg_duende_espontaneo", "✏️ Editar"),
        filaDuende("🕐 Tono", resumenTono(d), "paneladmin_cfg_duende_tono", "✏️ Editar"),
        filaDuende("🔊 Voz", recortar(vozAjustes.describir(vozAjustes.vozGlobal(guildId)), 200), "paneladmin_cfg_duende_voz", "✏️ Editar"),
        filaDuende("🎯 Probabilidad por canal", resumenProbabilidad(guildId), "paneladmin_cfg_duende_prob", "Abrir ▸"),
    ];
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🤖 Duende IA",
        tituloDibujo: "DUENDE IA",
        detalle: "Modelo, tono, voz y mensajes solos",
        gremio,
        bloques: [aviso, "Configura modelo, temperatura, historial y canal permitido."].filter(Boolean),
        elementos,
        filas: [
            filaBotones(
                boton("paneladmin_apodos_home", "🏷️ Apodos", ButtonStyle.Secondary),
                boton("paneladmin_perfiles_home", "🧠 Perfiles", ButtonStyle.Secondary),
                boton("paneladmin_cfg_duende_dicc", "🗣️ Pronunciación", ButtonStyle.Secondary),
            ),
            filaBotones(
                boton("paneladmin_cfg_duende_voz_muestra", "▶️ Escuchar", ButtonStyle.Secondary),
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Abre la pantalla del Duende editando el panel (con su cabecera dibujada). */
async function mostrarDuende(interaction) {
    await responderPantallaAdmin(interaction, () => buildDuendePanel(interaction.guildId, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

/**
 * Responde a un formulario del Duende como `responderAlOrigen`: edita el mensaje del panel si viene de él y, si no,
 * contesta en privado con el texto de siempre. Al editar pasa por la pantalla V2 con su cabecera dibujada.
 */
async function responderAlOrigenDuende(interaction, construir, privado) {
    if (vieneDeMensaje(interaction)) {
        return responderPantallaAdmin(interaction, construir, { edicion: true });
    }
    return interaction.reply({ content: privado, flags: MessageFlags.Ephemeral });
}

module.exports = { buildDuendePanel, mostrarDuende, responderAlOrigenDuende };
