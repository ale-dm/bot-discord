// Panel admin → ⚽ Apuestas: resultado de 💸 Liquidar ahora en Components V2 (#1362), con el resumen de siempre,
// los partidos, quinielas y retos cerrados y paginación sin recortes; con vuelta a ⚽ Apuestas. Las páginas se
// guardan en memoria por un token corto que viaja en los botones ◀ / ▶.
const { DEPORTES } = require("../../services/oddsApi");
const { fmtNumero } = require("../../core/formato");
const { menciones } = require("../../discord/mensajes/apuestas");
const { persona } = require("../../paneles/retos");
const { partirTexto, paginaValida } = require("../../paneles/menuPaginado");
const {
    COLOR_EXITO,
    COLOR_ERROR,
    COLOR_AVISO,
    COLOR_NEUTRO,
    pantallaAccionAdmin,
    pantallaResultadoAdmin,
    filaVolver,
    filaPaginasTexto,
} = require("../pantallaAdmin");

const PREFIJO_RESULTADO = "paneladmin_apu_liq_p_";
const VOLVER_ID = "paneladmin_apu_home";
const VOLVER_ETIQUETA = "◀ Apuestas";
const MAX_CARACTERES = 2400;
const MAX_GUARDADOS = 30;
const COLOR_SIN_PAGOS = 0x2980b9;

const paginasGuardadas = new Map();
let secuencia = 0;

const nombreDeporte = (d) => DEPORTES[d]?.name || d;
const plural = (n, singular, forma) => `${n} ${Number(n) === 1 ? singular : forma}`;
const lista = (valor) => (Array.isArray(valor) ? valor : []);

function lineaPartido(p) {
    const ganadores = lista(p.ganadores);
    const acertantes = new Set(ganadores).size;
    const detalle = ganadores.length
        ? `✅ ${acertantes} de ${p.apostantes} acertaron · **${fmtNumero(p.repartido)}** 🪙 en premios · 🏆 ${menciones(ganadores)}`
        : `❌ Nadie acertó (${plural(p.apostantes, "apuesta", "apuestas")})`;
    return `⚽ **${p.home} ${p.marcador} ${p.away}** · ${nombreDeporte(p.deporte)}\n${detalle}`;
}

function lineaQuiniela(q) {
    const ganadores = lista(q.ganadores);
    const detalle = ganadores.length
        ? `🏆 ${ganadores.length} ${ganadores.length === 1 ? "ganador" : "ganadores"} con ${q.maxAciertos}/${q.partidos} aciertos · ` +
          `**${fmtNumero(q.premioUnitario)}** 🪙 cada uno · ${menciones(ganadores)}`
        : `↩️ Nadie llegó a ${q.minimo} aciertos (máximo ${q.maxAciertos}): se devuelve lo apostado a ` +
          plural(q.jugadores, "jugador", "jugadores");
    return `🧾 **Quiniela ${q.jornada}** · ${nombreDeporte(q.deporte)}\n${detalle}`;
}

function lineaReto(r) {
    return (
        `⚔️ **Reto** ${persona(r.creador)} vs ${persona(r.rival)} · ${r.partido}\n` +
        `🏆 Gana ${persona(r.ganador)} y se lleva **${fmtNumero(r.premio)}** 🪙`
    );
}

function bloqueDetalle(titulo, lineas) {
    if (!lineas.length) return null;
    return `### ${titulo}\n${lineas.join("\n\n")}`;
}

function bloquesCerrados(resumen) {
    return [
        bloqueDetalle("⚽ Partidos cerrados", lista(resumen.partidos).map(lineaPartido)),
        bloqueDetalle("🧾 Quinielas cerradas", lista(resumen.quinielas).map(lineaQuiniela)),
        bloqueDetalle("⚔️ Retos cerrados", lista(resumen.retos).map(lineaReto)),
    ].filter(Boolean);
}

function lineasCabecera(resumen) {
    const retosCerrados = lista(resumen.retosCerrados).length;
    const finalizados = Object.values(resumen.partidosProcesados || {}).reduce((a, b) => a + b, 0);
    const lineas = [
        `🏆 **Apuestas ganadoras:** ${resumen.pagadas}`,
        `❌ **Apuestas perdedoras:** ${resumen.fallidas}`,
        `📊 **Total procesadas:** ${resumen.total}`,
        `🗓️ **Partidos finalizados:** ${finalizados}`,
        "",
        `🧾 **Quinielas cerradas:** ${resumen.quinielasCerradas}`,
        `🎁 **Premios quiniela repartidos:** ${resumen.premiosQuiniela}`,
    ];
    if (retosCerrados) lineas.push(`⚔️ **Retos a partidos cerrados:** ${retosCerrados}`);
    if (resumen.caducados) {
        lineas.push(`↩️ **Sin resultado (más de 3 días):** ${resumen.caducados} · **apuestas reembolsadas:** ${resumen.reembolsos}`);
    }
    return lineas;
}

function bloqueDeportes(resumen) {
    const lineas = Object.entries(resumen.partidosProcesados || {})
        .filter(([deporte, cantidad]) => DEPORTES[deporte] && cantidad > 0)
        .map(([deporte, cantidad]) => `• ${DEPORTES[deporte].name}: **${cantidad}** partidos`);
    return lineas.length ? `**Deportes procesados:**\n${lineas.join("\n")}` : null;
}

function textoResultado(resumen) {
    const nada = resumen.total === 0 && resumen.quinielasCerradas === 0 && resumen.caducados === 0 && !lista(resumen.retosCerrados).length;
    const partes = [
        lineasCabecera(resumen).join("\n"),
        bloqueDeportes(resumen),
        nada ? "📋 No había apuestas pendientes de pago." : "✅ Procesamiento completado.",
        ...bloquesCerrados(resumen),
    ];
    return partes.filter(Boolean).join("\n\n");
}

function guardarPaginas(paginas, color) {
    const token = `r${++secuencia}`;
    paginasGuardadas.set(token, { paginas, color });
    while (paginasGuardadas.size > MAX_GUARDADOS) paginasGuardadas.delete(paginasGuardadas.keys().next().value);
    return token;
}

function leerPaginas(token) {
    return paginasGuardadas.get(token) || null;
}

function erroresDisponible(gremio) {
    return pantallaResultadoAdmin({
        titulo: "⌛ Este resultado ya no está disponible",
        detalle: "Vuelve a pulsar 💸 Liquidar ahora para verlo de nuevo.",
        color: COLOR_NEUTRO,
        volverId: VOLVER_ID,
        volverEtiqueta: VOLVER_ETIQUETA,
        gremio,
    });
}

/** Página V2 de un resultado de liquidación guardado bajo su token. */
function buildPaginaResultado(token, pagina = 0, { gremio = "", color = null } = {}) {
    const entrada = leerPaginas(token);
    if (!entrada) return erroresDisponible(gremio);
    const { paginas } = entrada;
    const p = paginaValida(pagina, paginas.length);
    const pag = { pagina: p, paginas: paginas.length };
    const filas = [];
    const filaPag = filaPaginasTexto(`${PREFIJO_RESULTADO}${token}_`, pag);
    if (filaPag) filas.push(filaPag);
    filas.push(filaVolver(VOLVER_ID, VOLVER_ETIQUETA));
    return pantallaAccionAdmin({
        titulo: "💸 Pago de apuestas deportivas",
        detalle: paginas[p],
        color: color || entrada.color || COLOR_SIN_PAGOS,
        gremio,
        pie: pag.paginas > 1 ? `-# Página ${p + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Resultado (o error) de 💸 Liquidar ahora: V2 con vuelta a ⚽ Apuestas y páginas si el resumen es largo. */
function buildResultadoLiquidacion({ resumen = null, error = null, enCurso = false, gremio = "" } = {}) {
    if (error) {
        return pantallaResultadoAdmin({
            titulo: `❌ ${error.message || error}`,
            detalle: "La liquidación no se ha completado.",
            color: COLOR_ERROR,
            volverId: VOLVER_ID,
            volverEtiqueta: VOLVER_ETIQUETA,
            gremio,
        });
    }
    if (enCurso) {
        return pantallaResultadoAdmin({
            titulo: "⏳ Ya hay una liquidación en marcha, prueba en un momento.",
            color: COLOR_AVISO,
            volverId: VOLVER_ID,
            volverEtiqueta: VOLVER_ETIQUETA,
            gremio,
        });
    }
    const paginas = partirTexto(textoResultado(resumen), MAX_CARACTERES);
    const color = resumen.total > 0 ? COLOR_EXITO : COLOR_SIN_PAGOS;
    const token = guardarPaginas(paginas, color);
    return buildPaginaResultado(token, 0, { gremio, color });
}

/** { token, pagina } de un customId de página de resultado, o null si no lo es. */
function parsearPaginaResultado(customId) {
    const resto = String(customId || "").startsWith(PREFIJO_RESULTADO) ? String(customId).slice(PREFIJO_RESULTADO.length) : null;
    if (!resto) return null;
    const m = /^([a-z0-9]+)_(\d+)$/.exec(resto);
    return m ? { token: m[1], pagina: Number(m[2]) } : null;
}

module.exports = {
    PREFIJO_RESULTADO,
    MAX_CARACTERES,
    textoResultado,
    buildResultadoLiquidacion,
    buildPaginaResultado,
    parsearPaginaResultado,
    _vaciarResultados: () => paginasGuardadas.clear(),
};
