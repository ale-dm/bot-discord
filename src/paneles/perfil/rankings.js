// Pestaña 🏆 Rankings: nivel, riqueza, casino, logros, TTCL, Plex y apuestas en una pantalla.

const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const xp = require("../../systems/xpSystem");
const dinero = require("../../systems/dinero");
const achievements = require("../../systems/achievementsSystem");
const plexRankings = require("../../systems/plexRankings");
const plexResenas = require("../../systems/plexResenas");
const guildSettings = require("../../systems/guildSettings");
const rankingApuestas = require("../../systems/apuestas/ranking");
const mercado = require("../../systems/cripto/mercado");
const privacidad = require("../../systems/privacidadEconomia");
const { duracion } = require("../../systems/plexRankingSemanal");
const { fmtNumero } = require("../../core/formato");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { MEDALLAS } = require("./basicos");
const { datosTop } = require("./embeds");
const semana = require("./rankingsSemana");
const { asegurar } = require("../../systems/miembrosPresentes");
const { pantalla, textoCampos } = require("./pantallaV2");

const RANKINGS = {
    nivel: "📈 Nivel",
    voz: "🎙️ Voz",
    riqueza: "💰 Riqueza",
    casino: "🎰 Casino",
    logros: "🏅 Logros",
    ttcl: "💎 TTCL",
    plex: "🍿 Plex",
    valoraciones: "⭐ Valoraciones",
    apuestas: "⚽ Apostadores",
    rachas: "🔥 Rachas",
    semana: "📅 Esta semana",
    mes: "📆 XP del mes",
    semanas: "🗓️ Semanas",
    patrimonio: "🏦 Patrimonio neto",
};

/** Texto del dato de un apostador (sin medalla ni mención). */
function textoApostador(c) {
    const signo = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;
    const acierto = c.acierto === null ? "sin partidos" : `${c.acierto.toLocaleString("es", { maximumFractionDigits: 1 })} % de acierto`;
    const racha = c.racha >= 2 ? ` · 🔥 ${c.racha} seguidas` : "";
    return `**${signo(c.beneficio)}** 🪙 · ${acierto}${racha}`;
}

/** ⚽ Apostadores (F-AP-03): beneficio en apuestas, % de acierto en partidos y mejor racha de partidos ganados seguidos. */
function contenidoRankingApuestas(viewerId = null, presentes = null) {
    const top = rankingApuestas.ranking({ presentes });
    const lineas = top.map((c, i) => `${MEDALLAS[i] || `**${i + 1}.**`} <@${c.userId}> — ${textoApostador(c)}`);
    let cuerpo = lineas.join("\n") || `Nadie tiene todavía ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas.`;
    if (viewerId && !top.some((c) => String(c.userId) === String(viewerId))) {
        const mio = rankingApuestas.posicion(viewerId, { presentes });
        if (mio) cuerpo += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — ${textoApostador(mio)}`;
    }
    return {
        color: 0x3498db,
        titulo: "## ⚽ Ranking de apostadores",
        cuerpo,
        pie: `-# Beneficio de partidos y quinielas resueltos · acierto y racha, de los partidos · mín. ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas`,
    };
}

/** Un campo del ranking de voz con el puesto de quien mira al final si no sale en el top (#695). */
function campoRankingVoz(titulo, lista, viewerId, mio) {
    const lineas = lista.map((v, i) => `${MEDALLAS[i] || `**${i + 1}.**`} <@${v.userId}> — **${duracion(v.voz_segundos)}**`);
    if (mio && mio.puesto > lista.length) {
        lineas.push(`👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${duracion(mio.voz_segundos)}**`);
    }
    return { name: titulo, value: lineas.join("\n") || "Nadie ha pasado todavía tiempo en voz." };
}

/** 🎙️ Ranking de horas en voz (#695): top de este mes y de siempre, con el puesto de quien mira al final. */
function contenidoRankingVoz(guildId, viewerId = null, presentes = null) {
    const topMes = xp.getTopVozMes(guildId, 10, Date.now(), presentes);
    const topTotal = xp.getTopVoz(guildId, 10, presentes);
    const { dia, desde } = xp.getVozMesActual(guildId);
    const parcial = desde && desde.startsWith(dia.slice(0, 7)) && !desde.endsWith("-01");
    const tituloMes = `📅 Este mes${parcial ? ` (desde el ${desde.slice(8, 10)}/${desde.slice(5, 7)})` : ""}`;
    const miMes =
        viewerId && !topMes.some((v) => String(v.userId) === String(viewerId))
            ? xp.puestoVozMes(guildId, viewerId, Date.now(), presentes)
            : null;
    const miTotal =
        viewerId && !topTotal.some((v) => String(v.userId) === String(viewerId)) ? xp.puestoVoz(guildId, viewerId, presentes) : null;
    return {
        color: 0x1abc9c,
        titulo: "## 🎙️ Horas en voz",
        cuerpo: textoCampos([
            campoRankingVoz(tituloMes, topMes, viewerId, miMes),
            campoRankingVoz("⏱️ De siempre", topTotal, viewerId, miTotal),
        ]),
        pie: "-# Tiempo en canales de voz · el mes cuenta desde el día 1 (hora de Madrid)",
    };
}

/** 🔥 Rachas (#339): las mejores rachas de siempre, con la racha actual de cada uno y el puesto de quien lo mira. */
function contenidoRankingRachas(guildId, viewerId, presentes = null) {
    const top = xp.getTopRachas(guildId, 10, presentes);
    const lineas = top.map((r, i) => {
        const actual = r.actual > 0 ? `${r.actual} ${r.actual === 1 ? "día" : "días"}` : "sin racha";
        return `${MEDALLAS[i] || `**${i + 1}.**`} <@${r.userId}> — mejor **${r.mejor}** · actual ${actual}`;
    });
    const mio = viewerId && !top.some((r) => r.userId === viewerId) ? xp.puestoRacha(guildId, viewerId, presentes) : null;
    const tuPuesto = mio ? `\n\nTu puesto: **#${mio.puesto}** (mejor racha ${mio.mejor})` : "";
    return {
        color: 0xff6b35,
        titulo: "## 🔥 Ranking de rachas",
        cuerpo: (lineas.join("\n") || "Nadie tiene todavía una racha.") + tuPuesto,
        pie: "-# Ordenado por la mejor racha de días seguidos ganando XP",
    };
}

const FORMATOS_PLEX = {
    logros: (n) => n.toLocaleString("es"),
    gordos: (n) => n.toLocaleString("es"),
    poliglota: (n) => `${n.toLocaleString("es")} de idioma`,
    horasMes: duracion,
    horasSiempre: duracion,
};

/** Un campo del ranking de Plex, con el puesto de quien mira al final si participa y no sale en el top (#693). */
function campoRankingPlex(titulo, clave, lista, puestos) {
    const formato = FORMATOS_PLEX[clave];
    const lineas = lista.map((x, i) => `${MEDALLAS[i]} <@${x.discordUserId}> — **${formato(x.n)}**`);
    const mio = puestos && puestos[clave];
    if (mio && mio.puesto > lista.length) lineas.push(`👤 Tu puesto: **#${mio.puesto}** — **${formato(mio.n)}**`);
    return { name: titulo, value: lineas.join("\n") || "Nadie todavía." };
}

/** 🍿 Rankings de Plex: más logros, más 🎰 Gordos, más políglota y más horas (este mes y de siempre). */
function contenidoRankingPlex(guildId, viewerId = null, presentes = null) {
    const base = { color: 0xe5a00d, titulo: "## 🍿 Rankings de Plex" };
    const ahora = Date.now();
    const r = plexRankings.rankings(guildId, ahora, presentes);
    if (!r) return { ...base, cuerpo: "Nadie tiene la cuenta de Plex vinculada todavía." };
    const puestos = viewerId ? plexRankings.puestosDe(guildId, viewerId, ahora, presentes) : null;
    return {
        ...base,
        cuerpo: textoCampos([
            campoRankingPlex("🏆 Más logros de Plex", "logros", r.logros, puestos),
            campoRankingPlex("🎰 Más Gordos del Plex", "gordos", r.gordos, puestos),
            campoRankingPlex("🗣️ Más políglota", "poliglota", r.poliglota, puestos),
            campoRankingPlex(`⏱️ Más horas en ${r.mes}`, "horasMes", r.horasMes, puestos),
            campoRankingPlex("⏱️ Más horas de siempre", "horasSiempre", r.horasSiempre, puestos),
        ]),
        pie: "-# Solo quien tiene Plex vinculado. Quien oculta sus logros de Plex no sale en los de logros.",
    };
}

/** Un campo de valoraciones con el puesto de quien mira al final si participa y no sale en la lista (#693). */
function campoValoracion(lista, formato, mio) {
    const lineas = lista.map((x, i) => `${MEDALLAS[i]} ${formato(x)}`);
    if (mio && mio.puesto > lista.length) lineas.push(`👤 Tu puesto: **#${mio.puesto}** ${formato(mio)}`);
    return lineas.join("\n") || "Nadie todavía.";
}

/**
 * ⭐ Valoraciones de Plex (#569): mejor valoradas (con el mínimo de votos del servidor), quién más valora y quién da la
 * media más alta (😇) y la más baja (😈). Solo reseñas públicas: quien las oculta no sale.
 */
function contenidoRankingValoraciones(guildId, viewerId = null, presentes = null) {
    const minVotos = Number(guildSettings.getSettings(guildId).plex.resenas_min_votos) || 3;
    const numero = (n) => n.toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const generosos = plexResenas.generosidad(guildId, { orden: "DESC", minVotos, presentes });
    const criticos = plexResenas.generosidad(guildId, { orden: "ASC", minVotos, presentes });
    const pos = viewerId
        ? {
              valorador: plexResenas.puestoValorador(guildId, viewerId, presentes),
              generoso: plexResenas.puestoGenerosidad(guildId, viewerId, { orden: "DESC", minVotos, presentes }),
              critico: plexResenas.puestoGenerosidad(guildId, viewerId, { orden: "ASC", minVotos, presentes }),
          }
        : {};
    const formato = {
        titulo: (m) => `**${m.titulo}** — ${numero(m.media)} · ${m.votos} votos`,
        valorador: (v) => `<@${v.userId}> — ${v.n} reseñas`,
        genero: (g) => `<@${g.userId}> — media ${numero(g.media)}`,
    };
    return {
        color: 0xe5a00d,
        titulo: "## ⭐ Valoraciones de Plex",
        cuerpo: textoCampos([
            { name: "🏆 Mejor valoradas", value: campoValoracion(plexResenas.mejores(guildId, { minVotos, limite: 5 }), formato.titulo) },
            {
                name: "✍️ Quién más valora",
                value: campoValoracion(plexResenas.rankingValoradores(guildId, { limite: 5, presentes }), formato.valorador, pos.valorador),
            },
            { name: "😇 Más generoso", value: campoValoracion(generosos, formato.genero, pos.generoso) },
            { name: "😈 Más crítico", value: campoValoracion(criticos, formato.genero, pos.critico) },
        ]),
        pie: `-# Solo reseñas públicas · mínimo ${minVotos} votos`,
    };
}

/** 💰 Los más ricos, con el puesto de quien mira al final si no sale en el top (#693) o si oculta su economía (#997). */
function contenidoRankingRiqueza(viewerId, presentes = null, privado = false) {
    const { lineasRicos } = require("../economia");
    const top = dinero.masRicos(10, presentes, { incluirOcultos: false });
    let cuerpo =
        lineasRicos(10, presentes).join("\n") ||
        (privacidad.ocultos().size ? "Nadie muestra su economía todavía." : "No hay datos todavía.");
    if (viewerId && !top.some((r) => String(r.userId) === String(viewerId))) {
        const mio = dinero.puestoRico(viewerId, presentes);
        if (mio) {
            const cifras = `**${fmtNumero(mio.total)}** 🪙 (💵 ${fmtNumero(mio.efectivo)} · 🏦 ${fmtNumero(mio.banco)})`;
            if (privacidad.oculta(viewerId)) {
                cuerpo += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — 🙈 oculto para los demás${privado ? ` — ${cifras}` : ""}`;
            } else {
                cuerpo += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — ${cifras}`;
            }
        }
    }
    return {
        color: 0xf1c40f,
        titulo: "## 💰 Los más ricos",
        cuerpo,
        pie: "-# Efectivo + banco · Quien oculta su economía no sale en el ranking.",
    };
}

/** 🏅 Top logros, con el puesto de quien mira al final si no sale en el top (#693). */
function contenidoRankingLogros(guild, viewerId, presentes = null) {
    const top = achievements.getTopUsers(guild.id, 10, presentes);
    let cuerpo =
        top.map((u, i) => `${i + 1}. <@${u.userId}> — **${u.completed}** completados (${u.claimed} reclamados)`).join("\n") ||
        "Sin datos todavía.";
    if (viewerId && !top.some((u) => String(u.userId) === String(viewerId))) {
        const mio = achievements.getTopPosition(guild.id, viewerId, presentes);
        if (mio)
            cuerpo += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${mio.completed}** completados (${mio.claimed} reclamados)`;
    }
    return { color: 0xf39c12, titulo: "## 🏅 Top logros", cuerpo };
}

/** 📈 Quién tiene más $TTCL, con el puesto de quien mira al final si no sale en el top (#693) o si oculta su economía (#997). */
function contenidoRankingTtcl(viewerId, presentes = null, privado = false) {
    const top = mercado.topTenedoresTtcl(10, presentes);
    let cuerpo =
        top.map((t, i) => `${i + 1}. <@${t.userId}> — **${t.cantidad.toFixed(2)}** TTCL`).join("\n") ||
        (privacidad.ocultos().size ? "Nadie muestra su economía todavía." : "Nadie tiene $TTCL todavía.");
    if (viewerId && !top.some((t) => String(t.userId) === String(viewerId))) {
        const mio = mercado.puestoTtcl(viewerId, presentes);
        if (mio) {
            const cifra = `**${mio.cantidad.toFixed(2)}** TTCL`;
            if (privacidad.oculta(viewerId)) {
                cuerpo += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — 🙈 oculto para los demás${privado ? ` — ${cifra}` : ""}`;
            } else {
                cuerpo += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — ${cifra}`;
            }
        }
    }
    return { color: 0x9b59b6, titulo: "## 📈 Quién tiene más $TTCL", cuerpo, pie: "-# Quien oculta su economía no sale en el ranking." };
}

/** El contenido de los rankings que no van con páginas (todos menos el de nivel), o null si el tipo es el de nivel. */
function contenidoRankingFijo(guild, tipo, viewerId, presentes = null, privado = false) {
    if (tipo === "voz") return contenidoRankingVoz(guild.id, viewerId, presentes);
    if (tipo === "riqueza") return contenidoRankingRiqueza(viewerId, presentes, privado);
    if (tipo === "casino") return require("../casino").contenidoRankingCasino(viewerId, presentes);
    if (tipo === "logros") return contenidoRankingLogros(guild, viewerId, presentes);
    if (tipo === "ttcl") return contenidoRankingTtcl(viewerId, presentes, privado);
    if (tipo === "plex") return contenidoRankingPlex(guild.id, viewerId, presentes);
    if (tipo === "valoraciones") return contenidoRankingValoraciones(guild.id, viewerId, presentes);
    if (tipo === "apuestas") return contenidoRankingApuestas(viewerId, presentes);
    if (tipo === "rachas") return contenidoRankingRachas(guild.id, viewerId, presentes);
    if (tipo === "semana") return semana.datosEstaSemana(guild.id, Date.now(), viewerId, presentes);
    if (tipo === "mes") return semana.datosXpMes(guild.id, Date.now(), viewerId, presentes);
    if (tipo === "semanas") return semana.datosSemanas(guild.id);
    if (tipo === "patrimonio") return semana.datosPatrimonioNeto(viewerId, presentes, privado);
    return null;
}

/** 🏆 Rankings: uno a la vez, elegido en el menú (el de nivel, con páginas). `privado`: si el mensaje solo lo ve quien mira. */
async function buildRankings(guild, ownerId, targetId, tipo = "nivel", page = 0, privado = false) {
    const presentes = await asegurar(guild);
    const fijo = contenidoRankingFijo(guild, tipo, ownerId, presentes, privado);
    let datos;
    let paginas = null;
    if (fijo) datos = fijo;
    else {
        datos = await datosTop(guild, page, ownerId, presentes);
        paginas = { anterior: page > 0, siguiente: xp.getTop(guild.id, 10, (page + 1) * 10, presentes).length > 0 };
    }
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_ranksel_${ownerId}_${targetId}`)
        .setPlaceholder("Qué ranking")
        .addOptions(Object.entries(RANKINGS).map(([value, label]) => ({ label, value, default: value === tipo })));
    const filas = [new ActionRowBuilder().addComponents(menu)];
    if (paginas) {
        filas.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`perfil_rank_${ownerId}_${targetId}_nivel_${page - 1}`)
                    .setLabel("⏮️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(!paginas.anterior),
                new ButtonBuilder()
                    .setCustomId(`perfil_rank_${ownerId}_${targetId}_nivel_${page + 1}`)
                    .setLabel("⏭️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(!paginas.siguiente),
            ),
        );
    }
    filas.push(filaPestanasPerfil(ownerId, targetId, "rankings"));
    if (ownerId === targetId) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        miniatura: datos.miniatura || null,
        bloques: [datos.cuerpo || datos.descripcion].filter(Boolean),
        pie: datos.pie || null,
        filas,
        usuarioId: targetId,
    });
}

module.exports = {
    RANKINGS,
    contenidoRankingApuestas,
    contenidoRankingPlex,
    contenidoRankingValoraciones,
    buildRankings,
};
