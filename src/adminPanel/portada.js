// 🛠️ Portada del panel admin (#1346): cabecera dibujada, una fila por sección con su resumen y «Abrir ▸», y abajo
// Auditoría y Refrescar. Los resúmenes son consultas de solo lectura y baratas, sin auditoría ni APIs externas; si uno
// falla, la fila sale igual con un texto neutro.
const repoDinero = require("../repositorios/dinero");
const repoCatalogo = require("../repositorios/catalogo");
const repoApuestas = require("../repositorios/apuestas");
const repoSistema = require("../repositorios/sistema");
const xp = require("../systems/xpSystem");
const pase = require("../systems/pase/ajustes");
const tienda = require("../systems/tienda");
const plexLinks = require("../systems/plexLinks");
const tautulliClient = require("../services/tautulliClient");
const sugerencias = require("../systems/sugerencias");
const sonidos = require("../systems/sonidos");
const guildSettings = require("../systems/guildSettings");
const { getLogStats } = require("../core/logger");
const { fmtNumero } = require("../core/formato");
const { momentoMadrid, inicioDiaMadrid } = require("../core/zonaMadrid");
const { pantallaAdmin, indiceSecciones, filaBotones, boton } = require("./pantallaAdmin");

const SIN_RESUMEN = "Sin resumen disponible";

/** «1 cuenta», «3 cuentas»: número en español y singular o plural. */
const plural = (n, singular, pluralForm) => `${fmtNumero(n)} ${Number(n) === 1 ? singular : pluralForm}`;

function resumenSeguro(calcular) {
    try {
        return calcular();
    } catch {
        return SIN_RESUMEN;
    }
}

function inicioDeHoy() {
    return new Date(inicioDiaMadrid(momentoMadrid(Date.now()).dia)).toISOString();
}

function resumenBanco() {
    const cuentas = repoDinero.totalCuentas();
    const banco = repoDinero.sumaBanco();
    const movimientos = repoDinero.totalMovimientosDesde(inicioDeHoy());
    return `${plural(cuentas, "cuenta", "cuentas")} · ${fmtNumero(banco)} 🪙 en banco · ${plural(movimientos, "movimiento hoy", "movimientos hoy")}`;
}

function resumenNivelesPase(guildId) {
    const recompensas = xp.getRewards(guildId).length;
    const ignorados = xp.getIgnoredChannels(guildId).length + xp.getIgnoredRoles(guildId).length;
    const activo = pase.ajustes(guildId).activo;
    return `${plural(recompensas, "recompensa", "recompensas")} · ${plural(ignorados, "ignorado", "ignorados")} · pase de batalla ${activo ? "activo" : "desactivado"}`;
}

function resumenCatalogo() {
    const total = repoCatalogo.listarObjetosConVenta().length;
    const enVenta = tienda.itemsTienda();
    const ofertas = enVenta.filter((item) => item.enOferta).length;
    const agotados = enVenta.filter((item) => item.stock !== null && item.stock <= 0).length;
    return `${plural(total, "objeto", "objetos")} · ${fmtNumero(ofertas)} en oferta · ${plural(agotados, "agotado", "agotados")}`;
}

function resumenApuestas() {
    const pendientes = repoApuestas.pendientesPorDeporte().reduce((total, fila) => total + Number(fila.partidos || 0), 0);
    const abiertas = repoApuestas.quinielasAbiertas().length;
    return (
        `${plural(pendientes, "partido con apuestas pendientes", "partidos con apuestas pendientes")} · ` +
        `${plural(abiertas, "quiniela abierta", "quinielas abiertas")}`
    );
}

function resumenPlexSeerrComunidad(guildId) {
    const vinculados = plexLinks.getLinks(guildId).length;
    const canales = tautulliClient.getAllowedChannels(guildId).length;
    const pendientes = sugerencias.pendientes(guildId, 1000).length;
    return (
        `${plural(vinculados, "vinculado", "vinculados")} · ${plural(canales, "canal permitido", "canales permitidos")} · ` +
        `${plural(pendientes, "sugerencia pendiente", "sugerencias pendientes")}`
    );
}

// Lo que hay en Configuración global, dejando ver moderación, calendario, elecciones, tickets y sorteos.
const RESUMEN_CONFIG = "Duende IA, Cripto, Casino, ACL, eventos e impuestos · moderación, calendario, elecciones, tickets y sorteos";

function resumenSistemaSonidos(guildId) {
    let dbOk = true;
    try {
        repoSistema.usuariosDelBanco();
    } catch {
        dbOk = false;
    }
    const errores = getLogStats().error || 0;
    const totalSonidos = sonidos.listar(guildId).length;
    const alertas = guildSettings.getSettings(guildId).alertas.enabled ? "activas" : "desactivadas";
    return (
        `Base de datos ${dbOk ? "OK" : "con error"} · ${plural(errores, "error", "errores")} · ` +
        `${plural(totalSonidos, "sonido", "sonidos")} · alertas ${alertas}`
    );
}

function entradasPortada(guildId) {
    return [
        {
            customId: "paneladmin_bank_home",
            titulo: "🏦 Banco y economía",
            resumen: resumenSeguro(resumenBanco),
        },
        {
            customId: "paneladmin_niveles_pase_home",
            titulo: "📈 Niveles y pase",
            resumen: resumenSeguro(() => resumenNivelesPase(guildId)),
        },
        {
            customId: "paneladmin_cat_home",
            titulo: "🛒 Catálogo y tienda",
            resumen: resumenSeguro(resumenCatalogo),
        },
        {
            customId: "paneladmin_apu_home",
            titulo: "⚽ Apuestas",
            resumen: resumenSeguro(resumenApuestas),
        },
        {
            customId: "paneladmin_media_home",
            titulo: "🎬 Plex, Seerr y comunidad",
            resumen: resumenSeguro(() => resumenPlexSeerrComunidad(guildId)),
        },
        {
            customId: "paneladmin_cfg_home",
            titulo: "⚙️ Configuración global",
            resumen: resumenSeguro(() => RESUMEN_CONFIG),
        },
        {
            customId: "paneladmin_sistema_home",
            titulo: "🩺 Sistema y sonidos",
            resumen: resumenSeguro(() => resumenSistemaSonidos(guildId)),
        },
    ];
}

/** Portada del panel admin en Components V2, con su cabecera dibujada. */
function buildPortada({ guildId, gremio = "" } = {}) {
    return pantallaAdmin({
        seccion: "portada",
        gremio,
        elementos: indiceSecciones({
            titulo: "🗂️ Secciones",
            intro: "Elige qué parte del panel quieres abrir.",
            entradas: entradasPortada(guildId),
            customIdDe: (entrada) => entrada.customId,
        }),
        filas: [filaBotones(boton("paneladmin_audit", "🧾 Auditoría"), boton("paneladmin_home", "🔄 Refrescar"))],
    });
}

module.exports = {
    buildPortada,
    SIN_RESUMEN,
    resumenes: { resumenBanco, resumenNivelesPase, resumenCatalogo, resumenApuestas, resumenPlexSeerrComunidad, resumenSistemaSonidos },
};
