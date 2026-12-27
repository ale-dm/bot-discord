// 📋 La vista de «Lo mío» en Components V2 (#1012): cabecera con tu resumen, cada jugada en juego en su bloque con su
// botón al lado y los grupos de resueltas. Solo construye mensajes; los handlers están en paneles/misJugadas.
const { ButtonStyle } = require("discord.js");
const jugadas = require("../systems/apuestas/misJugadas");
const cancelar = require("../systems/apuestas/cancelar");
const cancelarCombinada = require("../systems/apuestas/cancelarCombinada");
const alertasCuota = require("../systems/apuestas/alertasCuota");
const cashout = require("../systems/apuestas/cashout");
const sistemas = require("../systems/apuestas/sistemas");
const mercados = require("../systems/apuestas/mercados");
const retos = require("../systems/retos");
const { getUserStats } = require("./casinoDatos");
const { textoSistema } = require("./sistemas");
const { filaPestanas } = require("./pestanasJuegos");
const { filasCancelar } = require("./misJugadasCancelar");
const { filasCashout } = require("./misJugadasCashout");
const { boton, contenedor, fila, recortar, recortarLineas, seccion, texto, v2 } = require("./v2Comun");

const COLOR_LO_MIO = 0x3498db;
const EMOJI_JUEGO = { blackjack: "🃏", tragaperras: "🎰", slots: "🎰", ruleta: "🎡", adivinar: "🔮", ppt: "✂️", rasca: "🎟️" };
const MAX_BLOQUES = 5;
const MAX_TEXTO_BLOQUE = 550;
const MAX_TEXTO_RESUELTAS = 700;

const fecha = (iso) => new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
/** El texto de la elección con los nombres de equipo ya recortados, antes de meterlos en negritas o listas. */
function eleccionCorta(a, max = 60) {
    return mercados.textoEleccion({ ...a, home_team: recortar(a.home_team, max), away_team: recortar(a.away_team, max) });
}
const signo = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;
// Discord corta los campos en 1.024 caracteres.
const campo = (t) => recortarLineas(t, MAX_TEXTO_RESUELTAS);

/** Tus pronósticos de una quiniela: "1✅ X❌ 2⏳ …" y los aciertos de los partidos ya jugados. */
function lineaQuiniela(detalle) {
    const marcas = detalle.lineas.map((l) => `${l.pick}${l.acierto === null ? "⏳" : l.acierto ? "✅" : "❌"}`).join(" ");
    return `${marcas}\n🎯 **${detalle.aciertos}** aciertos de ${detalle.jugados} jugados (${detalle.total} partidos)`;
}

/** La cuota de una apuesta pendiente (#375): «@2.5», o «apostado a 2.5 · ahora 2.8 ↑» si se sabe la actual y el partido no ha empezado. */
function textoCuota(a) {
    const actual = jugadas.cuotaActual(a);
    if (actual == null || Date.parse(a.start_time) <= Date.now()) return `@${a.cuota}`;
    const flecha = actual > a.cuota ? "↑" : actual < a.cuota ? "↓" : "=";
    return `apostado a ${a.cuota} · ahora ${actual} ${flecha}`;
}

function textoPartidoPendiente(a) {
    const home = recortar(a.home_team, 60);
    const away = recortar(a.away_team, 60);
    return `**${home}** vs **${away}** · ${fecha(a.start_time)}\n🎯 ${eleccionCorta(a)} · ${a.cantidad} 🪙 ${textoCuota(a)} → ${Math.round(a.cantidad * a.cuota)} 🪙`;
}

function textoPartidoResuelto(a) {
    // premio NULL: liquidada antes de que se guardara el premio (no se sabe si ganó).
    const estado = a.retirada_en
        ? `💸 Retirada (+${a.premio})`
        : a.estado === "caducado"
          ? "↩️ Reembolsada (sin resultado)"
          : a.premio > 0
            ? `🏆 Ganada (+${a.premio})`
            : a.premio === 0
              ? "❌ Perdida"
              : "✔️ Liquidada";
    const home = recortar(a.home_team, 60);
    const away = recortar(a.away_team, 60);
    return `**${home}** vs **${away}** ${estado}\n🎯 ${eleccionCorta(a)} · ${a.cantidad} 🪙 @${a.cuota}`;
}

/** Una combinada: sus partidos con la elección de cada uno, y lo que cobra o cobró. */
function textoCombinada(c) {
    const cuando = `${c.patas.length} partidos · ${c.cantidad} 🪙 @${c.cuota}`;
    const estado =
        c.estado === "abierta"
            ? `→ ${Math.round(c.cantidad * c.cuota)} 🪙`
            : c.estado === "ganada"
              ? `🏆 Ganada (+${c.premio})`
              : c.estado === "perdida"
                ? "❌ Perdida"
                : c.estado === "retirada"
                  ? `💸 Retirada (+${c.premio})`
                  : c.estado === "cancelada"
                    ? "🚫 Cancelada (devuelta entera)"
                    : "↩️ Devuelta";
    const visibles = c.patas.slice(0, 8);
    const patas = visibles
        .map((p) => `• ${recortar(p.home_team, 40)} vs ${recortar(p.away_team, 40)} · ${eleccionCorta(p, 40)}`)
        .join("\n");
    const resto = c.patas.length > visibles.length ? `\n-# …y ${c.patas.length - visibles.length} patas más` : "";
    return `**${cuando}** ${estado}\n${patas}${resto}`;
}

function textoQuinielaCerrada(q) {
    const estado = q.reembolsada ? "↩️ Devuelta" : q.premio > 0 ? `🏆 +${q.premio}` : "❌ Sin premio";
    return `**${recortar(q.jornada, 60)}** · ${q.cantidad} 🪙 · ${estado}\n${lineaQuiniela(q.detalle)}`;
}

function filaVistas(userId, vista) {
    const botonVista = (id, label) =>
        boton(`misapuestas_${id}_${userId}`, label, vista === id ? ButtonStyle.Primary : ButtonStyle.Secondary);
    return fila(
        botonVista("activas", "⏳ En juego"),
        botonVista("historial", "📋 Resueltas"),
        botonVista("stats", "📊 Stats"),
        // 🔁 Repetir la última apuesta (#349) y 📤 exportar el historial (#356): los atienden juegos/apuestas/repetir y exportar.
        boton(`misapuestas_repetir_${userId}`, "🔁 Repetir última"),
        boton(`misapuestas_exportar_${userId}`, "📤 CSV"),
    );
}

/** 💼 Tu cartera (F-AP-04): lo que tienes en juego, lo que puedes cobrar de los partidos y el beneficio del mes. */
function textoCartera(c) {
    const partes = [];
    if (c.partidos) partes.push(`${c.partidos} ${c.partidos === 1 ? "partido" : "partidos"}`);
    if (c.quinielas) partes.push(`${c.quinielas} ${c.quinielas === 1 ? "quiniela" : "quinielas"}`);
    return (
        `💰 En juego: **${c.enJuego.toLocaleString("es")}** 🪙${partes.length ? ` (${partes.join(" y ")})` : ""}\n` +
        (c.partidos
            ? `🏆 Posible premio: **${c.posiblePremio.toLocaleString("es")}** 🪙 si aciertas tus partidos${c.quinielas ? " (sin la quiniela, que depende del bote)" : ""}\n`
            : "") +
        `📅 Beneficio de ${c.mes}: ${c.resueltasMes ? `**${signo(c.beneficioMes)}** 🪙 en ${c.resueltasMes} ${c.resueltasMes === 1 ? "apuesta resuelta" : "apuestas resueltas"}` : "nada resuelto todavía"}`
    );
}

/** Campos de estadísticas de apuestas (partidos y quinielas) y el beneficio total; los usa la pestaña Stats. */
function camposStatsApuestas(userId) {
    const { partidos: p, quinielas: q } = jugadas.estadisticas(userId);
    const c = jugadas.estadisticasCombinadas(userId);
    const beneficio = p.ganado - p.apostado + (q.ganado - q.apostado) + (c.ganado - c.apostado);
    const acierto = p.ganadas + p.perdidas > 0 ? ((p.ganadas / (p.ganadas + p.perdidas)) * 100).toFixed(1) : "0";
    const campos = [
        {
            name: "⚽ Apuestas a partidos",
            value:
                `• **${p.ganadas}** ganadas | **${p.perdidas}** perdidas (${acierto}% de acierto)\n` +
                `• **${p.apostado}** apostado en las resueltas → **${p.ganado}** cobrado (${signo(p.ganado - p.apostado)})` +
                (p.enJuego ? `\n• **${p.enJuego}** en juego (${p.pendientes} pendientes)` : ""),
        },
        {
            name: "🧾 Quinielas",
            value:
                `• **${q.total}** jugadas · **${q.ganadas}** con premio\n` +
                `• **${q.apostado}** apostado en las cerradas → **${q.ganado}** cobrado o devuelto (${signo(q.ganado - q.apostado)})` +
                (q.enJuego ? `\n• **${q.enJuego}** en juego (${q.pendientes} abiertas)` : ""),
        },
        {
            name: "🧩 Combinadas",
            value:
                `• **${c.total}** jugadas · **${c.ganadas}** ganadas | **${c.perdidas}** perdidas\n` +
                `• **${c.apostado}** apostado en las cerradas → **${c.ganado}** cobrado o devuelto (${signo(c.ganado - c.apostado)})` +
                (c.enJuego ? `\n• **${c.enJuego}** en juego (${c.pendientes} abiertas)` : ""),
        },
    ];
    return { campos, beneficio };
}

/** El resumen de una línea con el beneficio del casino, las apuestas y los retos. */
function lineaResumen(userId) {
    const casinoNeto = getUserStats(userId).ganancia;
    const apuestasNeto = camposStatsApuestas(userId).beneficio;
    const retosNeto = retos.estadisticas(userId).beneficio;
    return `**🎰 Casino** ${signo(casinoNeto)} · **⚽ Apuestas** ${signo(apuestasNeto)} · **⚔️ Retos** ${signo(retosNeto)}`;
}

/** Qué se puede hacer con cada apuesta/combinada/alerta en la pantalla: cancelar o retirar. */
function accionesDe(userId) {
    const cancelables = {
        a: new Set(cancelar.cancelables(userId).map((a) => a.id)),
        c: new Set(cancelarCombinada.cancelables(userId).map((c) => c.id)),
        n: new Set(alertasCuota.activasDe(userId).map((a) => a.id)),
    };
    const retirables = new Map(cashout.retirables(userId).map((o) => [`${o.tipo}${o.id}`, o.valor]));
    return { cancelables, retirables };
}

function accionCancelar(userId, tipo, id, cancelables) {
    if (!cancelables[tipo].has(id)) return null;
    const label = tipo === "n" ? "Quitar" : "Cancelar";
    return boton(`misapuestas_cancelar_${tipo}${id}_${userId}`, label, tipo === "n" ? ButtonStyle.Secondary : ButtonStyle.Danger);
}

function accionDe(userId, tipo, id, acciones, cancelables) {
    const cancelarBtn = accionCancelar(userId, tipo, id, cancelables);
    if (cancelarBtn) return cancelarBtn;
    const valor = acciones.retirables.get(`${tipo}${id}`);
    if (valor === undefined) return null;
    return boton(`misapuestas_retirar_${tipo}${id}_${userId}`, `💸 Retirar ${valor.toLocaleString("es")}`, ButtonStyle.Success);
}

/** Las jugadas en juego, cada una con lo que se puede hacer con ella. */
function bloquesActivos(userId) {
    const acciones = accionesDe(userId);
    const { cancelables } = acciones;
    const partidos = jugadas.partidosDe(userId, { pendientes: true });
    const quinielas = jugadas.quinielasDe(userId, { abiertas: true });
    const combinadas = jugadas.combinadasDe(userId, { abiertas: true, limite: 5 });
    const enSistema = sistemas.de(userId, { abiertas: true });
    const alertas = alertasCuota.activasDe(userId);
    const grupos = [
        {
            titulo: `**⚽ Partidos (${partidos.length})**`,
            items: partidos.map((a) => ({
                texto: textoPartidoPendiente(a),
                compacto: `⚽ ${recortar(a.home_team, 30)} vs ${recortar(a.away_team, 30)} · ${eleccionCorta(a, 30)} · ${a.cantidad} 🪙`,
                boton: accionDe(userId, "a", a.id, acciones, cancelables),
            })),
        },
        {
            titulo: `**🧾 Quinielas (${quinielas.length})**`,
            items: quinielas.map((q) => ({
                texto: `**${recortar(q.jornada, 60)}** · ${q.cantidad} 🪙\n${lineaQuiniela(q.detalle)}`,
                compacto: `🧾 ${recortar(q.jornada, 60)} · ${q.cantidad} 🪙`,
                boton: boton(`quiniela_refrescar_${q.deporte}`, "Ver", ButtonStyle.Secondary),
            })),
        },
        {
            titulo: `**🧩 Combinadas (${combinadas.length})**`,
            items: combinadas.map((c) => ({
                texto: textoCombinada(c),
                compacto: `🧩 Combinada de ${c.patas.length} partidos · ${c.cantidad} 🪙`,
                boton: accionDe(userId, "c", c.id, acciones, cancelables),
            })),
        },
        {
            titulo: `**🎛️ Sistemas (${enSistema.length})**`,
            items: enSistema.map((s) => ({
                texto: textoSistema(s),
                compacto: `🎛️ Sistema ${s.k} de ${s.m} · ${s.cantidad} 🪙`,
                boton: null,
            })),
        },
        {
            titulo: `**🔔 Alertas de cuota (${alertas.length}/${alertasCuota.MAX_ALERTAS})**`,
            items: alertas.map((a) => ({
                texto: `**${recortar(a.home_team, 30)}** vs **${recortar(a.away_team, 30)}** · ${recortar(a.textoEleccion, 40)} ${a.direccion === "arriba" ? "≥" : "≤"} ${a.objetivo} (ahora ${a.actual ?? "—"})`,
                compacto: `🔔 ${recortar(a.home_team, 25)} vs ${recortar(a.away_team, 25)} · ${recortar(a.textoEleccion, 35)} ${a.direccion === "arriba" ? "≥" : "≤"} ${a.objetivo}`,
                boton: accionCancelar(userId, "n", a.id, cancelables),
            })),
        },
    ];
    const planos = [];
    for (const grupo of grupos) {
        grupo.items.forEach((item, i) => {
            planos.push({ ...item, titulo: i === 0 ? grupo.titulo : null });
        });
    }
    return { planos, total: planos.length };
}

function agregarBloques(c, userId, caracteresCabecera) {
    const { planos, total } = bloquesActivos(userId);
    const casino = jugadas.ultimasCasino(userId, 5);
    if (!planos.length && !casino.length) {
        c.addTextDisplayComponents(texto("No tienes jugadas en juego ahora mismo."));
        return;
    }
    const visibles = planos.slice(0, MAX_BLOQUES);
    const sobrantes = planos.slice(MAX_BLOQUES);
    const resto = total - visibles.length;
    let usados = caracteresCabecera;
    visibles.forEach((item, i) => {
        const cuerpo = recortarLineas(`${item.titulo ? `${item.titulo}\n` : ""}${item.texto}`, MAX_TEXTO_BLOQUE);
        const contenido = i === visibles.length - 1 && resto > 0 ? `${cuerpo}\n-# …y ${resto} más` : cuerpo;
        usados += contenido.length;
        if (item.boton) c.addSectionComponents(seccion(contenido, item.boton));
        else c.addTextDisplayComponents(texto(contenido));
    });
    const lineaCasino = casino.length
        ? `**🎰 Últimas partidas del casino**\n${casino.map((x) => `${EMOJI_JUEGO[x.juego] || "🎲"} ${signo(x.resultado)}`).join(" · ")}`
        : "";
    if (lineaCasino) usados += lineaCasino.length;
    if (sobrantes.length) {
        const lineas = [];
        let hueco = 3860 - usados;
        for (const item of sobrantes) {
            const linea = `• ${item.compacto}`;
            if (linea.length + 1 > hueco - 8) break;
            lineas.push(linea);
            hueco -= linea.length + 1;
        }
        const ocultos = sobrantes.length - lineas.length;
        const cola = ocultos > 0 ? `-# …y ${ocultos} más` : "";
        if (cola && cola.length <= hueco) lineas.push(cola);
        if (lineas.length) c.addTextDisplayComponents(texto(lineas.join("\n")));
    }
    if (lineaCasino) c.addTextDisplayComponents(texto(lineaCasino));
}

function agregarResueltas(c, userId) {
    const partidos = jugadas.partidosDe(userId, { pendientes: false, limite: 8 });
    const quinielas = jugadas.quinielasDe(userId, { abiertas: false, limite: 3 });
    const combinadas = jugadas.combinadasDe(userId, { abiertas: false, limite: 3 });
    const sistemasCerrados = sistemas.de(userId, { abiertas: false });
    const bloques = [
        `**⚽ Partidos (últimos 8)**\n${campo(partidos.map(textoPartidoResuelto).join("\n\n") || "Ninguna todavía.")}`,
        `**🧾 Quinielas (últimas 3)**\n${campo(quinielas.map(textoQuinielaCerrada).join("\n\n") || "Ninguna todavía.")}`,
        `**🧩 Combinadas (últimas 3)**\n${campo(combinadas.map(textoCombinada).join("\n\n") || "Ninguna todavía.")}`,
    ];
    if (sistemasCerrados.length) bloques.push(`**🎛️ Sistemas (últimos 3)**\n${campo(sistemasCerrados.map(textoSistema).join("\n\n"))}`);
    c.addTextDisplayComponents(texto(recortarLineas(bloques.join("\n\n"), 3600)));
}

/**
 * Mis jugadas: vista "activas" (en juego) o "historial" (resueltas). `content`: un aviso encima (p. ej. tras cancelar).
 * `paginaCancelar`: la página del menú de cancelar. Desde la fila de vistas se pasa a 📊 Stats (Lo mío).
 */
function buildMisJugadas(userId, vista = "activas", content = "", paginaCancelar = 0) {
    const esHistorial = vista === "historial";
    const c = contenedor(COLOR_LO_MIO);
    const cabecera =
        `${content ? `${content}\n\n` : ""}## 📋 Lo mío\n${lineaResumen(userId)}\n\n` +
        (esHistorial ? "-# 📜 Tus apuestas resueltas" : `-# ⏳ Lo que tienes en juego\n${textoCartera(jugadas.cartera(userId))}`);
    c.addTextDisplayComponents(texto(cabecera));
    if (esHistorial) agregarResueltas(c, userId);
    else agregarBloques(c, userId, cabecera.length);
    c.addActionRowComponents(filaVistas(userId, esHistorial ? "historial" : "activas"));
    // Los menús siguen para cancelar/retirar en cualquier página y para los mensajes antiguos; antes de las pestañas.
    if (!esHistorial) {
        for (const f of filasCancelar(userId, paginaCancelar)) c.addActionRowComponents(f);
        for (const f of filasCashout(userId)) c.addActionRowComponents(f);
    }
    c.addActionRowComponents(filaPestanas(userId, "jugadas"));
    return v2(c);
}

module.exports = {
    buildMisJugadas,
    camposStatsApuestas,
    lineaQuiniela,
    textoCartera,
    // Para los tests y las vistas de apuestas:
    lineaResumen,
};
