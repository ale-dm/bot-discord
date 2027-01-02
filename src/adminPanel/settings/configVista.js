// ⚙️ Config Global (#1353): portada por filas en Components V2, con una fila por apartado y su botón, el desplegable
// «Ir a un apartado…» en todas las páginas, mantenimiento fijo (con su estado visible), paginación por presupuesto y
// vuelta a la portada del panel. Los datos son
// de solo lectura y con respaldo si fallan; los manejadores, reglas, permisos y auditoría siguen en botones.js.
const { ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const impuestos = require("../../systems/impuestos");
const eventos = require("../../systems/eventos");
const sorteos = require("../../systems/sorteos");
const rolesTemporales = require("../../systems/rolesTemporales");
const autoroles = require("../../systems/autoroles");
const { fmtNumero, recortar } = require("../../core/formato");
const {
    pantallaAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    cabeceraSeccion,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PAGINAS_CONFIG = "paneladmin_cfg_home_p_";
const SELECTOR_IR = "paneladmin_cfg_ir";
const PLACEHOLDER_IR = "Ir a un apartado…";
const CONFIG_POR_PAGINA = 4;
const PRESUPUESTO_CONFIG = 2200;
const OPCIONES_CONFIG = { tamano: CONFIG_POR_PAGINA, presupuesto: PRESUPUESTO_CONFIG, textoDe: textoFilaAdmin };
const SIN_RESUMEN = "Sin resumen disponible";

const hora = (h) => `${String(h).padStart(2, "0")}:00`;
const plural = (n, singular, pluralForm) => `${fmtNumero(n)} ${Number(n) === 1 ? singular : pluralForm}`;

function resumenSeguro(calcular) {
    try {
        const valor = calcular();
        if (Array.isArray(valor)) return valor.map((linea) => recortar(linea, 150));
        return recortar(valor, 180);
    } catch {
        return SIN_RESUMEN;
    }
}

function resumenDuende(guildId) {
    const d = guildSettings.getSettings(guildId).duende;
    const solos = d.espontaneo_enabled
        ? d.espontaneo_channel_id
            ? `en <#${d.espontaneo_channel_id}>`
            : "activos sin canal"
        : "desactivados";
    return `Modelo: **${d.model || "default"}** · Temp: **${d.temperature}** · Historial: **${d.history_limit}** · Mensajes solos: ${solos}`;
}

function resumenCripto(guildId) {
    const c = guildSettings.getSettings(guildId).cripto;
    return `${c.pausa ? "⏸️ En pausa" : "▶️ Abierto"} · Fees: **${c.fee_buy_pct} % / ${c.fee_sell_pct} %**`;
}

function resumenCasino(guildId) {
    const c = guildSettings.getSettings(guildId).casino;
    return `Apuesta **${c.min_bet} - ${c.max_bet}** · Cooldown **${c.global_cooldown_sec}s** · Límite diario **${c.daily_limit || "∞"}**`;
}

function resumenTienda(guildId) {
    const t = guildSettings.getSettings(guildId).tienda;
    return `Estado: **${t.enabled ? "Activa" : "Desactivada"}** · Cooldown **${t.buy_cooldown_sec}s** · Límite diario **${t.daily_limit || "∞"}**`;
}

function resumenAcl(guildId) {
    const acl = guildSettings.listCommandAcl(guildId);
    const apagadas = acl.filter((r) => !r.enabled).length;
    return `Reglas: **${acl.length}**${apagadas ? ` · ${plural(apagadas, "apagada", "apagadas")}` : ""}`;
}

function resumenLogros(guildId) {
    const l = guildSettings.getSettings(guildId).logros;
    return `Estado: **${l.enabled ? "Activo" : "Desactivado"}** · Multiplicador **×${l.reward_multiplier}**`;
}

function resumenImpuestos(guildId) {
    const activas = impuestos.listarReglas(guildId).filter((r) => r.activo).length;
    return `Reglas activas: **${activas}** · Bote: **${fmtNumero(impuestos.boteTotal(guildId))}**`;
}

function resumenSemanal(guildId) {
    const c = guildSettings.getSettings(guildId).clasificacion;
    return c.canal ? `Canal <#${c.canal}> · Premio **${fmtNumero(c.premio)}**` : "Sin canal (no se publica)";
}

function resumenEventos(guildId) {
    const { xp, casino } = eventos.estado(guildId);
    const partes = [];
    if (xp.activo) {
        const marcha = xp.enMarcha ? " · 🟢 en marcha" : "";
        partes.push(`⚡ XP ×${fmtNumero(xp.mult)} (${hora(xp.desde)}–${hora(xp.hasta)})${marcha}`);
    }
    if (casino.activo) parteCasino(partes, casino);
    return partes.length ? partes.join(" · ") : "Ninguno activo";
}

function parteCasino(partes, casino) {
    const marcha = casino.enMarcha ? " · 🟢 en marcha" : "";
    partes.push(`🎰 ${fmtNumero(casino.pct)} %${marcha}`);
}

function resumenAutoroles(guildId) {
    return `Roles en el menú: **${autoroles.lista(guildId).length}**`;
}

function resumenSorteos(guildId) {
    return `Sorteos activos: **${sorteos.activos(guildId).length}**`;
}

function resumenRolesTemporales(guildId) {
    return `Roles temporales activos: **${rolesTemporales.activos(guildId).length}**`;
}

function entradasModulos(guildId) {
    return [
        { customId: "paneladmin_cfg_duende", titulo: "🤖 Duende IA", resumen: resumenSeguro(() => resumenDuende(guildId)) },
        { customId: "paneladmin_cfg_cripto", titulo: "📈 Cripto", resumen: resumenSeguro(() => resumenCripto(guildId)) },
        { customId: "paneladmin_cfg_casino", titulo: "🎰 Casino", resumen: resumenSeguro(() => resumenCasino(guildId)) },
        { customId: "paneladmin_cfg_tienda", titulo: "🛒 Tienda", resumen: resumenSeguro(() => resumenTienda(guildId)) },
        { customId: "paneladmin_cfg_acl", titulo: "🔐 ACL de comandos", resumen: resumenSeguro(() => resumenAcl(guildId)) },
        { customId: "paneladmin_cfg_logros", titulo: "🏅 Logros", resumen: resumenSeguro(() => resumenLogros(guildId)) },
        {
            customId: "paneladmin_impuestos_home",
            titulo: "🏛️ Impuestos",
            resumen: resumenSeguro(() => resumenImpuestos(guildId)),
        },
        {
            customId: "paneladmin_semanal_home",
            titulo: "🏆 Clasificación semanal",
            resumen: resumenSeguro(() => resumenSemanal(guildId)),
        },
        { customId: "paneladmin_cfg_eventos", titulo: "🎉 Eventos", resumen: resumenSeguro(() => resumenEventos(guildId)) },
    ];
}

function entradasComunidad(guildId) {
    return [
        { customId: "paneladmin_com_home", titulo: "📣 Comunidad", resumen: "Sugerencias, cumpleaños, bienvenida y tickets" },
        { customId: "paneladmin_cfg_economia", titulo: "🛡️ Economía", resumen: "Seguro antirrobo y depósito a plazo" },
        {
            customId: "paneladmin_cfg_autoroles",
            titulo: "🎭 Autoroles",
            resumen: resumenSeguro(() => resumenAutoroles(guildId)),
        },
        { customId: "paneladmin_cfg_sorteos", titulo: "🎁 Sorteos", resumen: resumenSeguro(() => resumenSorteos(guildId)) },
        {
            customId: "paneladmin_rtemp_home",
            titulo: "⏳ Roles temporales",
            resumen: resumenSeguro(() => resumenRolesTemporales(guildId)),
        },
        {
            customId: "paneladmin_stats_home",
            titulo: "📊 Estadísticas",
            resumen: "Gráfica de mensajes, XP, economía, apuestas, Plex y comandos",
        },
        { customId: "paneladmin_mod_home", titulo: "⚠️ Moderación", resumen: "Strikes, umbrales, canal de log y rol de staff" },
        { customId: "paneladmin_cal_home", titulo: "📅 Calendario", resumen: "Recordatorios, competiciones y eventos propios" },
        {
            customId: "paneladmin_elec_home",
            titulo: "🗳️ Elecciones",
            resumen: "Abrir, cerrar o cancelar elecciones y sus ajustes",
        },
    ];
}

/** Las filas de apartados de Config Global, en el orden de siempre, con su resumen de solo lectura. */
function entradasConfig(guildId) {
    return [...entradasModulos(guildId), ...entradasComunidad(guildId)];
}

function filaMantenimiento(mant) {
    const activo = Boolean(mant.activo);
    const mensaje = recortar(String(mant.mensaje || ""), 120);
    const resumen = activo
        ? ["**ACTIVO** · solo los admins pueden usar el bot", `Mensaje: ${mensaje}`]
        : ["Inactivo · el bot funciona con normalidad", `Mensaje: ${mensaje}`];
    return fila({
        titulo: activo ? "🚨 Mantenimiento activo" : "🛠️ Mantenimiento",
        resumen,
        boton: boton(
            "paneladmin_cfg_mantenimiento",
            activo ? "✅ Terminar mantenimiento" : "🛠️ Modo mantenimiento",
            activo ? ButtonStyle.Success : ButtonStyle.Danger,
        ),
    });
}

const filaApartado = (entrada) =>
    fila({
        titulo: entrada.titulo,
        resumen: entrada.resumen,
        boton: boton(entrada.customId, "Abrir ▸", ButtonStyle.Secondary),
    });

/** Desplegable «Ir a un apartado…» con los 18 apartados (mismo orden, etiquetas y emojis que las filas). */
function filaSelectorApartado(entradas) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(SELECTOR_IR)
        .setPlaceholder(PLACEHOLDER_IR)
        .addOptions(entradas.map((e) => ({ label: recortar(e.titulo, 100), value: e.customId })));
    return filaBotones(menu);
}

/**
 * Pantalla de Config Global en Components V2: cabecera dibujada, fila de sección abierta, mantenimiento siempre visible,
 * una fila por apartado (paginadas de 4 en 4), el desplegable para ir a cualquiera y abajo el mensaje de mantenimiento y refrescar.
 */
function buildConfigHome(guildId, { pagina = 0, gremio = "", aviso = "" } = {}) {
    const mant = guildSettings.getSettings(guildId).mantenimiento;
    const entradas = entradasConfig(guildId);
    const pag = paginarFilasAdmin(entradas, pagina, OPCIONES_CONFIG);
    const bloques = [aviso, mant.activo ? "🚨 **Mantenimiento ACTIVO**: solo los admins pueden usar el bot." : ""].filter(Boolean);
    const filas = [
        filaSelectorApartado(entradas),
        filaBotones(
            boton("paneladmin_cfg_mantenimiento_msg", "✏️ Mensaje de mantenimiento", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "🔄 Refrescar", ButtonStyle.Primary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_CONFIG, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## ⚙️ Configuración Global",
        tituloDibujo: "CONFIGURACIÓN GLOBAL",
        detalle: "Duende, casino, tienda, ACL, impuestos y comunidad",
        gremio,
        bloques,
        elementos: [
            cabeceraSeccion({ titulo: "⚙️ Configuración global", customId: "paneladmin_home" }),
            filaMantenimiento(mant),
            ...pag.items.map(filaApartado),
        ],
        filas,
    });
}

module.exports = { PAGINAS_CONFIG, SELECTOR_IR, PLACEHOLDER_IR, OPCIONES_CONFIG, entradasConfig, resumenEventos, buildConfigHome };
