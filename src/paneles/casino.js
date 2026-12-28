// Fachada del panel de casino de /perfil: estadísticas, historial, ranking y los selectores de apuesta de cada juego.
// Las pantallas viven en casinoPortada, casinoPantallas, casinoRuleta y casinoAutoexclusion; aquí quedan las consultas
// de datos, los embeds que usa el resto del bot (Lo mío y el ranking de /perfil) y la fila de fin de partida.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const repo = require("../repositorios/casino");
const { EMOJI, NOMBRE } = require("./casinoComun");
const { filtroJuego, getUserStats } = require("./casinoDatos");
const dobleONada = require("../systems/casino/dobleONada");
const ruleta = require("./casinoRuleta");
const autoexclusion = require("./casinoAutoexclusion");
const { buildHome } = require("./casinoPortada");
const { resultadoLista } = require("./perfil/rankingsPodio");
const { cambioEn, cambioPuesto, conCambio } = require("./perfil/rankingsCambios");
const pantallas = require("./casinoPantallas");

/** Los datos y las líneas de las estadísticas del casino (los usa la pestaña 📊 Stats de Lo mío). */
function datosStatsCasino(userId, username, juego = null) {
    const stats = getUserStats(userId, juego);
    const f = filtroJuego(juego);
    const winRate = stats.total > 0 ? ((stats.wins / stats.total) * 100).toFixed(1) : "0.0";
    const roi = stats.apostado > 0 ? ((stats.ganancia / stats.apostado) * 100).toFixed(1) : "0.0";
    const byGame = repo.porJuego(userId, f.sql, f.params);
    const gameLines = byGame.map((r) => {
        const norm = r.juego === "slots" ? "tragaperras" : r.juego;
        const wr = r.p > 0 ? ((r.w / r.p) * 100).toFixed(0) : "0";
        const sign = r.g >= 0 ? "+" : "";
        return `${EMOJI[norm] || "🎲"} **${norm}**  ${r.p}p  ${sign}${r.g}  WR ${wr}%`;
    });

    return {
        stats,
        titulo: juego ? `📊 ${EMOJI[juego] || "🎲"} ${NOMBRE[juego] || juego} · ${username}` : `📊 Estadísticas de ${username}`,
        resumen:
            `🎮 Partidas: **${stats.total}**\n` +
            `✅ Victorias: **${stats.wins}**  ❌ Derrotas: **${stats.losses}**\n` +
            `📊 Win Rate: **${winRate}%**\n` +
            `💸 Ganancia neta: **${stats.ganancia >= 0 ? "+" : ""}${stats.ganancia.toLocaleString("es")}**\n` +
            `📈 ROI: **${roi}%**\n` +
            `🏆 Mejor jugada: **+${stats.mejor.toLocaleString("es")}**`,
        porJuego: gameLines.length ? gameLines.join("\n") : "_Sin datos_",
    };
}

function lineaRankingCasino(p, prefijo) {
    const wr = p.partidas > 0 ? ((p.victorias / p.partidas) * 100).toFixed(1) : "0.0";
    const sign = p.gananciaTotal >= 0 ? "+" : "";
    return `${prefijo} **${p.nombre}** — ${sign}${p.gananciaTotal.toLocaleString("es")} · WR ${wr}%`;
}

/** El embed del ranking del casino (lo usa también /perfil, que sigue en embed). */
function embedRankingCasino(viewerId = null, presentes = null) {
    const ranking = repo.ranking(10, presentes);
    const medals = ["🥇", "🥈", "🥉"];
    const lines = ranking.length
        ? ranking.map((p, i) => lineaRankingCasino(p, medals[i] || `**${i + 1}.**`))
        : ["_No hay suficientes datos todavía (mín. 5 partidas)._"];
    if (viewerId) {
        const mio = repo.puestoRanking(viewerId, presentes);
        const wr = mio ? ((mio.victorias / mio.partidas) * 100).toFixed(1) : "0.0";
        const sign = mio && mio.gananciaTotal >= 0 ? "+" : "";
        if (mio && mio.puesto > ranking.length)
            lines.push("", `👤 Tu puesto: **#${mio.puesto}** — ${sign}${mio.gananciaTotal.toLocaleString("es")} · WR ${wr}%`);
    }
    return new EmbedBuilder()
        .setTitle("🏆 Ranking del Casino")
        .setDescription("*Top 10 por ganancia neta — mín. 5 partidas*\n\n" + lines.join("\n"))
        .setColor(0xffd700)
        .setTimestamp();
}

/** El mismo ranking del casino en texto, para la pantalla V2 de 🏆 Rankings de /perfil. */
function contenidoRankingCasino(viewerId = null, presentes = null, contexto = null) {
    const ranking = repo.ranking(10, presentes);
    const items = ranking.map((p, i) => {
        const sign = p.gananciaTotal >= 0 ? "+" : "";
        const wr = p.partidas > 0 ? ((p.victorias / p.partidas) * 100).toFixed(1) : "0.0";
        const cambio = cambioEn(contexto, "casino", p.userId, i + 1);
        return {
            userId: p.userId,
            valor: `${sign}${p.gananciaTotal.toLocaleString("es")}`,
            texto: conCambio(`**${p.nombre}** — ${sign}${p.gananciaTotal.toLocaleString("es")} · WR ${wr}%`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !ranking.some((p) => String(p.userId) === String(viewerId))) {
        const mio = repo.puestoRanking(viewerId, presentes);
        const wr = mio ? ((mio.victorias / mio.partidas) * 100).toFixed(1) : "0.0";
        const sign = mio && mio.gananciaTotal >= 0 ? "+" : "";
        if (mio)
            extra = conCambio(
                `👤 Tu puesto: **#${mio.puesto}** — ${sign}${mio.gananciaTotal.toLocaleString("es")} · WR ${wr}%`,
                cambioPuesto(contexto, "casino", viewerId, mio.puesto),
            );
    }
    return resultadoLista({
        color: 0xffd700,
        titulo: "## 🏆 Ranking del Casino",
        tituloPodio: "RANKING DEL CASINO",
        encabezado: "*Top 10 por ganancia neta — mín. 5 partidas*",
        items,
        vacio: "_No hay suficientes datos todavía (mín. 5 partidas)._",
        extra,
    });
}

/**
 * Fila común al acabar una partida: 🔄 Repetir (misma apuesta) · 🎲 Otra apuesta · 📊 Stats del juego · ◀ Casino.
 * `repetir` es el customId de "Repetir" cuando no basta con casino_play_{juego}_{apuesta} (la ruleta añade el
 * tipo, y en ppt se vuelve a elegir jugada). Los botones los atiende /perfil (casino_*).
 */
function filaFinJuego(juego, apuesta, { repetir, desactivada = false, userId = null } = {}) {
    const fila = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(repetir || `casino_play_${juego}_${apuesta}`)
            .setLabel(`🔄 Repetir (${apuesta.toLocaleString("es")})`)
            .setStyle(ButtonStyle.Primary)
            .setDisabled(desactivada),
        new ButtonBuilder()
            .setCustomId(juego === "ruleta" ? "casino_ruleta" : `casino_pick_${juego}`)
            .setLabel("🎲 Otra apuesta")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(desactivada),
        new ButtonBuilder()
            .setCustomId(`casino_stats_${juego}`)
            .setLabel("📊 Stats")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(desactivada),
        new ButtonBuilder().setCustomId("casino_home").setLabel("◀ Casino").setStyle(ButtonStyle.Secondary).setDisabled(desactivada),
    );
    // 🎲 Doble o nada (#462): si la persona acaba de ganar en este juego, se le ofrece jugarse la ganancia a cara o cruz.
    const oferta = userId && !desactivada ? dobleONada.oferta(userId, juego) : null;
    if (oferta) {
        fila.addComponents(
            new ButtonBuilder()
                .setCustomId(`casino_doble_${juego}`)
                .setLabel(`🎲 Doble o nada (${oferta.ganancia.toLocaleString("es")})`)
                .setStyle(ButtonStyle.Danger),
        );
    }
    return fila;
}

module.exports = {
    getUserStats,
    datosStatsCasino,
    embedRankingCasino,
    contenidoRankingCasino,
    filaFinJuego,

    buildHome,
    buildStats: pantallas.buildStats,
    buildHistorial: pantallas.buildHistorial,
    buildRanking: pantallas.buildRanking,
    buildPickApuesta: pantallas.buildPickApuesta,
    buildPickJugadaPpt: pantallas.buildPickJugadaPpt,
    buildJackpots: pantallas.buildJackpots,
    buildPickRuleta: ruleta.buildPickRuleta,
    buildPickDocenas: ruleta.buildPickDocenas,
    buildPickRangoNumero: ruleta.buildPickRangoNumero,
    buildPickCalle: ruleta.buildPickCalle,
    buildAutoexclusion: autoexclusion.buildAutoexclusion,
    buildConfirmarAutoexclusion: autoexclusion.buildConfirmarAutoexclusion,
    buildAutoexclusionActivada: autoexclusion.buildAutoexclusionActivada,
    buildPickNumeroRuleta: ruleta.buildPickNumeroRuleta,
    buildPickMontoRuleta: ruleta.buildPickMontoRuleta,
};
