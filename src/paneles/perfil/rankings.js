// Pestaña 🏆 Rankings (#1259): podio dibujado y filas con su detalle en los de una sola lista; bloques con título
// `###` en Plex y Valoraciones; top 10 en filas en Esta semana; un bloque por semana en Semanas. Las reglas van tras ℹ️.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const xp = require("../../systems/xpSystem");
const plexRankings = require("../../systems/plexRankings");
const plexResenas = require("../../systems/plexResenas");
const guildSettings = require("../../systems/guildSettings");
const rankingApuestas = require("../../systems/apuestas/ranking");
const { duracion } = require("../../systems/plexRankingSemanal");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { unDecimal } = require("./vozFormato");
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
const { pantalla } = require("./pantallaV2");
const { texto } = require("../v2Comun");
const { bloque } = require("./secciones");
const rankingFotos = require("../../systems/rankingFotos");
const { createLogger } = require("../../core/logger");

const log = createLogger("PerfilRankings");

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

/** Las reglas de cada ranking, que se enseñan en privado al pulsar ℹ️ (#1259). */
function explicacionesRanking(guildId) {
    const minVotos = guildId ? Number(guildSettings.getSettings(guildId).plex.resenas_min_votos) || 3 : 3;
    return {
        nivel: "Clasificación por XP total. Las flechas (▲ ▼ = 🆕) comparan con la foto de la semana anterior.",
        voz: "Tiempo en canales de voz · el mes cuenta desde el día 1 (hora de Madrid)",
        riqueza: "Efectivo + banco · Quien oculta su economía no sale en el ranking.",
        casino: "Top 10 por ganancia neta — mín. 5 partidas.",
        logros: "Top 10 por logros completados y reclamados.",
        ttcl: "Quien oculta su economía no sale en el ranking.",
        plex: "Solo quien tiene Plex vinculado. Quien oculta sus logros de Plex no sale en los de logros.",
        valoraciones: `Solo reseñas públicas · mínimo ${minVotos} votos`,
        apuestas: `Beneficio de partidos y quinielas resueltos · acierto y racha, de los partidos · mín. ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas`,
        rachas: "Ordenado por la mejor racha de días seguidos ganando XP",
        semana: "La lista cuenta la XP ganada desde el último corte. La clasificación se publica los lunes a las 10:00 (hora de Madrid).",
        mes: "XP ganada cada día del mes · el mes cuenta desde el día 1 (hora de Madrid)",
        semanas: "Ganadores de cada categoría de las últimas 8 clasificaciones semanales.",
        patrimonio:
            "Efectivo + banco + negocios (lo pagado) + cripto valorada. El dinero negro no cuenta hasta blanquearse. Quien oculta su economía no sale en el ranking.",
    };
}

function explicacionRanking(tipo, guildId = null) {
    const mapa = explicacionesRanking(guildId);
    return mapa[tipo] || "Elige un ranking en el desplegable para ver cómo se calcula.";
}

/** Un bloque del ranking de Plex, con el puesto de quien mira al final si participa y no sale en el top (#693). */
function bloqueRankingPlex(titulo, clave, lista, puestos) {
    const formato = FORMATOS_PLEX[clave];
    const items = lista.map((x) => ({ userId: x.discordUserId, linea: `<@${x.discordUserId}> — **${formato(x.n)}**` }));
    const mio = puestos && puestos[clave];
    const extra = mio && mio.puesto > lista.length ? `👤 Tu puesto: **#${mio.puesto}** — **${formato(mio.n)}**` : "";
    return { titulo, items, vacio: "Nadie todavía.", extra };
}

/** 🍿 Rankings de Plex: más logros, más 🎰 Gordos, más políglota y más horas (este mes y de siempre). */
function contenidoRankingPlex(guildId, viewerId = null, presentes = null) {
    const base = { vista: "bloques", color: 0xe5a00d, titulo: "## 🍿 Rankings de Plex" };
    const ahora = Date.now();
    let r;
    try {
        r = plexRankings.rankings(guildId, ahora, presentes);
    } catch (e) {
        log.warn(`No se pudieron cargar los rankings de Plex: ${e.message}`);
        return { ...base, bloques: [], vacio: "No se pudieron cargar los rankings de Plex ahora mismo." };
    }
    if (!r) return { ...base, bloques: [], vacio: "Nadie tiene la cuenta de Plex vinculada todavía." };
    let puestos = null;
    if (viewerId) {
        try {
            puestos = plexRankings.puestosDe(guildId, viewerId, ahora, presentes);
        } catch (e) {
            log.warn(`No se pudieron calcular los puestos de Plex: ${e.message}`);
        }
    }
    return {
        ...base,
        bloques: [
            bloqueRankingPlex("🏆 Más logros de Plex", "logros", r.logros, puestos),
            bloqueRankingPlex("🎰 Más Gordos del Plex", "gordos", r.gordos, puestos),
            bloqueRankingPlex("🗣️ Más políglota", "poliglota", r.poliglota, puestos),
            bloqueRankingPlex(`⏱️ Más horas en ${r.mes}`, "horasMes", r.horasMes, puestos),
            bloqueRankingPlex("⏱️ Más horas de siempre", "horasSiempre", r.horasSiempre, puestos),
        ],
    };
}

/** Un bloque de valoraciones con el puesto de quien mira al final si participa y no sale en la lista (#693). */
function bloqueValoracion(titulo, lista, formato, mio) {
    const items = lista.map((x) => ({ linea: formato(x) }));
    const extra = mio && mio.puesto > lista.length ? `👤 Tu puesto: **#${mio.puesto}** ${formato(mio)}` : "";
    return { titulo, items, vacio: "Nadie todavía.", extra };
}

/**
 * ⭐ Valoraciones de Plex (#569): mejor valoradas (con el mínimo de votos del servidor), quién más valora y quién da la
 * media más alta (😇) y la más baja (😈). Solo reseñas públicas: quien las oculta no sale.
 */
function contenidoRankingValoraciones(guildId, viewerId = null, presentes = null) {
    const minVotos = Number(guildSettings.getSettings(guildId).plex.resenas_min_votos) || 3;
    const numero = unDecimal;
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
        vista: "bloques",
        color: 0xe5a00d,
        titulo: "## ⭐ Valoraciones de Plex",
        bloques: [
            bloqueValoracion("🏆 Mejor valoradas", plexResenas.mejores(guildId, { minVotos, limite: 5 }), formato.titulo),
            bloqueValoracion(
                "✍️ Quién más valora",
                plexResenas.rankingValoradores(guildId, { limite: 5, presentes }),
                formato.valorador,
                pos.valorador,
            ),
            bloqueValoracion("😇 Más generoso", generosos, formato.genero, pos.generoso),
            bloqueValoracion("😈 Más crítico", criticos, formato.genero, pos.critico),
        ],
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

/** Una fila de la lista: número, texto principal con su flecha y, si la hay, su detalle en una línea pequeña. */
function lineaItem(item, pos) {
    const detalle = item.detalle
        ? `\n${String(item.detalle)
              .split("\n")
              .map((linea) => `-# ${linea}`)
              .join("\n")}`
        : "";
    return `${pos}. ${item.linea}${detalle}`;
}

function elementosPodio(datos, conPodio) {
    const bloques = datos.bloquesLista || [];
    const multi = bloques.length > 1;
    const elementos = [];
    for (const bloqueDatos of bloques) {
        const items = bloqueDatos.items || [];
        const desde = conPodio ? 3 : 0;
        const base = bloqueDatos.base || 0;
        const filas = items.slice(desde).map((item, i) => lineaItem(item, base + desde + i + 1));
        const cuerpo = [];
        if (filas.length) cuerpo.push(filas.join("\n"));
        else if (!items.length && bloqueDatos.vacio) cuerpo.push(`-# ${bloqueDatos.vacio}`);
        if (bloqueDatos.extra) cuerpo.push(bloqueDatos.extra);
        if (!cuerpo.length) continue;
        if (multi && bloqueDatos.titulo) cuerpo.unshift(`### ${bloqueDatos.titulo}`);
        elementos.push(texto(cuerpo.join("\n")));
    }
    if (datos.pagina) elementos.push(texto(datos.pagina));
    return elementos;
}

function elementosBloques(datos) {
    if (!datos.bloques?.length) return datos.vacio ? [texto(datos.vacio)] : [];
    return datos.bloques.map((b) => {
        const lineas = (b.items || []).map((item, i) => `${i + 1}. ${item.linea}`);
        if (!lineas.length && b.vacio) lineas.push(b.vacio);
        if (b.extra) lineas.push(b.extra);
        if (Array.isArray(b.lineas)) lineas.push(...b.lineas);
        return bloque(b.titulo, lineas);
    });
}

function elementosSemana(datos) {
    const elementos = [];
    const lineas = [];
    if (datos.items?.length) datos.items.forEach((item, i) => lineas.push(`${i + 1}. ${item.linea}`));
    else if (datos.vacio) lineas.push(datos.vacio);
    if (datos.extra) lineas.push(datos.extra);
    if (lineas.length) elementos.push(texto(lineas.map((linea) => `-# ${linea}`).join("\n")));
    if (datos.aviso) elementos.push(texto(datos.aviso));
    if (datos.nota) elementos.push(texto(datos.nota));
    return elementos;
}

function elementosRanking(datos, conPodio) {
    if (datos.vista === "podio") return elementosPodio(datos, conPodio);
    if (datos.vista === "semana") return elementosSemana(datos);
    return elementosBloques(datos);
}

function filaNavRanking(ownerId, targetId, tipo, paginas) {
    const fila = new ActionRowBuilder();
    if (paginas) {
        fila.addComponents(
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
        );
    }
    fila.addComponents(
        new ButtonBuilder().setCustomId(`perfil_rankinfo_${ownerId}_${targetId}_${tipo}`).setLabel("ℹ️").setStyle(ButtonStyle.Secondary),
    );
    return fila;
}

function filasRankings(ownerId, targetId, tipo, paginas, guild) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_ranksel_${ownerId}_${targetId}`)
        .setPlaceholder("Qué ranking")
        .addOptions(Object.entries(RANKINGS).map(([value, label]) => ({ label, value, default: value === tipo })));
    const filas = [
        new ActionRowBuilder().addComponents(menu),
        filaNavRanking(ownerId, targetId, tipo, paginas),
        filaPestanasPerfil(ownerId, targetId, "rankings"),
    ];
    if (ownerId === targetId) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return filas;
}

function pantallaRanking(guild, targetId, datos, filas, sinPodio, construirSinImagen) {
    const podio = !sinPodio && datos.podio && datos.podio.bloques?.length ? datos.podio : null;
    const imagen = podio
        ? metaPodio({ guild, bloques: podio.bloques, extraTitulo: datos.extraTitulo || null, sinImagen: construirSinImagen })
        : null;
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        miniatura: datos.miniatura || null,
        elementos: elementosRanking(datos, Boolean(podio)),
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
    return pantallaRanking(guild, targetId, datos, filas, sinPodio, construirSinImagen);
}

/** 🏆 Rankings: uno a la vez, elegido en el menú (el de nivel, con páginas). `privado`: si el mensaje solo lo ve quien mira. */
async function buildRankings(guild, ownerId, targetId, tipo = "nivel", page = 0, privado = false) {
    const presentes = await asegurar(guild);
    return construirRankings(guild, ownerId, targetId, tipo, page, privado, presentes, false);
}

module.exports = {
    RANKINGS,
    explicacionRanking,
    contenidoRankingApuestas,
    contenidoRankingPlex,
    contenidoRankingValoraciones,
    buildRankings,
};
