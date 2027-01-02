// 🩺 Vistas V2 de /paneladmin → Sistema (#1365): diagnóstico por secciones (servidor, externos y ajustes) con su
// color e icono por estado y el nivel de log en su fila; 💎 TTCL y ⏱️ latencias en bloques legibles; resultados de las
// pruebas y errores con título corto y el detalle debajo. Conserva los ids, los datos y las reglas de siempre.
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const repo = require("../repositorios/sistema");
const guildSettings = require("../systems/guildSettings");
const logger = require("../core/logger");
const latencias = require("../core/latencias");
const geminiClient = require("../services/geminiClient");
const oddsApi = require("../services/oddsApi");
const { paginaDeListaPorTexto, partirTexto, filaPaginas } = require("../paneles/menuPaginado");
const {
    COLOR_EXITO,
    COLOR_AVISO,
    COLOR_ERROR,
    COLOR_NEUTRO,
    pantallaAdmin,
    pantallaResultadoAdmin,
    boton,
    bloque,
    filaBotones,
} = require("./pantallaAdmin");

const PAGINAS_SIS_HOME = "paneladmin_sis_home_p_";
const PRESUPUESTO_CUERPO = 2800;
const MAX_ERROR = 1000;
const MAX_EN_LINEA = 90;
const log = logger.createLogger("Diagnóstico");

const SECCIONES = {
    servidor: "🖥️ Servidor",
    externos: "🌐 Externos",
    ajustes: "⚙️ Ajustes",
};

function fmtMs(ms) {
    const sec = Math.floor(ms / 1000);
    return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m ${sec % 60}s`;
}

function textoCreditos() {
    const c = oddsApi.creditosRestantes();
    if (c.restantes === null) return "sin consultar desde el arranque";
    return `**${c.restantes}** créditos restantes este mes (<t:${Math.floor(c.at / 1000)}:R>)${c.restantes < oddsApi.CREDITOS_AVISO ? " ⚠️" : ""}`;
}

// Comprueba que la base de datos responde y cuenta los usuarios del banco.
function estadoBaseDatos() {
    try {
        return { dbOk: "OK", dbUsers: repo.usuariosDelBanco() };
    } catch (e) {
        const mensaje = String(e?.message || e).slice(0, MAX_ERROR);
        log.error("La base de datos no responde:", e);
        return { dbOk: `ERROR: ${mensaje}`, dbUsers: 0 };
    }
}

function textoUltimoError(logs) {
    if (!logs.lastError) return "ninguno";
    const { at, scope, message } = logs.lastError;
    return `<t:${Math.floor(at / 1000)}:R> ${scope ? `[${scope}] ` : ""}${message}`.slice(0, MAX_ERROR);
}

function seccion(nombre, campos) {
    return campos.map((campo) => ({ ...campo, seccion: nombre }));
}

function camposServidor(client, dbOk, dbUsers, logs) {
    return seccion("servidor", [
        { name: "Uptime", value: fmtMs(process.uptime() * 1000) },
        { name: "Memoria RSS", value: `${(process.memoryUsage().rss / (1024 * 1024)).toFixed(1)} MB` },
        { name: "Comandos cargados", value: String((client.slashCommands?.size || 0) + (client.contextMenus?.size || 0)) },
        { name: "DB", value: dbOk === "OK" ? "✅ OK" : `❌ ${dbOk}` },
        { name: "Usuarios banco", value: String(dbUsers) },
        { name: "Guilds conectadas", value: String(client.guilds?.cache?.size || 0) },
        {
            name: "Logs",
            value: `${logs.error ? "⚠️" : "✅"} nivel=**${logs.level}** · consola=${logs.consoleLevel} · desde el arranque: ${logs.error} errores, ${logs.warn} avisos`,
        },
        { name: "Último error", value: `${logs.lastError ? "❌" : "✅"} ${textoUltimoError(logs)}` },
    ]);
}

// Gemini, Odds API y alertas: lo que depende de servicios externos.
function camposExternos(cfg) {
    const g = geminiClient.getUsage();
    const adminsAlerta = guildSettings.parseCsvIds(cfg.alertas.admin_ids);
    const iconoGemini = g.errores ? "⚠️ " : "";
    return seccion("externos", [
        {
            name: "Gemini (desde el arranque)",
            value: `${iconoGemini}${g.llamadas} llamadas · ${g.errores} errores (${g.cuotaAgotada} por cuota) · tokens ${g.tokensEntrada.toLocaleString("es")} entrada / ${g.tokensSalida.toLocaleString("es")} salida`,
        },
        { name: "Odds API", value: textoCreditos() },
        {
            name: "🛠️ Mantenimiento",
            value: cfg.mantenimiento.activo ? "🚨 **ACTIVO**: solo los admins usan el bot" : "desactivado",
        },
        {
            name: "Alertas por DM",
            value: cfg.alertas.enabled
                ? `activas · a ${adminsAlerta.length ? `${adminsAlerta.length} admins` : "el dueño del servidor"}`
                : "desactivadas",
        },
    ]);
}

// Ajustes de cada módulo tal cual están guardados.
function camposAjustes(cfg) {
    return seccion("ajustes", [
        {
            name: "Duende",
            value: `modelo=${cfg.duende.model || "default"} · canal=${cfg.duende.allowed_channel_id || "*"}`,
        },
        {
            name: "Cripto",
            value: `buyCD=${cfg.cripto.cooldown_buy_sec}s · sellCD=${cfg.cripto.cooldown_sell_sec}s · fee=${cfg.cripto.fee_buy_pct}/${cfg.cripto.fee_sell_pct}%`,
        },
        {
            name: "Tienda",
            value: `enabled=${cfg.tienda.enabled ? "1" : "0"} · cd=${cfg.tienda.buy_cooldown_sec}s · daily=${cfg.tienda.daily_limit || "∞"}`,
        },
        {
            name: "Logros",
            value: `enabled=${cfg.logros?.enabled ? "1" : "0"} · mult=x${cfg.logros?.reward_multiplier || 1} · off=${cfg.logros?.disabled_categories || "none"}`,
        },
    ]);
}

/** Los campos que no caben en 900 caracteres se parten en trozos con su nombre numerado. */
function camposPartidos(campos) {
    const salida = [];
    for (const campo of campos) {
        const valor = String(campo.value ?? "");
        if (valor.length <= 900) {
            salida.push(campo);
            continue;
        }
        const trozos = partirTexto(valor, 900);
        trozos.forEach((trozo, i) => salida.push({ ...campo, name: `${campo.name} (${i + 1}/${trozos.length})`, value: trozo }));
    }
    return salida;
}

function iconosEstado(dbOk, logs, cfg) {
    return {
        servidor: dbOk !== "OK" ? "❌" : logs.error > 0 ? "⚠️" : "✅",
        externos: cfg.mantenimiento.activo ? "🚨" : cfg.alertas.enabled ? "✅" : "⚠️",
        ajustes: "✅",
    };
}

/** Un campo en una línea si el valor es corto; el último error y los valores largos van debajo de su nombre. */
function textoCampo(campo) {
    const valor = String(campo.value ?? "");
    const aparte = campo.name.startsWith("Último error") || valor.includes("\n") || valor.length > MAX_EN_LINEA;
    return aparte ? `**${campo.name}**\n${valor}` : `**${campo.name}** ${valor}`;
}

/** Texto de una página del diagnóstico: secciones con su icono de estado y un campo por línea. */
function textoPagina(items, iconos) {
    const grupos = [];
    for (const campo of items) {
        let grupo = grupos.at(-1);
        if (!grupo || grupo.seccion !== campo.seccion) {
            grupo = { seccion: campo.seccion, campos: [] };
            grupos.push(grupo);
        }
        grupo.campos.push(campo);
    }
    return grupos
        .map((grupo) => `### ${SECCIONES[grupo.seccion]} · ${iconos[grupo.seccion]}\n` + grupo.campos.map(textoCampo).join("\n"))
        .join("\n\n");
}

function filaNivelLog(nivelActual) {
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("paneladmin_sis_log")
            .setPlaceholder(`Nivel de log: ${nivelActual}`)
            .addOptions(
                { label: "debug (todo, muy detallado)", value: "debug", default: nivelActual === "debug" },
                { label: "info (normal)", value: "info", default: nivelActual === "info" },
                { label: "warn (solo avisos y errores)", value: "warn", default: nivelActual === "warn" },
                { label: "error (solo errores)", value: "error", default: nivelActual === "error" },
            ),
    );
}

function accionesDiagnostico(nivelActual) {
    return [
        bloque("🎚️ Nivel de log", "Se cambia en caliente; vuelve al de .env al reiniciar."),
        filaNivelLog(nivelActual),
        bloque("📈 Datos", "TTCL, latencias y alertas."),
        filaBotones(
            boton("paneladmin_sis_ttcl", "💎 TTCL", ButtonStyle.Secondary),
            boton("paneladmin_sis_latencias", "⏱️ Latencias", ButtonStyle.Secondary),
            boton("paneladmin_sis_alertas", "🔔 Alertas", ButtonStyle.Secondary),
        ),
        bloque("🧪 Pruebas", "Probar el proveedor de IA y la voz global."),
        filaBotones(
            boton("paneladmin_sis_gemini", "🤖 Probar IA", ButtonStyle.Secondary),
            boton("paneladmin_sis_voz", "🔊 Probar voz", ButtonStyle.Secondary),
        ),
        bloque("🗄️ Programado", "Copias, tareas y mensajes programados."),
        filaBotones(
            boton("paneladmin_sis_copias", "💾 Copias", ButtonStyle.Secondary),
            boton("paneladmin_sis_tareas", "🕒 Tareas", ButtonStyle.Secondary),
            boton("paneladmin_sis_msgs", "✉️ Mensajes", ButtonStyle.Secondary),
        ),
    ];
}

function buildDiagnostico(client, guildId, aviso = "", pagina = 0, { gremio = "", sinDibujo = false } = {}) {
    const cfg = guildSettings.getSettings(guildId);
    const { dbOk, dbUsers } = estadoBaseDatos();
    const logs = logger.getLogStats();
    const todos = camposPartidos([...camposServidor(client, dbOk, dbUsers, logs), ...camposExternos(cfg), ...camposAjustes(cfg)]);
    const presupuesto = Math.max(400, PRESUPUESTO_CUERPO - (aviso ? aviso.length + 2 : 0));
    const pag = paginaDeListaPorTexto(todos, pagina, {
        tamano: 25,
        presupuesto,
        costeDe: (c) => String(c.name).length + String(c.value ?? "").length + 40,
    });
    const iconos = iconosEstado(dbOk, logs, cfg);
    const color = dbOk !== "OK" ? COLOR_ERROR : logs.error > 0 ? COLOR_AVISO : COLOR_EXITO;
    const paginas = filaPaginas(PAGINAS_SIS_HOME, pag);
    const filas = [
        ...(paginas ? [paginas] : []),
        filaBotones(
            boton("paneladmin_sis_home", "🔄 Refrescar", ButtonStyle.Primary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## 🩺 Diagnóstico del bot",
        tituloDibujo: "DIAGNÓSTICO DEL BOT",
        detalle: "Servidor, servicios externos y ajustes",
        gremio,
        sinDibujo,
        color,
        bloques: [aviso, textoPagina(pag.items, iconos)].filter(Boolean),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        elementos: accionesDiagnostico(logs.level),
        filas,
    });
}

function buildTtcl(guildId, { gremio = "", sinDibujo = false } = {}) {
    const cripto = require("../systems/cripto/mercado");
    const circulacion = cripto.ttclCirculacion();
    const pool = cripto.leerPool();
    const ultimo = repo.ultimoPrecioTtcl();
    const totalPuntos = repo.puntosDePrecio();
    const puntos24h = repo.puntosDePrecioDesde(Date.now() - 24 * 3600 * 1000);
    const holders = repo.tenedoresDeTtcl();
    const totalTtcl = repo.ttclEnCarteras();
    const bloques = [
        `### 💰 Mercado\n**Precio actual** ${Number(cripto.getTtclPrecio()).toFixed(2)} monedas\n` +
            `**Pool** ${Math.round(pool.monedas).toLocaleString("es")} monedas · ${pool.ttcl.toFixed(2)} TTCL`,
        `### 📊 Gráfica\n**Puntos gráfica** ${totalPuntos} registros (${puntos24h} en 24h)\n` +
            `**Último registro** ${ultimo ? `<t:${Math.floor(ultimo.timestamp / 1000)}:R>` : "Sin registros"}`,
        `### 👥 Carteras\n**En carteras** ${Number(circulacion).toFixed(2)} TTCL\n` +
            `**TTCL en carteras** ${Number(totalTtcl).toFixed(2)} total\n` +
            `**Holders** ${holders} usuarios con TTCL`,
        `### ⏰ Actualización\n**Próxima actualización** Cada 10 minutos automáticas`,
    ];
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## 💎 Diagnóstico TTCL",
        tituloDibujo: "DIAGNÓSTICO TTCL",
        detalle: "Precio, pool, carteras y gráfica",
        gremio,
        sinDibujo,
        color: 0x9b59b6,
        bloques,
        filas: [filaBotones(boton("paneladmin_sis_home", "◀ Sistema", ButtonStyle.Secondary))],
    });
}

/** ⏱️ Latencias (#481): p50 y p95 de lo que tarda cada manejador (mensajes, botones y formularios, tareas). */
function buildLatencias({ gremio = "", sinDibujo = false } = {}) {
    const tabla =
        `Los 15 más lentos (por p95), con las últimas ${latencias.MAX_MUESTRAS} muestras de cada uno desde el arranque. ` +
        "Todo en milisegundos. `mensaje:duende` incluye la espera a la IA.\n\n" +
        `\`\`\`\n${latencias.tabla(15)}\n\`\`\``;
    return pantallaAdmin({
        seccion: "sistema",
        titulo: "## ⏱️ Latencias por manejador",
        tituloDibujo: "LATENCIAS",
        detalle: "p50 y p95 de los manejadores más lentos",
        gremio,
        sinDibujo,
        color: 0x3498db,
        bloques: [tabla, `🧱 ${latencias.lineaBucle()}`],
        filas: [
            filaBotones(
                boton("paneladmin_sis_latencias", "🔄 Refrescar", ButtonStyle.Primary),
                boton("paneladmin_sis_home", "◀ Sistema", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Vista previa V2 del 📊 resumen semanal de admins, con los mismos datos que el DM (#1369). */
function buildResumenSemanal(r, { gremio = "" } = {}) {
    return pantallaAdmin({
        seccion: "sistema",
        titulo: `## ${r.titulo}`,
        sinDibujo: true,
        color: r.color,
        gremio,
        bloques: [
            "📊 Así va el resumen de esta semana (llega por DM los lunes a las 09:00 a quien recibe las alertas):",
            r.descripcion,
            ...r.campos.map((c) => `**${c.name}**\n${c.value}`),
            `-# ${r.pie}`,
        ],
        filas: [filaBotones(boton("paneladmin_sis_alertas", "◀ Alertas", ButtonStyle.Secondary))],
    });
}

/** Resultado (o error) de una prueba de Sistema: título corto, detalle debajo y vuelta a Sistema. */
function buildResultadoSistema({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    gremio = "",
    volverId = "paneladmin_sis_home",
    volverEtiqueta = "◀ Sistema",
} = {}) {
    return pantallaResultadoAdmin({ titulo, detalle, color, gremio, volverId, volverEtiqueta });
}

module.exports = {
    PAGINAS_SIS_HOME,
    COLOR_EXITO,
    COLOR_AVISO,
    COLOR_ERROR,
    COLOR_NEUTRO,
    buildDiagnostico,
    buildTtcl,
    buildLatencias,
    buildResumenSemanal,
    buildResultadoSistema,
};
