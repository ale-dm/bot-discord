// Panel admin → ⚽ Apuestas, pantallas V2 (#1362): resumen por apartados (pendientes, quinielas, caducados,
// límites, premios y avisos) y una fila por acción con su botón; crear quiniela por deporte en filas paginadas y
// avisos en su pantalla. La lógica, los ids de siempre, los formularios, los cobros y la auditoría viven en
// apuestas.js y botones.js.
const { ButtonStyle } = require("discord.js");
const repo = require("../../repositorios/apuestas");
const guildSettings = require("../../systems/guildSettings");
const { DEPORTES } = require("../../services/oddsApi");
const { resumenLiquidacion } = require("../../discord/mensajes/apuestas");
const {
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    pantallaAdmin,
    pantallaResultadoAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PAGINAS_CREAR = "paneladmin_apu_crear_p_";
const MAX_POR_PAGINA = 6;
const PRESUPUESTO_LISTA = 2000;
const ETIQUETA_VOLVER = "◀ Apuestas";

const nombreDeporte = (d) => DEPORTES[d]?.name || d;

function consultarCaducados() {
    return repo.partidosCaducadosDesde(new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString());
}

function lineasPendientes(pendientes) {
    if (!pendientes.length) return ["Ninguna."];
    return pendientes.map((r) => `• ${nombreDeporte(r.deporte)}: **${r.apuestas}** apuestas en ${r.partidos} partidos (${r.importe} 🪙)`);
}

function lineasQuinielas(quinielas) {
    if (!quinielas.length) return ["Ninguna."];
    return quinielas.map((q) => `• ${nombreDeporte(q.deporte)} · ${q.jornada}: **${q.jugadores}** jugadores, bote ${q.bote} 🪙`);
}

function textoPendientes(pendientes) {
    return `### ⏳ Apuestas pendientes\n${lineasPendientes(pendientes).join("\n")}`;
}

function textoQuinielas(quinielas) {
    return `### 🧾 Quinielas abiertas\n${lineasQuinielas(quinielas).join("\n")}`;
}

function textoCaducados(caducados) {
    return `### ↩️ Caducados (7 días)\n${caducados} partidos sin resultado (reembolsados)`;
}

function textoResumenHome(pendientes, quinielas, caducados) {
    return [textoPendientes(pendientes), textoQuinielas(quinielas), textoCaducados(caducados)].join("\n\n");
}

function lineasLimites(cfg) {
    return [
        `Tope diario (partidos y quiniela): ${cfg.tope_diario ? `**${cfg.tope_diario.toLocaleString("es")}** 🪙` : "sin límite"}`,
        `Máximo por partido: ${cfg.max_partido ? `**${cfg.max_partido.toLocaleString("es")}** 🪙` : "sin límite"}`,
    ];
}

function lineasPremios(guildId) {
    const liga = guildSettings.getSettings(guildId).liga;
    const fmt = (n) => `**${Number(n || 0).toLocaleString("es")}** 🪙`;
    return [
        `1.º ${fmt(liga.premio_1)} · 2.º ${fmt(liga.premio_2)} · 3.º ${fmt(liga.premio_3)}`,
        "Se pagan al cerrar cada temporada (julio–junio).",
    ];
}

function textoDestacado(cfg) {
    if (!cfg.destacado) return "desactivado";
    if (cfg.canal_resultados) return `cada día desde las 10:00 en <#${cfg.canal_resultados}>`;
    return "activo, pero hace falta el canal de resultados";
}

function lineasAvisos(cfg) {
    return [
        `Resultados: ${cfg.canal_resultados ? `se publican en <#${cfg.canal_resultados}>` : "no se publican (solo DM a quien cobra)"}`,
        `Recordatorio por DM: ${cfg.recordatorio ? `**${cfg.recordatorio_min} min** antes del partido` : "desactivado"}` +
            `${cfg.recordatorio && cfg.recordatorio_quiniela_horas ? ` · quiniela sin enviar: **${cfg.recordatorio_quiniela_horas} h** antes de cerrar` : ""}`,
        `⭐ Partido destacado del día: ${textoDestacado(cfg)}`,
    ];
}

function filaLiquidar() {
    return fila({
        titulo: "💸 Liquidar ahora",
        resumen: "Se liquidan solas cada hora (minuto 15). Fuerza la liquidación cuando quieras.",
        boton: boton("paneladmin_apu_liquidar", "💸 Liquidar ahora", ButtonStyle.Success),
    });
}

function filaLimites(cfg) {
    return fila({
        titulo: "🚦 Límites por jugador",
        resumen: lineasLimites(cfg),
        boton: boton("paneladmin_apu_limites", "🚦 Límites", ButtonStyle.Primary),
    });
}

function filaPremios(guildId) {
    return fila({
        titulo: "🏆 Premios de la liga",
        resumen: lineasPremios(guildId),
        boton: boton("paneladmin_apu_premios", "🏆 Premios de liga", ButtonStyle.Primary),
    });
}

function filaCrearQuiniela() {
    return fila({
        titulo: "🧾 Crear quiniela",
        resumen: "Elige la competición: una jornada por deporte entre las 7 disponibles.",
        boton: boton("paneladmin_apu_crear", "Elegir deporte ▸", ButtonStyle.Primary),
    });
}

function filaAvisosHome(cfg) {
    return fila({
        titulo: "📢 Avisos",
        resumen: lineasAvisos(cfg),
        boton: boton("paneladmin_apu_avisos", "Abrir ▸", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de ⚽ Apuestas: resumen por apartados y una fila por acción con su botón. */
function buildApuestasHome(guildId, { aviso = "", gremio = "" } = {}) {
    const cfg = guildSettings.getSettings(guildId).apuestas;
    const pendientes = repo.pendientesPorDeporte();
    const quinielas = repo.quinielasAbiertas();
    const caducados = consultarCaducados();
    return pantallaAdmin({
        seccion: "apuestas",
        gremio,
        bloques: [aviso, textoResumenHome(pendientes, quinielas, caducados)].filter(Boolean),
        elementos: [filaLiquidar(), filaLimites(cfg), filaPremios(guildId), filaCrearQuiniela(), filaAvisosHome(cfg)],
        filas: [
            filaBotones(
                boton("paneladmin_apu_home", "🔄 Refrescar", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

function filaCanal(cfg) {
    return fila({
        titulo: "📢 Canal de resultados",
        resumen: cfg.canal_resultados
            ? `Los resultados se publican en <#${cfg.canal_resultados}>.`
            : "No se publican en ningún canal (solo DM a quien cobra).",
        boton: boton("paneladmin_apu_canal", "📢 Canal de resultados", ButtonStyle.Primary),
    });
}

function filaNoPublicar(cfg) {
    return fila({
        titulo: "🔕 No publicar",
        resumen: cfg.canal_resultados
            ? "Quita el canal: los resultados dejan de publicarse."
            : "Ahora mismo no se publica en ningún canal.",
        boton: boton("paneladmin_apu_canal_quitar", "🔕 No publicar", ButtonStyle.Secondary, !cfg.canal_resultados),
    });
}

function filaRecordatorio(cfg) {
    const resumen = cfg.recordatorio
        ? `**${cfg.recordatorio_min} min** antes del partido` +
          `${cfg.recordatorio_quiniela_horas ? ` · quiniela sin enviar: **${cfg.recordatorio_quiniela_horas} h** antes de cerrar` : ""}`
        : "desactivado";
    return fila({
        titulo: "⏰ Recordatorio por DM",
        resumen,
        boton: boton("paneladmin_apu_recordatorio", "⏰ Recordatorio", ButtonStyle.Primary),
    });
}

function filaDestacado(cfg) {
    return fila({
        titulo: "⭐ Partido destacado del día",
        resumen: textoDestacado(cfg),
        boton: boton(
            "paneladmin_apu_destacado",
            cfg.destacado ? "⭐ Quitar el destacado" : "⭐ Publicar el destacado",
            ButtonStyle.Secondary,
        ),
    });
}

/** Pantalla V2 de 📢 Avisos de apuestas: canal, no publicar, recordatorio y partido destacado en filas. */
function buildApuestasAvisos(guildId, { aviso = "", gremio = "" } = {}) {
    const cfg = guildSettings.getSettings(guildId).apuestas;
    return pantallaAdmin({
        seccion: "apuestas",
        titulo: "## 📢 Avisos de apuestas",
        tituloDibujo: "AVISOS DE APUESTAS",
        detalle: "Canal de resultados, recordatorio y partido destacado",
        gremio,
        bloques: [aviso].filter(Boolean),
        elementos: [filaCanal(cfg), filaNoPublicar(cfg), filaRecordatorio(cfg), filaDestacado(cfg)],
        filas: [filaBotones(boton("paneladmin_apu_home", ETIQUETA_VOLVER, ButtonStyle.Secondary))],
    });
}

function datosDeporte(key, d, abiertas) {
    return {
        titulo: `${d.emoji || "⚽"} ${d.name}`,
        resumen: abiertas.has(key)
            ? "⚠️ Ya hay una quiniela abierta esta jornada."
            : "Sin quiniela abierta: se crea la jornada con los próximos partidos.",
    };
}

const costeDeporte = (item) => {
    const datos = datosDeporte(item.key, item.deporte, item.abiertas);
    return textoFilaAdmin(datos).length + "🧾 Crear".length + 1;
};

function filaDeporte(item) {
    const datos = datosDeporte(item.key, item.deporte, item.abiertas);
    return fila({
        ...datos,
        boton: boton(`paneladmin_apu_quiniela_${item.key}`, "🧾 Crear", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 🧾 Crear quiniela: una fila por deporte con su botón, paginada de 6 en 6. */
function buildCrearQuiniela({ pagina = 0, gremio = "" } = {}) {
    const abiertas = new Set(repo.quinielasAbiertas().map((q) => q.deporte));
    const items = Object.entries(DEPORTES).map(([key, deporte]) => ({ key, deporte, abiertas }));
    const pag = paginarFilasAdmin(items, pagina, {
        tamano: MAX_POR_PAGINA,
        presupuesto: PRESUPUESTO_LISTA,
        textoDe: costeDeporte,
    });
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_CREAR, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton("paneladmin_apu_home", ETIQUETA_VOLVER, ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "apuestas",
        titulo: "## 🧾 Crear quiniela",
        tituloDibujo: "CREAR QUINIELA",
        detalle: "Elige la competición: una jornada por deporte",
        gremio,
        bloques: items.length ? [] : ["No hay competiciones disponibles."],
        elementos: pag.items.map(filaDeporte),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Resultado (o error) de crear una quiniela, en V2 y con vuelta a Apuestas. */
function buildResultadoQuiniela(r, { gremio = "" } = {}) {
    return pantallaResultadoAdmin({
        titulo: "🧾 Crear quiniela",
        detalle: r.mensaje,
        color: r.ok ? COLOR_EXITO : COLOR_ERROR,
        volverId: "paneladmin_apu_home",
        volverEtiqueta: ETIQUETA_VOLVER,
        gremio,
    });
}

/** Resultado (o error) de 💸 Liquidar ahora: el resumen de siempre en V2 y con vuelta a ⚽ Apuestas. */
function buildResultadoLiquidacion({ resumen = null, error = null, enCurso = false, gremio = "" } = {}) {
    if (error) {
        return pantallaResultadoAdmin({
            titulo: `❌ ${error.message || error}`,
            detalle: "La liquidación no se ha completado.",
            color: COLOR_ERROR,
            volverId: "paneladmin_apu_home",
            volverEtiqueta: ETIQUETA_VOLVER,
            gremio,
        });
    }
    if (enCurso) {
        return pantallaResultadoAdmin({
            titulo: "⏳ Ya hay una liquidación en marcha, prueba en un momento.",
            color: COLOR_AVISO,
            volverId: "paneladmin_apu_home",
            volverEtiqueta: ETIQUETA_VOLVER,
            gremio,
        });
    }
    const { titulo, texto, color } = resumenLiquidacion(resumen);
    return pantallaResultadoAdmin({
        titulo,
        detalle: texto,
        color,
        volverId: "paneladmin_apu_home",
        volverEtiqueta: ETIQUETA_VOLVER,
        gremio,
    });
}

module.exports = {
    PAGINAS_CREAR,
    MAX_POR_PAGINA,
    buildApuestasHome,
    buildApuestasAvisos,
    buildCrearQuiniela,
    buildResultadoQuiniela,
    buildResultadoLiquidacion,
};
