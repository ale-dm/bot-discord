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

function agregarGrupo(c, grupo, estado) {
    if (!grupo.items.length) {
        const vacio = `-# ${grupo.titulo} (0)\n${grupo.vacio}`;
        estado.usados += vacio.length;
        c.addTextDisplayComponents(texto(vacio));
        return;
    }
    const visibles = grupo.items.slice(0, MAX_POR_GRUPO);
    const sobrantes = grupo.items.slice(MAX_POR_GRUPO);
    visibles.forEach((reto, i) => {
        const extra = grupo.extra ? grupo.extra(reto) : "";
        let contenido = textoReto(reto, extra);
        if (i === 0) contenido = `-# ${grupo.titulo} (${grupo.items.length})\n${contenido}`;
        if (i === visibles.length - 1 && sobrantes.length) contenido += `\n-# …y ${sobrantes.length} más`;
        estado.usados += contenido.length;
        const url = enlace(reto);
        if (url) c.addSectionComponents(seccion(contenido, botonEnlace("Ver", url)));
        else c.addTextDisplayComponents(texto(contenido));
    });
    for (const reto of sobrantes) estado.sobrantes.push({ reto, extra: grupo.extra ? grupo.extra(reto) : "" });
}

/** Los retos que no caben con su botón, en un solo bloque de líneas compactas mientras quepan en los 4.000 caracteres. */
function agregarSobrantes(c, estado) {
    let hueco = 3880 - estado.usados;
    const lineas = [];
    for (const { reto, extra } of estado.sobrantes) {
        const linea = `• ${compactoReto(reto, extra)}`;
        if (linea.length + 1 > hueco - 10) break;
        lineas.push(linea);
        hueco -= linea.length + 1;
    }
    const ocultos = estado.sobrantes.length - lineas.length;
    if (ocultos > 0) {
        const cola = `-# …y ${ocultos} más`;
        if (cola.length <= hueco) lineas.push(cola);
    }
    if (lineas.length) c.addTextDisplayComponents(texto(lineas.join("\n")));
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
    const visibles = grupos.reduce((s, g) => s + Math.min(g.items.length, MAX_POR_GRUPO), 0);
    const vacios = grupos.filter((g) => !g.items.length).length;
    const haySobrantes = grupos.some((g) => g.items.length > MAX_POR_GRUPO);
    // Con hueco para los separadores (como en la muestra) se ponen; con listas muy llenas se quitan para no pasar de 40 componentes.
    const conSeparadores = 14 + visibles * 3 + vacios + (haySobrantes ? 1 : 0) + 4 <= 40;
    const estado = { usados: cabecera.length, sobrantes: [] };
    grupos.forEach((grupo, i) => {
        if (conSeparadores && i > 0) caja.addSeparatorComponents(separador());
        agregarGrupo(caja, grupo, estado);
    });
    if (estado.sobrantes.length) agregarSobrantes(caja, estado);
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
