// Panel de casino de /perfil: resumen, estadísticas, historial, ranking y los selectores de apuesta
// de cada juego. Solo construye mensajes; las partidas las juega cada comando de casino.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const repo = require("../repositorios/casino");
const { filaPestanas } = require("./pestanasJuegos");
const { lineaDinero } = require("./economia");
const eventos = require("../systems/eventos");
const { EMOJI, NOMBRE, getSaldo, backBtn, filaMontos, filaSacar } = require("./casinoComun");
const ruleta = require("./casinoRuleta");
const autoexclusion = require("./casinoAutoexclusion");
const dobleONada = require("../systems/casino/dobleONada");
const { mensajeBloqueo } = require("../systems/casinoAutoexclusion");
const { ultimosJackpots, obtenerJackpot } = require("../systems/casino/tragaperras");
const { aV2 } = require("./v2");

// ─── Datos ───────────────────────────────────────────────────────────────────
// Con `juego`, solo las partidas de ese juego (la tragaperras antiguas se guardaban como "slots").
function filtroJuego(juego) {
    if (!juego) return { sql: "", params: [] };
    return juego === "tragaperras"
        ? { sql: " AND juego IN ('tragaperras', 'slots')", params: [] }
        : { sql: " AND juego = ?", params: [juego] };
}

function getUserStats(userId, juego = null) {
    const f = filtroJuego(juego);
    return repo.resumenJugador(userId, f.sql, f.params) || { total: 0, apostado: 0, ganancia: 0, mejor: 0, wins: 0, losses: 0 };
}

function getFavoriteGame(userId) {
    const row = repo.juegoFavorito(userId);
    if (!row) return null;
    const norm = row.juego === "slots" ? "tragaperras" : row.juego;
    return `${EMOJI[norm] || "🎲"} ${norm.charAt(0).toUpperCase() + norm.slice(1)} (${row.cnt})`;
}

function getLastGames(userId, n = 5) {
    return repo.ultimasPartidas(userId, n);
}

// ─── Botones comunes ─────────────────────────────────────────────────────────
function backToPerfilBtn(userId) {
    return new ButtonBuilder().setCustomId(`perfil_ver_${userId}_${userId}`).setLabel("◄ Perfil").setStyle(ButtonStyle.Secondary);
}

// ─── Pantallas ───────────────────────────────────────────────────────────────
// Las estadísticas del resumen: el total, el juego favorito y el ROI (o el aviso de que aún no hay partidas).
function lineasEstadisticasHome(stats, fav) {
    if (stats.total === 0) return ["", "_Sin partidas todavía. ¡Elige un juego y empieza!_"];

    const winRate = ((stats.wins / stats.total) * 100).toFixed(1);
    const roi = stats.apostado > 0 ? ((stats.ganancia / stats.apostado) * 100).toFixed(1) : "0.0";
    const netSign = stats.ganancia >= 0 ? "+" : "";
    const roiSign = parseFloat(roi) >= 0 ? "+" : "";

    const lineas = [
        "",
        "**── Tus estadísticas ──**",
        `🎮 **${stats.total}** partidas  ·  ✅ **${stats.wins}** victorias  ·  📊 WR **${winRate}%**`,
        `💸 Ganancia neta: **${netSign}${stats.ganancia.toLocaleString("es")}**  ·  ROI: **${roiSign}${roi}%**`,
        `🏆 Mejor jugada: **+${stats.mejor.toLocaleString("es")}**`,
    ];
    if (fav) lineas.push(`🎲 Juego favorito: ${fav}`);
    return lineas;
}

// Las últimas cinco partidas, en una sola línea.
function lineasUltimasHome(last) {
    if (!last.length) return [];
    const lines = last.map((r) => {
        const e = EMOJI[r.juego] || "🎲";
        const icon = r.resultado > 0 ? "✅" : r.resultado < 0 ? "❌" : "🟡";
        const val = r.resultado >= 0 ? `+${r.resultado}` : `${r.resultado}`;
        return `${e} ${icon} **${val}**`;
    });
    return ["", "**── Últimas jugadas ──**", lines.join("  ·  ")];
}

// Los botones del resumen: los juegos, los accesos al ranking, el historial y las stats, y volver al perfil.
function filasHome(userId) {
    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("casino_tragaperras").setLabel("🎰 Tragaperras").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("casino_blackjack").setLabel("🃏 Blackjack").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("casino_ruleta").setLabel("🎡 Ruleta").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("casino_pick_adivinar").setLabel("🔮 Adivinar").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("casino_pick_ppt").setLabel("✂️ PPT").setStyle(ButtonStyle.Secondary),
    );
    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("casino_rasca").setLabel("🎟️ Rasca y gana").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("casino_ranking").setLabel("🏆 Ranking").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("casino_historial").setLabel("📜 Historial").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("casino_stats").setLabel("📊 Mis Stats").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("casino_autoex").setLabel("🔒 Autoexclusión").setStyle(ButtonStyle.Secondary),
    );
    const row3 = new ActionRowBuilder().addComponents(backToPerfilBtn(userId));
    return [row1, row2, row3];
}

/** `guildId`: para avisar si hay un 🎉 fin de semana del casino en marcha (F-EC-02). */
function buildHome(userId, guildId = null) {
    const stats = getUserStats(userId);
    const fav = getFavoriteGame(userId);
    const last = getLastGames(userId, 5);

    const parts = [];
    const evento = eventos.lineaCasino(guildId);
    if (evento) parts.push(evento, "");
    const bloqueo = mensajeBloqueo(userId);
    if (bloqueo) parts.push(bloqueo, "");
    parts.push(lineaDinero(userId), ...lineasEstadisticasHome(stats, fav), ...lineasUltimasHome(last));

    const embed = new EmbedBuilder()
        .setTitle("🎰 Casino — Tu resumen")
        .setDescription(parts.join("\n"))
        .setColor(0xf39c12)
        .setFooter({ text: "El Duende Casino" })
        .setTimestamp();

    return aV2({ embeds: [embed], components: [...filasHome(userId), filaPestanas(userId, "casino")] });
}

/** El embed de las estadísticas del casino (lo reutiliza la pestaña 📊 Stats, que añade apuestas y retos). */
function embedStatsCasino(userId, username, juego = null) {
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

    return new EmbedBuilder()
        .setTitle(juego ? `📊 ${EMOJI[juego] || "🎲"} ${NOMBRE[juego] || juego} · ${username}` : `📊 Estadísticas de ${username}`)
        .addFields(
            {
                name: "Resumen global",
                value:
                    `🎮 Partidas: **${stats.total}**\n` +
                    `✅ Victorias: **${stats.wins}**  ❌ Derrotas: **${stats.losses}**\n` +
                    `📊 Win Rate: **${winRate}%**\n` +
                    `💸 Ganancia neta: **${stats.ganancia >= 0 ? "+" : ""}${stats.ganancia.toLocaleString("es")}**\n` +
                    `📈 ROI: **${roi}%**\n` +
                    `🏆 Mejor jugada: **+${stats.mejor.toLocaleString("es")}**`,
                inline: false,
            },
            {
                name: "Por juego",
                value: gameLines.length ? gameLines.join("\n") : "_Sin datos_",
                inline: false,
            },
        )
        .setColor(0x3498db)
        .setTimestamp();
}

/** Estadísticas del casino; con `juego`, solo de ese juego (lo usa el botón 📊 al acabar una partida). */
function buildStats(userId, username, juego = null) {
    const embed = embedStatsCasino(userId, username, juego);
    const fila = new ActionRowBuilder();
    if (juego)
        fila.addComponents(new ButtonBuilder().setCustomId(`casino_pick_${juego}`).setLabel("🎲 Jugar").setStyle(ButtonStyle.Primary));
    fila.addComponents(backBtn());
    return aV2({ embeds: [embed], components: [fila] });
}

function buildHistorial(userId) {
    const rows = repo.historialReciente(userId);

    const lines = rows.map((r) => {
        const norm = r.juego === "slots" ? "tragaperras" : r.juego;
        const e = EMOJI[norm] || "🎲";
        const icon = r.resultado > 0 ? "✅" : r.resultado < 0 ? "❌" : "🟡";
        const val = r.resultado >= 0 ? `+${r.resultado}` : `${r.resultado}`;
        const date = new Date(r.fecha).toLocaleString("es", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        return `${e} ${icon} **${val}** · apuesta ${r.apuesta} · \`${date}\``;
    });

    const embed = new EmbedBuilder()
        .setTitle("📜 Historial reciente")
        .setDescription(lines.length ? lines.join("\n") : "_Sin partidas todavía._")
        .setColor(0x7f8c8d)
        .setTimestamp();

    return aV2({ embeds: [embed], components: [new ActionRowBuilder().addComponents(backBtn())] });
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

function buildRanking(viewerId = null, presentes = null) {
    const embed = embedRankingCasino(viewerId, presentes);
    return aV2({ embeds: [embed], components: [new ActionRowBuilder().addComponents(backBtn())] });
}

// ─── Selectores de apuesta ───────────────────────────────────────────────────
/** Importe para tragaperras, blackjack... (casino_play_{juego}_{importe}). */
function buildPickApuesta(userId, juego, lineaExtra = "") {
    const emoji = EMOJI[juego] || "🎲";
    const saldo = getSaldo(userId);
    const embed = new EmbedBuilder()
        .setTitle(`${emoji} ${NOMBRE[juego] || juego} — Elige tu apuesta`)
        .setDescription(`${lineaDinero(userId)}\n\nPulsa la cantidad que quieres apostar:${lineaExtra}`)
        .setColor(juego === "tragaperras" ? 0x6a2390 : 0xf39c12);
    const botones = [backBtn()];
    if (juego === "tragaperras")
        botones.unshift(new ButtonBuilder().setCustomId("casino_jackpots").setLabel("🏆 Jackpots").setStyle(ButtonStyle.Secondary));
    return aV2({
        embeds: [embed],
        components: [filaMontos(saldo, (m) => `casino_play_${juego}_${m}`), filaSacar(userId, `casino_pick_${juego}`, ...botones)],
    });
}

/** Los últimos 10 jackpots de la tragaperras: quién, cuándo y cuánto (#456). */
function buildJackpots() {
    const lista = ultimosJackpots(10);
    const bote = obtenerJackpot();
    const embed = new EmbedBuilder()
        .setTitle("🏆 Jackpots de la tragaperras")
        .setColor(0xf1c40f)
        .setDescription(
            `🎰 **Bote actual:** ${bote.toLocaleString("es")} monedas\n\n` +
                (lista.length
                    ? lista
                          .map(
                              (j) =>
                                  `<t:${Math.floor(Date.parse(j.fecha) / 1000)}:d> · <@${j.userId}> · **${j.cantidad.toLocaleString("es")}** 🪙`,
                          )
                          .join("\n")
                    : "Todavía nadie ha ganado el jackpot."),
        )
        .setFooter({ text: "Los últimos 10. Tras cada premio el bote vuelve a 10.000." });
    return aV2({
        embeds: [embed],
        components: [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("casino_pick_tragaperras").setLabel("🎰 Jugar").setStyle(ButtonStyle.Primary),
                backBtn(),
            ),
        ],
    });
}

/** Piedra, papel o tijera: elegir jugada con el importe ya elegido (casino_play_ppt_{importe}_{jugada}). */
function buildPickJugadaPpt(userId, apuesta) {
    const jugadas = [
        { value: "piedra", label: "🪨 Piedra" },
        { value: "papel", label: "📄 Papel" },
        { value: "tijera", label: "✂️ Tijera" },
    ];
    const embed = new EmbedBuilder()
        .setTitle("✂️ Piedra, papel o tijera")
        .setDescription(
            `Apuesta: **${apuesta.toLocaleString("es")}** 🪙\n${lineaDinero(userId)}\n\n¿Qué sacas? Una mano, o 🏁 **al mejor de 3** (misma apuesta, gana quien llegue a 2 manos).`,
        )
        .setColor(0xf39c12);
    return aV2({
        embeds: [embed],
        components: [
            new ActionRowBuilder().addComponents(
                jugadas.map((j) =>
                    new ButtonBuilder()
                        .setCustomId(`casino_play_ppt_${apuesta}_${j.value}`)
                        .setLabel(j.label)
                        .setStyle(ButtonStyle.Primary),
                ),
            ),
            // Al mejor de 3 (#457): la misma apuesta, fija, para tres manos; se cobra una sola vez.
            new ActionRowBuilder().addComponents(
                jugadas.map((j) =>
                    new ButtonBuilder()
                        .setCustomId(`casino_ppt3_ini_${apuesta}_${j.value}`)
                        .setLabel(`🏁 ${j.label} (mejor de 3)`)
                        .setStyle(ButtonStyle.Secondary),
                ),
            ),
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("casino_pick_ppt").setLabel("◄ Cambiar apuesta").setStyle(ButtonStyle.Secondary),
                backBtn(),
            ),
        ],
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
    embedStatsCasino,
    embedRankingCasino,
    filaFinJuego,
    buildPickJugadaPpt,

    buildHome,
    buildStats,
    buildHistorial,
    buildRanking,
    buildPickApuesta,
    buildJackpots,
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
