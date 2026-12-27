// Pestaña 🏆 Rankings: nivel, riqueza, casino, logros, TTCL, Plex y apuestas en una pantalla.

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const xp = require("../../systems/xpSystem");
const dinero = require("../../systems/dinero");
const achievements = require("../../systems/achievementsSystem");
const plexRankings = require("../../systems/plexRankings");
const plexResenas = require("../../systems/plexResenas");
const guildSettings = require("../../systems/guildSettings");
const rankingApuestas = require("../../systems/apuestas/ranking");
const mercado = require("../../systems/cripto/mercado");
const { duracion } = require("../../systems/plexRankingSemanal");
const { fmtNumero } = require("../../core/formato");
const { filaPestanasPerfil } = require("../pestanasPerfil");
const { MEDALLAS } = require("./basicos");
const { buildTopEmbed } = require("./embeds");
const semana = require("./rankingsSemana");
const { asegurar } = require("../../systems/miembrosPresentes");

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
    semanas: "🗓️ Semanas",
    patrimonio: "🏦 Patrimonio neto",
};

/** Añade al final de la descripción «👤 Tu puesto: …» si hay texto (#693). */
function conPuesto(embed, texto) {
    if (!texto) return embed;
    const previa = embed.data.description || "";
    return embed.setDescription(`${previa ? `${previa}\n\n` : ""}👤 Tu puesto: ${texto}`);
}

/** Texto del dato de un apostador (sin medalla ni mención). */
function textoApostador(c) {
    const signo = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;
    const acierto = c.acierto === null ? "sin partidos" : `${c.acierto.toLocaleString("es", { maximumFractionDigits: 1 })} % de acierto`;
    const racha = c.racha >= 2 ? ` · 🔥 ${c.racha} seguidas` : "";
    return `**${signo(c.beneficio)}** 🪙 · ${acierto}${racha}`;
}

/** ⚽ Apostadores (F-AP-03): beneficio en apuestas, % de acierto en partidos y mejor racha de partidos ganados seguidos. */
function embedRankingApuestas(viewerId = null, presentes = null) {
    const top = rankingApuestas.ranking({ presentes });
    const lineas = top.map((c, i) => `${MEDALLAS[i] || `**${i + 1}.**`} <@${c.userId}> — ${textoApostador(c)}`);
    const embed = new EmbedBuilder()
        .setTitle("⚽ Ranking de apostadores")
        .setDescription(lineas.join("\n") || `Nadie tiene todavía ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas.`)
        .setFooter({
            text: `Beneficio de partidos y quinielas resueltos · acierto y racha, de los partidos · mín. ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas`,
        })
        .setColor(0x3498db);
    if (viewerId && !top.some((c) => String(c.userId) === String(viewerId))) {
        const mio = rankingApuestas.posicion(viewerId, { presentes });
        if (mio) conPuesto(embed, `**#${mio.puesto}** <@${mio.userId}> — ${textoApostador(mio)}`);
    }
    return embed;
}

/** Un campo del ranking de voz con el puesto de quien mira al final si no sale en el top (#695). */
function campoRankingVoz(titulo, lista, viewerId, mio) {
    const lineas = lista.map((v, i) => `${MEDALLAS[i] || `**${i + 1}.**`} <@${v.userId}> — **${duracion(v.voz_segundos)}**`);
    if (mio && mio.puesto > lista.length) {
        lineas.push(`👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${duracion(mio.voz_segundos)}**`);
    }
    return { name: titulo, value: lineas.join("\n") || "Nadie ha pasado todavía tiempo en voz.", inline: false };
}

/** 🎙️ Ranking de horas en voz (#695): top de este mes y de siempre, con el puesto de quien mira al final. */
function embedRankingVoz(guildId, viewerId = null, presentes = null) {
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
    return new EmbedBuilder()
        .setTitle("🎙️ Horas en voz")
        .addFields(campoRankingVoz(tituloMes, topMes, viewerId, miMes), campoRankingVoz("⏱️ De siempre", topTotal, viewerId, miTotal))
        .setFooter({ text: "Tiempo en canales de voz · el mes cuenta desde el día 1 (hora de Madrid)" })
        .setColor(0x1abc9c);
}

/** 🔥 Rachas (#339): las mejores rachas de siempre, con la racha actual de cada uno y el puesto de quien lo mira. */
function embedRankingRachas(guildId, viewerId, presentes = null) {
    const top = xp.getTopRachas(guildId, 10, presentes);
    const lineas = top.map((r, i) => {
        const actual = r.actual > 0 ? `${r.actual} ${r.actual === 1 ? "día" : "días"}` : "sin racha";
        return `${MEDALLAS[i] || `**${i + 1}.**`} <@${r.userId}> — mejor **${r.mejor}** · actual ${actual}`;
    });
    const mio = viewerId && !top.some((r) => r.userId === viewerId) ? xp.puestoRacha(guildId, viewerId, presentes) : null;
    const tuPuesto = mio ? `\n\nTu puesto: **#${mio.puesto}** (mejor racha ${mio.mejor})` : "";
    return new EmbedBuilder()
        .setTitle("🔥 Ranking de rachas")
        .setDescription((lineas.join("\n") || "Nadie tiene todavía una racha.") + tuPuesto)
        .setFooter({ text: "Ordenado por la mejor racha de días seguidos ganando XP" })
        .setColor(0xff6b35);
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
    return { name: titulo, value: lineas.join("\n") || "Nadie todavía.", inline: true };
}

/** 🍿 Rankings de Plex: más logros, más 🎰 Gordos, más políglota y más horas (este mes y de siempre). */
function embedRankingPlex(guildId, viewerId = null, presentes = null) {
    const embed = new EmbedBuilder().setTitle("🍿 Rankings de Plex").setColor(0xe5a00d);
    const ahora = Date.now();
    const r = plexRankings.rankings(guildId, ahora, presentes);
    if (!r) return embed.setDescription("Nadie tiene la cuenta de Plex vinculada todavía.");
    const puestos = viewerId ? plexRankings.puestosDe(guildId, viewerId, ahora, presentes) : null;
    return embed
        .addFields(
            campoRankingPlex("🏆 Más logros de Plex", "logros", r.logros, puestos),
            campoRankingPlex("🎰 Más Gordos del Plex", "gordos", r.gordos, puestos),
            campoRankingPlex("🗣️ Más políglota", "poliglota", r.poliglota, puestos),
            campoRankingPlex(`⏱️ Más horas en ${r.mes}`, "horasMes", r.horasMes, puestos),
            campoRankingPlex("⏱️ Más horas de siempre", "horasSiempre", r.horasSiempre, puestos),
        )
        .setFooter({ text: "Solo quien tiene Plex vinculado. Quien oculta sus logros de Plex no sale en los de logros." });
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
function embedRankingValoraciones(guildId, viewerId = null, presentes = null) {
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
    return new EmbedBuilder()
        .setTitle("⭐ Valoraciones de Plex")
        .addFields(
            { name: "🏆 Mejor valoradas", value: campoValoracion(plexResenas.mejores(guildId, { minVotos, limite: 5 }), formato.titulo) },
            {
                name: "✍️ Quién más valora",
                value: campoValoracion(plexResenas.rankingValoradores(guildId, { limite: 5, presentes }), formato.valorador, pos.valorador),
            },
            { name: "😇 Más generoso", value: campoValoracion(generosos, formato.genero, pos.generoso), inline: true },
            { name: "😈 Más crítico", value: campoValoracion(criticos, formato.genero, pos.critico), inline: true },
        )
        .setFooter({ text: `Solo reseñas públicas · mínimo ${minVotos} votos` })
        .setColor(0xe5a00d);
}

/** 💰 Los más ricos, con el puesto de quien mira al final si no sale en el top (#693). */
function embedRankingRiqueza(viewerId, presentes = null) {
    const { lineasRicos } = require("../economia");
    const embed = new EmbedBuilder()
        .setTitle("💰 Los más ricos")
        .setDescription(lineasRicos(10, presentes).join("\n") || "No hay datos todavía.")
        .setFooter({ text: "Efectivo + banco" })
        .setColor(0xf1c40f);
    if (viewerId && !dinero.masRicos(10, presentes).some((r) => String(r.userId) === String(viewerId))) {
        const mio = dinero.puestoRico(viewerId, presentes);
        if (mio)
            conPuesto(
                embed,
                `**#${mio.puesto}** <@${mio.userId}> — **${fmtNumero(mio.total)}** 🪙 (💵 ${fmtNumero(mio.efectivo)} · 🏦 ${fmtNumero(mio.banco)})`,
            );
    }
    return embed;
}

/** 🏅 Top logros, con el puesto de quien mira al final si no sale en el top (#693). */
function embedRankingLogros(guild, viewerId, presentes = null) {
    const top = achievements.getTopUsers(guild.id, 10, presentes);
    const embed = new EmbedBuilder()
        .setTitle("🏅 Top logros")
        .setDescription(
            top.map((u, i) => `${i + 1}. <@${u.userId}> — **${u.completed}** completados (${u.claimed} reclamados)`).join("\n") ||
                "Sin datos todavía.",
        )
        .setColor(0xf39c12);
    if (viewerId && !top.some((u) => String(u.userId) === String(viewerId))) {
        const mio = achievements.getTopPosition(guild.id, viewerId, presentes);
        if (mio) conPuesto(embed, `**#${mio.puesto}** <@${viewerId}> — **${mio.completed}** completados (${mio.claimed} reclamados)`);
    }
    return embed;
}

/** 📈 Quién tiene más $TTCL, con el puesto de quien mira al final si no sale en el top (#693). */
function embedRankingTtcl(viewerId, presentes = null) {
    const top = mercado.topTenedoresTtcl(10, presentes);
    const embed = new EmbedBuilder()
        .setTitle("📈 Quién tiene más $TTCL")
        .setDescription(
            top.map((t, i) => `${i + 1}. <@${t.userId}> — **${t.cantidad.toFixed(2)}** TTCL`).join("\n") || "Nadie tiene $TTCL todavía.",
        )
        .setColor(0x9b59b6);
    if (viewerId && !top.some((t) => String(t.userId) === String(viewerId))) {
        const mio = mercado.puestoTtcl(viewerId, presentes);
        if (mio) conPuesto(embed, `**#${mio.puesto}** <@${viewerId}> — **${mio.cantidad.toFixed(2)}** TTCL`);
    }
    return embed;
}

/** El embed de los rankings que no van con páginas (todos menos el de nivel), o null si el tipo es el de nivel. */
function embedRankingFijo(guild, tipo, viewerId, presentes = null) {
    if (tipo === "voz") return embedRankingVoz(guild.id, viewerId, presentes);
    if (tipo === "riqueza") return embedRankingRiqueza(viewerId, presentes);
    if (tipo === "casino") return require("../casino").buildRanking(viewerId, presentes).embeds[0];
    if (tipo === "logros") return embedRankingLogros(guild, viewerId, presentes);
    if (tipo === "ttcl") return embedRankingTtcl(viewerId, presentes);
    if (tipo === "plex") return embedRankingPlex(guild.id, viewerId, presentes);
    if (tipo === "valoraciones") return embedRankingValoraciones(guild.id, viewerId, presentes);
    if (tipo === "apuestas") return embedRankingApuestas(viewerId, presentes);
    if (tipo === "rachas") return embedRankingRachas(guild.id, viewerId, presentes);
    if (tipo === "semana") return semana.embedEstaSemana(guild.id, Date.now(), viewerId, presentes);
    if (tipo === "semanas") return semana.embedSemanas(guild.id);
    if (tipo === "patrimonio") return semana.embedPatrimonioNeto(viewerId, presentes);
    return null;
}

/** 🏆 Rankings: uno a la vez, elegido en el menú (el de nivel, con páginas). */
async function buildRankings(guild, ownerId, targetId, tipo = "nivel", page = 0) {
    const presentes = await asegurar(guild);
    const fijo = embedRankingFijo(guild, tipo, ownerId, presentes);
    const embed = fijo || (await buildTopEmbed(guild, page, ownerId, presentes));
    const paginas = fijo ? null : { anterior: page > 0, siguiente: xp.getTop(guild.id, 10, (page + 1) * 10, presentes).length > 0 };
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_ranksel_${ownerId}_${targetId}`)
        .setPlaceholder("Qué ranking")
        .addOptions(Object.entries(RANKINGS).map(([value, label]) => ({ label, value, default: value === tipo })));
    const components = [new ActionRowBuilder().addComponents(menu)];
    if (paginas) {
        components.push(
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
    components.push(filaPestanasPerfil(ownerId, targetId, "rankings"));
    return { content: "", embeds: [embed], components };
}

module.exports = { RANKINGS, embedRankingApuestas, embedRankingPlex, embedRankingValoraciones, buildRankings };
