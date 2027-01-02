// Panel admin → 🩺 Sistema → 🔔 Alertas: estado, categorías que llegan (#422), canal de respaldo (#423), configuración y
// prueba, en filas V2 (#1365): una fila por cosa con su botón y cada categoría con el suyo, más la vista previa del
// resumen semanal. Conserva ids, formularios, reglas y auditoría.
const { ButtonStyle, MessageFlags } = require("discord.js");
const guildSettings = require("../systems/guildSettings");
const alertas = require("../systems/alertas");
const { CREDITOS_AVISO } = require("../services/oddsApi");
const { modalConCampos, SI_NO_NUMERICO, usuariosElegidos, canalElegido } = require("./common");
const { guardarAuditado } = require("./settings/guardar");
const {
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    pantallaAdmin,
    pantallaResultadoAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton,
    fila,
    filaBotones,
} = require("./pantallaAdmin");

const VOLVER = "paneladmin_sis_home";

function textoIntro() {
    return (
        "Avisan por mensaje privado de: errores nuevos del bot (el mismo error, como mucho una vez cada 6 h), " +
        `Odds API con menos de ${CREDITOS_AVISO} créditos, Gemini sin cuota, un modelo de Gemini que no funciona al ` +
        `arrancar y copias de seguridad que fallan. Como mucho ${alertas.MAX_POR_HORA} a la hora.\n\n` +
        "Además, cada lunes a las 09:00, un 📊 resumen de la semana (errores, comandos más usados, Gemini y Odds API)."
    );
}

function textoEstado(e, guild) {
    const quien = e.adminIds.length
        ? e.adminIds.map((id) => `<@${id}>`).join(", ")
        : `el dueño del servidor${guild?.ownerId ? ` (<@${guild.ownerId}>)` : ""}`;
    const ultimas = e.historial.length
        ? e.historial.map((h) => `<t:${Math.floor(h.at / 1000)}:R> ${h.titulo} → ${h.enviadas}/${h.destinatarios}`).join("\n")
        : "Ninguna desde el arranque.";
    return [
        `**Estado** ${e.activas ? "Activas" : "Desactivadas"}`,
        `**A quién** ${quien.slice(0, 1024)}`,
        `**Canal de respaldo** ${e.canal ? `<#${e.canal}> (si nadie recibe el DM)` : "Sin canal"}`,
        `**Últimas enviadas**\n${ultimas.slice(0, 1024)}`,
    ].join("\n");
}

const botonCategoria = (id, activa) => ({
    customId: `paneladmin_sis_alertas_tipo_${id}`,
    label: activa ? "🔕 Silenciar" : "🔔 Activar",
    style: activa ? ButtonStyle.Success : ButtonStyle.Secondary,
});

function filaCategoria([id, nombre], activa) {
    const botonDe = botonCategoria(id, activa);
    return fila({
        titulo: nombre,
        resumen: activa ? "✅ Activada: se avisa de esta categoría." : "⬜ Desactivada: no se avisa.",
        boton: boton(botonDe.customId, botonDe.label, botonDe.style),
    });
}

const filaAccion = (titulo, resumen, customId, etiqueta, estilo) => fila({ titulo, resumen, boton: boton(customId, etiqueta, estilo) });

function accionesAlertas() {
    return [
        filaAccion(
            "⚙️ Configuración",
            "Activa o desactiva las alertas, a quién avisan y el canal de respaldo.",
            "paneladmin_sis_alertas_editar",
            "✏️ Configurar",
            ButtonStyle.Primary,
        ),
        filaAccion(
            "📨 Prueba",
            "Manda una alerta ahora a quien recibe las alertas.",
            "paneladmin_sis_alertas_probar",
            "📨 Probar",
            ButtonStyle.Secondary,
        ),
        filaAccion(
            "📊 Resumen semanal",
            "Vista previa de lo que llegará por DM los lunes a las 09:00.",
            "paneladmin_sis_resumen",
            "📊 Resumen semanal",
            ButtonStyle.Secondary,
        ),
    ];
}

function buildAlertas(guild, aviso = "", { gremio = "", sinDibujo = false } = {}) {
    const e = alertas.estado(guild?.id);
    const elementos = [
        ...accionesAlertas(),
        ...Object.entries(alertas.CATEGORIAS).map(([id, nombre]) => filaCategoria([id, nombre], e.tipos.includes(id))),
    ];
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## 🔔 Alertas por DM",
        tituloDibujo: "ALERTAS POR DM",
        detalle: "Avisos privados a los administradores",
        gremio,
        sinDibujo,
        color: e.activas ? COLOR_EXITO : COLOR_NEUTRO,
        bloques: [aviso, textoIntro(), textoEstado(e, guild)].filter(Boolean),
        elementos,
        filas: [filaBotones(boton(VOLVER, "◀ Sistema", ButtonStyle.Secondary))],
    });
}

function resultadoAlerta(interaction, { titulo, detalle, color }) {
    return pantallaResultadoAdmin({
        titulo,
        detalle,
        color,
        gremio: interaction.guild?.name || "",
        volverId: "paneladmin_sis_alertas",
        volverEtiqueta: "◀ Alertas",
    });
}

async function probarAlertas(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
        const enviadas = await alertas.probar(interaction.user.username);
        const total = alertas.destinatarios().length;
        if (!total) {
            await interaction.editReply(
                resultadoAlerta(interaction, {
                    titulo: "❌ No hay a quién enviar",
                    detalle: "No hay a quién enviarla: las alertas están desactivadas.",
                    color: COLOR_ERROR,
                }),
            );
        } else {
            const faltan = enviadas < total;
            await interaction.editReply(
                resultadoAlerta(interaction, {
                    titulo: faltan ? "⚠️ Alerta de prueba enviada a algunos" : "✅ Alerta de prueba enviada",
                    detalle:
                        `Alerta de prueba enviada a ${enviadas} de ${total}.` +
                        (faltan ? " Quien no la recibe tiene los DMs cerrados para el bot." : ""),
                    color: faltan ? COLOR_AVISO : COLOR_EXITO,
                }),
            );
        }
    } catch (e) {
        await interaction.editReply(
            resultadoAlerta(interaction, {
                titulo: "❌ No se pudo enviar la alerta de prueba",
                detalle: String(e?.message || e).slice(0, 1500),
                color: COLOR_ERROR,
            }),
        );
    }
    return true;
}

// Activa o desactiva una categoría de alerta sin tocar las demás (#422).
async function alternarCategoria(interaction, categoria) {
    if (!alertas.CATEGORIAS[categoria]) return false;
    const { tipos } = alertas.estado(interaction.guildId);
    const nuevos = tipos.includes(categoria) ? tipos.filter((t) => t !== categoria) : [...tipos, categoria];
    guardarAuditado(interaction.guildId, interaction.user.id, "alertas.categorias", { "alertas.tipos": nuevos.join(",") });
    await responderPantallaAdmin(interaction, () => buildAlertas(interaction.guild, "", { gremio: interaction.guild?.name || "" }), {
        edicion: true,
    });
    return true;
}

async function abrirModalAlertas(interaction) {
    const cfg = guildSettings.getSettings(interaction.guildId).alertas;
    await interaction.showModal(
        modalConCampos("paneladmin_sis_alertas_modal", "Alertas por DM", [
            { id: "activas", label: "Alertas activas", tipo: "radio", opciones: SI_NO_NUMERICO, valor: cfg.enabled ? "1" : "0" },
            {
                id: "ids",
                label: "Quién recibe las alertas",
                tipo: "usuario",
                multiple: true,
                required: false,
                valores: guildSettings.parseCsvIds(cfg.admin_ids || ""),
            },
            { id: "canal", label: "Canal de respaldo (si no llega el DM)", tipo: "canal", required: false, valor: cfg.canal || "" },
        ]),
    );
    return true;
}

async function handleAlertasModal(interaction) {
    if (interaction.customId !== "paneladmin_sis_alertas_modal") return false;
    const activas = interaction.fields.getRadioGroup("activas");
    const ids = usuariosElegidos(interaction.fields, "ids");
    const malos = ids.filter((id) => !/^\d{17,20}$/.test(id));
    if (malos.length) {
        await interaction.reply({
            content: `❌ Esto no son IDs de Discord: ${malos.join(", ").slice(0, 200)}. (Clic derecho en la persona → Copiar ID de usuario.)`,
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    guardarAuditado(interaction.guildId, interaction.user.id, "alertas.config", {
        "alertas.enabled": activas,
        "alertas.admin_ids": ids.join(","),
        "alertas.canal": canalElegido(interaction.fields, "canal"),
    });
    await responderFormulario(interaction, () =>
        buildAlertas(interaction.guild, "✅ Alertas actualizadas.", { gremio: interaction.guild?.name || "" }),
    );
    return true;
}

module.exports = { buildAlertas, probarAlertas, alternarCategoria, abrirModalAlertas, handleAlertasModal };
