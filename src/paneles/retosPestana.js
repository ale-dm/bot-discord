// Pestaña "⚔️ Retos" de /casino: lo que te han retado, lo que esperas, lo que está en juego y los últimos cerrados,
// cada reto con su botón Ver al lado. Los bloqueos van en su propia pantalla.
const { ButtonStyle } = require("discord.js");
const retos = require("../systems/retos");
const dinero = require("../systems/dinero");
const { filaPestanas } = require("./pestanasJuegos");
const { fmtNumero } = require("../core/formato");
const { corto, persona, VOLVER } = require("./retosComun");
const { trozos } = require("./filas");
const { boton, botonEnlace, contenedor, fila, recortar, seccion, separador, texto, v2 } = require("./v2Comun");

const COLOR_RETOS = 0xe67e22;
const COLOR_BLOQUEOS = 0x95a5a6;
const MAX_POR_GRUPO = 2;

/** Enlace al mensaje del reto (o null si no se sabe dónde está). */
function enlace(reto) {
    return reto.guildId && reto.channelId && reto.messageId
        ? `https://discord.com/channels/${reto.guildId}/${reto.channelId}/${reto.messageId}`
        : null;
}

/** Título y detalle de un reto para las listas de la pestaña. */
function textoReto(reto, extra = "") {
    let titulo;
    let detalle;
    if (reto.tipo === "partido") {
        const p = retos.partidoDe(reto.match_id);
        titulo = p ? `⚽ ${p.home_team} vs ${p.away_team}` : "⚽ Reto a un partido";
        detalle = `${persona(reto.creador)} vs ${persona(reto.rival)} · ${fmtNumero(reto.cantidad)} 🪙`;
    } else if (reto.tipo === "duelo") {
        const j = retos.JUEGOS[reto.juego];
        titulo = `${j.emoji} ${j.nombre} · ${persona(reto.creador)} vs ${persona(reto.rival)}`;
        detalle = `${fmtNumero(reto.cantidad)} 🪙`;
    } else {
        titulo = `🗳️ ${corto(reto.pregunta, 50)}`;
        detalle = `${fmtNumero(reto.cantidad)} 🪙 · ${reto.participantes.length} dentro`;
    }
    const cola = `${extra ? ` · ${extra}` : ""} · reto #${reto.id}`;
    return recortar(`**${titulo}**\n-# ${detalle}${cola}`, 240);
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

function agregarGrupo(c, grupo) {
    if (!grupo.items.length) {
        c.addTextDisplayComponents(texto(`-# ${grupo.titulo} (0)\n${grupo.vacio}`));
        return;
    }
    const visibles = grupo.items.slice(0, MAX_POR_GRUPO);
    const ocultos = grupo.items.length - visibles.length;
    visibles.forEach((reto, i) => {
        const extra = grupo.extra ? grupo.extra(reto) : "";
        let contenido = textoReto(reto, extra);
        if (i === 0) contenido = `-# ${grupo.titulo} (${grupo.items.length})\n${contenido}`;
        if (i === visibles.length - 1 && ocultos > 0) contenido += `\n-# …y ${ocultos} más`;
        const url = enlace(reto);
        if (url) c.addSectionComponents(seccion(contenido, botonEnlace("Ver", url)));
        else c.addTextDisplayComponents(texto(contenido));
    });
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
    const caja = contenedor(COLOR_RETOS);
    caja.addTextDisplayComponents(texto(`## ⚔️ Retos${aviso ? `\n\n${aviso}` : ""}\n\n${intro}`));
    const grupos = [
        { titulo: "TE TOCA A TI", vacio: "Nadie, de momento.", items: recibidos },
        { titulo: "ESPERANDO RESPUESTA", vacio: "Ningún reto sin contestar.", items: enviados },
        { titulo: "EN JUEGO", vacio: "Nada en juego.", items: enJuego },
        { titulo: "ÚLTIMOS", vacio: "Ninguno todavía.", items: cerrados, extra: (r) => resultadoPara(r, userId) },
    ];
    const visibles = grupos.reduce((s, g) => s + Math.min(g.items.length, MAX_POR_GRUPO), 0);
    const vacios = grupos.filter((g) => !g.items.length).length;
    // Con hueco para los separadores (como en la muestra) se ponen; con listas muy llenas se quitan para no pasar de 40 componentes.
    const conSeparadores = 14 + visibles * 3 + vacios + 4 <= 40;
    grupos.forEach((grupo, i) => {
        if (conSeparadores && i > 0) caja.addSeparatorComponents(separador());
        agregarGrupo(caja, grupo);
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
