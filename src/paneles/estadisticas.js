// 📊 Lo que se ve de las estadísticas (#538): la gráfica de barras de una métrica día a día (ECharts → PNG con el mismo
// renderizador que /cripto, que crea y destruye el chart cada vez) y el resumen en texto: total, media, mejor día y variación
// respecto al periodo anterior. `opcionGrafica` y `textoResumen` no dibujan nada, así se prueban sin renderizar.
const { METRICAS } = require("../systems/estadisticas");

const COLOR_BARRA = "#58a6ff";

const numero = (n) => Number(n).toLocaleString("es", { maximumFractionDigits: 1 });
const diaCorto = (dia) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

/** La opción de ECharts de un periodo. */
function opcionGrafica(p, colores = {}) {
    const m = METRICAS[p.metrica];
    return {
        title: {
            text: `${m.nombre} · últimos ${p.dias} días`,
            left: "center",
            top: 12,
            textStyle: { color: colores.texto || "#c9d1d9", fontSize: 20 },
        },
        grid: { left: 70, right: 30, top: 60, bottom: 50 },
        xAxis: {
            type: "category",
            data: p.serie.map((d) => diaCorto(d.dia)),
            axisLabel: { color: colores.suave || "#8b949e", interval: p.dias > 31 ? 6 : p.dias > 7 ? 2 : 0 },
            axisLine: { lineStyle: { color: colores.rejilla || "#21262d" } },
        },
        yAxis: {
            type: "value",
            axisLabel: { color: colores.suave || "#8b949e" },
            splitLine: { lineStyle: { color: colores.rejilla || "#21262d" } },
        },
        series: [{ type: "bar", data: p.serie.map((d) => d.valor), itemStyle: { color: COLOR_BARRA, borderRadius: [3, 3, 0, 0] } }],
    };
}

const variacionTexto = (r, dias) =>
    r.variacion === null
        ? "sin datos del periodo anterior"
        : `${r.variacion > 0 ? "📈 +" : r.variacion < 0 ? "📉 " : "➖ "}${numero(r.variacion)} % respecto a los ${dias} días anteriores`;

const topComandos = (ranking) =>
    ranking
        .slice(0, 10)
        .map((c, i) => `${i + 1}. \`/${c.comando}\` · ${numero(c.veces)}${c.fallos ? ` (${numero(c.fallos)} con error)` : ""}`);

function comandosSinUsar(ranking, registrados = []) {
    const usados = new Set(ranking.map((c) => c.comando));
    return registrados.filter((n) => !usados.has(n)).sort();
}

/** El top de comandos del periodo y los que nadie usó (de `registrados`, los nombres de los comandos del bot). */
function textoRanking(ranking, registrados = []) {
    const top = topComandos(ranking);
    const sinUsar = comandosSinUsar(ranking, registrados);
    return [
        "",
        "**Más usados:**",
        ...(top.length ? top : ["Ninguno todavía."]),
        ...(sinUsar.length ? ["", `**Sin usar (${sinUsar.length}):** ${sinUsar.map((n) => `\`/${n}\``).join(" ")}`] : []),
    ];
}

function lineasResumenBase(p) {
    const m = METRICAS[p.metrica];
    const r = p.resumen;
    return [
        `**Total:** ${numero(r.total)} ${m.unidad}`,
        `**Media diaria:** ${numero(r.media)}`,
        `**Mejor día:** ${r.mejor ? `${diaCorto(r.mejor.dia)} (${numero(r.mejor.valor)})` : "ninguno"}`,
        `**Variación:** ${variacionTexto(r, p.dias)}`,
        ...(m.global ? ["-# El historial de dinero es de todo el bot, no solo de este servidor."] : []),
    ];
}

/** El resumen en texto, para el embed. */
function textoResumen(p, registrados = []) {
    return [...lineasResumenBase(p), ...(p.ranking ? textoRanking(p.ranking, registrados) : [])].join("\n");
}

/** El resumen por secciones para la pantalla nueva: Resumen y, en Comandos, más usados y sin usar. */
function seccionesResumen(p, registrados = []) {
    const base = lineasResumenBase(p);
    if (!p.resumen.total && !p.resumen.mejor) base.push("Sin datos en este periodo.");
    const secciones = [{ titulo: "📈 Resumen", lineas: base }];
    if (!p.ranking) return secciones;
    const top = topComandos(p.ranking);
    const sinUsar = comandosSinUsar(p.ranking, registrados);
    secciones.push({
        titulo: "⌨️ Más usados",
        lineas: ["**Más usados:**", ...(top.length ? top : ["Ninguno todavía."])],
    });
    if (sinUsar.length) {
        secciones.push({
            titulo: "👻 Sin usar",
            lineas: [`**Sin usar (${sinUsar.length}):** ${sinUsar.map((n) => `\`/${n}\``).join(" ")}`],
        });
    }
    return secciones;
}

/** La imagen PNG del periodo. `render` se inyecta en los tests. */
function imagen(p, render = null) {
    const graficos = require("../systems/cripto/graficos");
    const dibujar = render || graficos.renderPng;
    return dibujar(opcionGrafica(p, { texto: graficos.TEXTO, suave: graficos.TEXTO_SUAVE, rejilla: graficos.REJILLA }), 1000, 500);
}

module.exports = { opcionGrafica, textoResumen, seccionesResumen, imagen };
