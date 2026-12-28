// Pestaña 🏆 Rankings: nivel, riqueza, casino, logros, TTCL, Plex y apuestas en una pantalla. Los rankings de una
// sola lista llevan podio dibujado (#1074); Plex, Valoraciones y Semanas siguen en texto con la cabecera pequeña.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const xp = require("../../systems/xpSystem");
const plexRankings = require("../../systems/plexRankings");
const plexResenas = require("../../systems/plexResenas");
const guildSettings = require("../../systems/guildSettings");
const { duracion } = require("../../systems/plexRankingSemanal");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { MEDALLAS } = require("./basicos");
const { datosTop } = require("./embeds");
const semana = require("./rankingsSemana");
const {
    contenidoRankingApuestas,
    contenidoRankingVoz,
    contenidoRankingRiqueza,
    contenidoRankingLogros,
    contenidoRankingTtcl,
    contenidoRankingRachas,
} = require("./rankingsContenido");
const { metaPodio } = require("./imagenPodio");
const { asegurar } = require("../../systems/miembrosPresentes");
const { pantalla, textoCampos } = require("./pantallaV2");
const rankingFotos = require("../../systems/rankingFotos");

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

/** El contenido de los rankings que no van con páginas (todos menos el de nivel), o null si el tipo es el de nivel. */
function contenidoRankingFijo(guild, tipo, viewerId, presentes = null, privado = false, contexto = null, ahora = Date.now()) {
    if (tipo === "voz") return contenidoRankingVoz(guild.id, viewerId, presentes, contexto);
    if (tipo === "riqueza") return contenidoRankingRiqueza(viewerId, presentes, privado, contexto);
    if (tipo === "casino") return require("../casino").contenidoRankingCasino(viewerId, presentes, contexto);
    if (tipo === "logros") return contenidoRankingLogros(guild, viewerId, presentes, contexto);
    if (tipo === "ttcl") return contenidoRankingTtcl(viewerId, presentes, privado, contexto);
    if (tipo === "plex") return contenidoRankingPlex(guild.id, viewerId, presentes);
    if (tipo === "valoraciones") return contenidoRankingValoraciones(guild.id, viewerId, presentes);
    if (tipo === "apuestas") return contenidoRankingApuestas(viewerId, presentes, contexto);
    if (tipo === "rachas") return contenidoRankingRachas(guild.id, viewerId, presentes, contexto);
    if (tipo === "semana") return semana.datosEstaSemana(guild.id, ahora, viewerId, presentes);
    if (tipo === "mes") return semana.datosXpMes(guild.id, ahora, viewerId, presentes, contexto);
    if (tipo === "semanas") return semana.datosSemanas(guild.id);
    if (tipo === "patrimonio") return semana.datosPatrimonioNeto(viewerId, presentes, privado, contexto);
    return null;
}

function filasRankings(ownerId, targetId, tipo, paginas, guild) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_ranksel_${ownerId}_${targetId}`)
        .setPlaceholder("Qué ranking")
        .addOptions(Object.entries(RANKINGS).map(([value, label]) => ({ label, value, default: value === tipo })));
    const filas = [new ActionRowBuilder().addComponents(menu)];
    if (paginas) {
        filas.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`perfil_rank_${ownerId}_${targetId}_nivel_${paginas.page - 1}`)
                    .setLabel("⏮️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(!paginas.anterior),
                new ButtonBuilder()
                    .setCustomId(`perfil_rank_${ownerId}_${targetId}_nivel_${paginas.page + 1}`)
                    .setLabel("⏭️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(!paginas.siguiente),
            ),
        );
    }
    filas.push(filaPestanasPerfil(ownerId, targetId, "rankings"));
    if (ownerId === targetId) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return filas;
}

function pantallaRanking(guild, ownerId, targetId, datos, filas, sinPodio, construirSinImagen) {
    const podio = !sinPodio && datos.podio && datos.podio.bloques?.length ? datos.podio : null;
    const imagen = podio
        ? metaPodio({ guild, bloques: podio.bloques, extraTitulo: datos.extraTitulo || null, sinImagen: construirSinImagen })
        : null;
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        miniatura: datos.miniatura || null,
        bloques: [imagen ? datos.cuerpoPodio : datos.cuerpo || datos.descripcion].filter(Boolean),
        pie: datos.pie || null,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

async function construirRankings(guild, ownerId, targetId, tipo, page, privado, presentes, sinPodio) {
    const ahora = Date.now();
    const contexto = rankingFotos.contextoCambios(guild.id, ahora, presentes);
    const fijo = contenidoRankingFijo(guild, tipo, ownerId, presentes, privado, contexto, ahora);
    let datos;
    let paginas = null;
    if (fijo) datos = fijo;
    else {
        datos = await datosTop(guild, page, ownerId, presentes, contexto);
        paginas = {
            page,
            anterior: page > 0,
            siguiente: xp.getTop(guild.id, 10, (page + 1) * 10, presentes).length > 0,
        };
    }
    const filas = filasRankings(ownerId, targetId, tipo, paginas, guild);
    const construirSinImagen = () => construirRankings(guild, ownerId, targetId, tipo, page, privado, presentes, true);
    return pantallaRanking(guild, ownerId, targetId, datos, filas, sinPodio, construirSinImagen);
}

/** 🏆 Rankings: uno a la vez, elegido en el menú (el de nivel, con páginas). `privado`: si el mensaje solo lo ve quien mira. */
async function buildRankings(guild, ownerId, targetId, tipo = "nivel", page = 0, privado = false) {
    const presentes = await asegurar(guild);
    return construirRankings(guild, ownerId, targetId, tipo, page, privado, presentes, false);
}

module.exports = {
    RANKINGS,
    contenidoRankingApuestas,
    contenidoRankingPlex,
    contenidoRankingValoraciones,
    buildRankings,
};
