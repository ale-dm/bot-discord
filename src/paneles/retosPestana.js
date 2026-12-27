// Pestaña "⚔️ Retos" de /casino: lo que te han retado, lo que esperas, lo que está en juego y los últimos cerrados,
// cada reto con su botón Ver al lado. Los bloqueos van en su propia pantalla.
const { ButtonStyle } = require("discord.js");
const retos = require("../systems/retos");
const dinero = require("../systems/dinero");
const { filaPestanas } = require("./pestanasJuegos");
const { fmtNumero } = require("../core/formato");
const { corto, persona, VOLVER } = require("./retosComun");
const { trozos } = require("./filas");
const { boton, botonEnlace, contenedor, fila, seccion, separador, texto, v2 } = require("./v2Comun");

const COLOR_RETOS = 0xe67e22;
const COLOR_BLOQUEOS = 0x95a5a6;
const MAX_POR_GRUPO = 2;

/** Enlace al mensaje del reto (o null si no se sabe dónde está). */
function enlace(reto) {
    return reto.guildId && reto.channelId && reto.messageId
        ? `https://discord.com/channels/${reto.guildId}/${reto.channelId}/${reto.messageId}`
        : null;
}

/** El título corto de un reto (los nombres largos se recortan antes de poner negritas). */
function tituloReto(reto) {
    if (reto.tipo === "partido") {
        const p = retos.partidoDe(reto.match_id);
        return p ? `⚽ ${corto(p.home_team, 28)} vs ${corto(p.away_team, 28)}` : "⚽ Reto a un partido";
    }
    if (reto.tipo === "duelo") {
        const j = retos.JUEGOS[reto.juego];
        return `${j.emoji} ${j.nombre} · ${persona(reto.creador)} vs ${persona(reto.rival)}`;
    }
    return `🗳️ ${corto(reto.pregunta, 50)}`;
}

function detalleReto(reto) {
    if (reto.tipo === "porra") return `${fmtNumero(reto.cantidad)} 🪙 · ${reto.participantes.length} dentro`;
    if (reto.tipo === "duelo") return `${fmtNumero(reto.cantidad)} 🪙`;
    return `${persona(reto.creador)} vs ${persona(reto.rival)} · ${fmtNumero(reto.cantidad)} 🪙`;
}

/** Título y detalle de un reto para las listas de la pestaña. */
function textoReto(reto, extra = "") {
    const cola = `${extra ? ` · ${extra}` : ""} · reto #${reto.id}`;
    return `**${tituloReto(reto)}**\n-# ${detalleReto(reto)}${cola}`;
}

/** Una línea compacta para los retos que no caben con su botón: enlace #id al mensaje y lo esencial. */
function compactoReto(reto, extra = "") {
    const url = enlace(reto);
    const link = url ? `[#${reto.id}](${url})` : `#${reto.id}`;
    const que = reto.tipo === "duelo" ? `${retos.JUEGOS[reto.juego].emoji} ${retos.JUEGOS[reto.juego].nombre}` : tituloReto(reto);
    const cola = extra ? ` · ${extra}` : "";
    return `${link} · ${que} · ${fmtNumero(reto.cantidad)} 🪙${cola}`;
}

/** Cómo le fue a `userId` en un reto cerrado. */
function resultadoPara(reto, userId) {
    const p = reto.participantes.find((x) => x.userId === String(userId));
    if (!p) return "";
    if (reto.estado === "devuelto") return "↩️ devuelto";
    if (p.premio > p.cantidad) return `🏆 +${fmtNumero(p.premio - p.cantidad)}`;
    if (p.premio === p.cantidad) return "🤝 ±0";
    return `❌ −${fmtNumero(p.cantidad)}`;
}

function costeVisible(reto) {
    return enlace(reto) ? 3 : 1;
}

/** Reparte las secciones con botón entre los grupos sin pasar de 40 componentes (siempre al menos una por grupo con retos). */
function repartirVisibles(grupos) {
    const alloc = grupos.map((g) => Math.min(g.items.length, MAX_POR_GRUPO));
    const coste = () =>
        14 +
        grupos.reduce((total, grupo, i) => {
            const visibles = Math.min(alloc[i], grupo.items.length);
            const secciones = grupo.items.slice(0, visibles).reduce((s, r) => s + costeVisible(r), 0);
            return total + secciones + (grupo.items.length > visibles ? 1 : 0) + (grupo.items.length === 0 ? 1 : 0);
        }, 0);
    while (coste() > 40) {
        let idx = -1;
        for (let i = 0; i < grupos.length; i++) {
            if (alloc[i] > 1 && (idx < 0 || grupos[i].items.length > grupos[idx].items.length)) idx = i;
        }
        if (idx < 0) break;
        alloc[idx]--;
    }
    return alloc;
}

function contenidoVisible(grupo, reto, indice) {
    const extra = grupo.extra ? grupo.extra(reto) : "";
    const contenido = textoReto(reto, extra);
    return indice === 0 ? `-# ${grupo.titulo} (${grupo.items.length})\n${contenido}` : contenido;
}

/** Reparte el hueco de caracteres entre las líneas compactas de todos los grupos: nadie se queda sin las suyas por uno largo. */
function repartirLineas(planes, usadosBase) {
    const activos = planes.filter((p) => p.lineas.length).map((p) => ({ plan: p, mostradas: 0 }));
    const presupuesto = Math.max(0, 3880 - usadosBase - activos.length * 20);
    let restante = presupuesto;
    let pendientes = activos.slice();
    while (pendientes.length && restante > 0) {
        const cuota = Math.floor(restante / pendientes.length);
        let hubo = false;
        const siguen = [];
        for (const b of pendientes) {
            let gasto = 0;
            while (b.mostradas < b.plan.lineas.length) {
                const coste = b.plan.lineas[b.mostradas].length + 1;
                if (gasto + coste > cuota) break;
                b.mostradas += 1;
                gasto += coste;
                hubo = true;
            }
            restante -= gasto;
            if (b.mostradas < b.plan.lineas.length) siguen.push(b);
        }
        if (!hubo) {
            for (const b of pendientes) {
                if (b.mostradas >= b.plan.lineas.length) continue;
                const coste = b.plan.lineas[b.mostradas].length + 1;
                if (coste <= restante) {
                    b.mostradas += 1;
                    restante -= coste;
                }
            }
            break;
        }
        pendientes = siguen;
    }
    for (const b of activos) b.plan.mostradas = b.mostradas;
}

function construirPlanes(grupos) {
    const alloc = repartirVisibles(grupos);
    return grupos.map((grupo, i) => {
        const n = Math.min(alloc[i], grupo.items.length);
        const visibles = grupo.items.slice(0, n);
        const sobrantes = grupo.items.slice(n);
        return {
            grupo,
            visibles: visibles.map((reto, indice) => ({
                contenido: contenidoVisible(grupo, reto, indice),
                url: enlace(reto),
            })),
            lineas: sobrantes.map((reto) => `• ${compactoReto(reto, grupo.extra ? grupo.extra(reto) : "")}`),
            mostradas: 0,
        };
    });
}

function caracteresUsados(cabecera, planes) {
    let usados = cabecera.length;
    for (const plan of planes) {
        if (!plan.grupo.items.length) usados += `-# ${plan.grupo.titulo} (0)\n${plan.grupo.vacio}`.length;
        else usados += plan.visibles.reduce((s, v) => s + v.contenido.length, 0);
    }
    return usados;
}

function componentesUsados(planes) {
    return (
        14 +
        planes.reduce((total, plan) => {
            const secciones = plan.visibles.reduce((s, v) => s + (v.url ? 3 : 1), 0);
            const compacto = plan.lineas.length ? 1 : 0;
            const vacio = plan.grupo.items.length ? 0 : 1;
            return total + secciones + compacto + vacio;
        }, 0)
    );
}

// ─── Pestaña ⚔️ Retos ────────────────────────────────────────────────────────

function buildRetos(userId, aviso = null) {
    const { recibidos, enviados, enJuego, cerrados } = retos.deUsuario(userId);
    const c = dinero.cuenta(userId);
    const intro = [
        "Apuesta contra otras personas. El dinero se guarda hasta que se resuelve y el ganador se lo lleva todo.",
        "• ⚽ **Partido**: «te apuesto 500 a que gana el Betis»; el otro va con lo contrario.",
        "• 🎲 **Duelo**: piedra, papel o tijera, dados o blackjack contra alguien.",
        "• 🗳️ **Porra**: una pregunta con opciones; entra quien quiera y un admin decide qué pasó.",
        "",
        `💵 Efectivo: **${fmtNumero(c.efectivo)}** 🪙 · 🏦 Banco: **${fmtNumero(c.banco)}** 🪙`,
        "-# Pulsa **Ver** en un reto para abrir su mensaje y sus botones.",
    ].join("\n");
    const cabecera = `## ⚔️ Retos${aviso ? `\n\n${aviso}` : ""}\n\n${intro}`;
    const caja = contenedor(COLOR_RETOS);
    caja.addTextDisplayComponents(texto(cabecera));
    const grupos = [
        { titulo: "TE TOCA A TI", vacio: "Nadie, de momento.", items: recibidos },
        { titulo: "ESPERANDO RESPUESTA", vacio: "Ningún reto sin contestar.", items: enviados },
        { titulo: "EN JUEGO", vacio: "Nada en juego.", items: enJuego },
        { titulo: "ÚLTIMOS", vacio: "Ninguno todavía.", items: cerrados, extra: (r) => resultadoPara(r, userId) },
    ];
    const planes = construirPlanes(grupos);
    repartirLineas(planes, caracteresUsados(cabecera, planes));
    const conSeparadores = componentesUsados(planes) + 4 <= 40;
    planes.forEach((plan, i) => {
        if (conSeparadores && i > 0) caja.addSeparatorComponents(separador());
        if (!plan.grupo.items.length) {
            caja.addTextDisplayComponents(texto(`-# ${plan.grupo.titulo} (0)\n${plan.grupo.vacio}`));
            return;
        }
        for (const v of plan.visibles) {
            if (v.url) caja.addSectionComponents(seccion(v.contenido, botonEnlace("Ver", v.url)));
            else caja.addTextDisplayComponents(texto(v.contenido));
        }
        if (plan.lineas.length) {
            const lineas = plan.lineas.slice(0, plan.mostradas);
            const quedan = plan.lineas.length - lineas.length;
            if (quedan > 0) lineas.push(`-# …y ${quedan} más`);
            caja.addTextDisplayComponents(texto(lineas.join("\n")));
        }
    });
    if (conSeparadores) caja.addSeparatorComponents(separador());
    caja.addActionRowComponents(
        fila(
            boton("retos_nuevo_partido", "⚽ Retar a un partido", ButtonStyle.Success),
            boton("retos_nuevo_duelo", "🎲 Duelo", ButtonStyle.Success),
            boton("retos_nuevo_porra", "🗳️ Porra", ButtonStyle.Success),
            boton("retos_caraacara", "🆚 Cara a cara", ButtonStyle.Secondary),
            boton("retos_bloqueos", "🚫 Bloqueos", ButtonStyle.Secondary),
        ),
    );
    caja.addActionRowComponents(filaPestanas(userId, "retos"));
    return v2(caja);
}

const MAX_BLOQUEOS_VISIBLES = 20;

/** Las personas que tienes bloqueadas (#450), con su botón para desbloquearla. */
function buildBloqueos(userId, aviso = null) {
    const todos = retos.listarBloqueos(userId);
    const visibles = todos.slice(0, MAX_BLOQUEOS_VISIBLES);
    const lista = visibles.length
        ? [
              "Estas personas no pueden retarte (ni a duelos ni a partidos). Los retos que ya estén en juego no se tocan.",
              "",
              ...visibles.map((id, n) => `${n + 1}. <@${id}>`),
              ...(todos.length > visibles.length ? [`…y ${todos.length - visibles.length} más`] : []),
          ]
        : ["No tienes a nadie bloqueado. Para bloquear a alguien, pulsa 🚫 Bloquear en un reto que te haya lanzado."];
    const c = contenedor(COLOR_BLOQUEOS);
    c.addTextDisplayComponents(texto(`## 🚫 Retos bloqueados${aviso ? `\n\n${aviso}` : ""}\n\n${lista.join("\n")}`));
    const botones = visibles.map((id, n) => boton(`retos_desbloquear_${id}`, `Desbloquear ${n + 1}`));
    for (const grupo of trozos(botones)) c.addActionRowComponents(fila(...grupo));
    c.addActionRowComponents(fila(VOLVER()));
    return v2(c);
}

module.exports = { buildRetos, buildBloqueos };
