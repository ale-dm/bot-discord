// Pantallas del casino en texto ordenado (#1010): stats, historial, ranking, selector de importes, jackpots y la
// elección de jugada de PPT. Todas devuelven un contenedor V2 con el color de su juego o sección.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, TextDisplayBuilder } = require("discord.js");
const { formatoNumero } = require("../systems/casino/dibujo");
const repo = require("../repositorios/casino");
const { ultimosJackpots, obtenerJackpot } = require("../systems/casino/tragaperras");
const { EMOJI, NOMBRE, backBtn, colorJuego, filaMontos, filaSacar, getSaldo, separador, textoEfectivo } = require("./casinoComun");
const { filtroJuego, getUserStats } = require("./casinoDatos");
const { aV2 } = require("./v2");

const COLOR_STATS = 0x3498db;
const COLOR_HISTORIAL = 0x7f8c8d;
const COLOR_RANKING = 0xf1c40f;
const MEDALLAS = ["🥇", "🥈", "🥉"];

const texto = (contenido) => new TextDisplayBuilder().setContent(contenido);
const separadorV2 = separador;

function boton(customId, label, style = ButtonStyle.Secondary, disabled = false) {
    return new ButtonBuilder().setCustomId(customId).setLabel(label).setStyle(style).setDisabled(disabled);
}

// ─── Stats ───────────────────────────────────────────────────────────────────
function lineasResumen(stats, winRate, roi) {
    const signo = stats.ganancia >= 0 ? "+" : "";
    return [
        `🎮 Partidas: **${stats.total}**`,
        `✅ Victorias: **${stats.wins}**  ❌ Derrotas: **${stats.losses}**`,
        `📊 Win Rate: **${winRate}%** · 📈 ROI: **${roi}%**`,
        `💸 Ganancia neta: **${signo}${formatoNumero(stats.ganancia)}**`,
        `🏆 Mejor jugada: **+${formatoNumero(stats.mejor)}**`,
    ].join("\n");
}

function lineasPorJuego(userId, juego) {
    const f = filtroJuego(juego);
    return repo.porJuego(userId, f.sql, f.params).map((r) => {
        const norm = r.juego === "slots" ? "tragaperras" : r.juego;
        const wr = r.p > 0 ? ((r.w / r.p) * 100).toFixed(0) : "0";
        const signo = r.g >= 0 ? "+" : "";
        return `${EMOJI[norm] || "🎲"} **${norm}**  ${r.p}p  ${signo}${formatoNumero(r.g)}  WR ${wr}%`;
    });
}

/** Estadísticas del casino; con `juego`, solo de ese juego (lo usa el botón 📊 al acabar una partida). */
function buildStats(userId, username, juego = null) {
    const stats = getUserStats(userId, juego);
    const winRate = stats.total > 0 ? ((stats.wins / stats.total) * 100).toFixed(1) : "0.0";
    const roi = stats.apostado > 0 ? ((stats.ganancia / stats.apostado) * 100).toFixed(1) : "0.0";
    const lineas = lineasPorJuego(userId, juego);
    const titulo = juego ? `## 📊 ${EMOJI[juego] || "🎲"} ${NOMBRE[juego] || juego} · ${username}` : `## 📊 Estadísticas de ${username}`;
    const contenedor = new ContainerBuilder().setAccentColor(juego ? colorJuego(juego) : COLOR_STATS);
    contenedor.addTextDisplayComponents(texto(titulo));
    contenedor.addTextDisplayComponents(texto(lineasResumen(stats, winRate, roi)));
    contenedor.addSeparatorComponents(separadorV2());
    contenedor.addTextDisplayComponents(texto(`**Por juego**\n${lineas.length ? lineas.join("\n") : "_Sin datos_"}`));
    if (juego) {
        contenedor.addActionRowComponents(
            new ActionRowBuilder().addComponents(boton(`casino_pick_${juego}`, "🎲 Jugar", ButtonStyle.Primary), backBtn()),
        );
    } else {
        contenedor.addActionRowComponents(
            new ActionRowBuilder().addComponents(
                boton("casino_historial", "📜 Historial"),
                boton("casino_ranking", "🏆 Ranking"),
                boton("casino_jackpots", "🏆 Jackpots"),
            ),
        );
        contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(boton("casino_autoex", "🔒 Autoexclusión"), backBtn()));
    }
    return aV2({ components: [contenedor] });
}

// ─── Historial ───────────────────────────────────────────────────────────────
function lineaHistorial(r) {
    const norm = r.juego === "slots" ? "tragaperras" : r.juego;
    const icono = r.resultado > 0 ? "✅" : r.resultado < 0 ? "❌" : "🟡";
    const val = r.resultado >= 0 ? `+${formatoNumero(r.resultado)}` : `-${formatoNumero(Math.abs(r.resultado))}`;
    const fecha = new Date(r.fecha).toLocaleString("es", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    return `${EMOJI[norm] || "🎲"} ${icono} **${val}** · apuesta ${formatoNumero(r.apuesta)}\n-# ${fecha}`;
}

function buildHistorial(userId) {
    const rows = repo.historialReciente(userId);
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_HISTORIAL);
    contenedor.addTextDisplayComponents(texto("## 📜 Historial reciente"));
    contenedor.addTextDisplayComponents(texto(rows.length ? rows.map(lineaHistorial).join("\n\n") : "_Sin partidas todavía._"));
    contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(backBtn()));
    return aV2({ components: [contenedor] });
}

// ─── Ranking ─────────────────────────────────────────────────────────────────
function lineaRanking(p) {
    const wr = p.partidas > 0 ? Math.round((p.victorias / p.partidas) * 100) : 0;
    const signo = p.gananciaTotal >= 0 ? "+" : "-";
    return `${signo}${formatoNumero(Math.abs(p.gananciaTotal))} · gana el ${wr} %`;
}

/** El ranking del casino en texto ordenado, con separadores como la muestra. */
function buildRanking(viewerId = null, presentes = null) {
    const ranking = repo.ranking(10, presentes);
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_RANKING);
    contenedor.addTextDisplayComponents(texto("## 🏆 Ranking del casino\n-# Top 10 por ganancia neta · mín. 5 partidas"));
    if (!ranking.length) {
        contenedor.addTextDisplayComponents(texto("_No hay suficientes datos todavía (mín. 5 partidas)._"));
    } else {
        contenedor.addSeparatorComponents(separadorV2());
        ranking.forEach((p, i) => {
            if (i > 0) contenedor.addSeparatorComponents(separadorV2());
            const medalla = MEDALLAS[i] || `**${i + 1}.**`;
            contenedor.addTextDisplayComponents(texto(`${medalla} **${p.nombre}**\n-# ${lineaRanking(p)}`));
        });
    }
    if (viewerId) {
        const mio = repo.puestoRanking(viewerId, presentes);
        if (mio && mio.puesto > ranking.length) {
            contenedor.addSeparatorComponents(separadorV2());
            const signo = mio.gananciaTotal >= 0 ? "+" : "-";
            contenedor.addTextDisplayComponents(
                texto(
                    `👤 **Tu puesto: #${mio.puesto}** · ${signo}${formatoNumero(Math.abs(mio.gananciaTotal))} · gana el ${Math.round((mio.victorias / mio.partidas) * 100)} %`,
                ),
            );
        }
    }
    contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(backBtn()));
    return aV2({ components: [contenedor] });
}

// ─── Selector de importes ────────────────────────────────────────────────────
/** Importe para tragaperras, blackjack... (casino_play_{juego}_{importe}). */
function buildPickApuesta(userId, juego, lineaExtra = "") {
    const emoji = EMOJI[juego] || "🎲";
    const saldo = getSaldo(userId);
    const contenedor = new ContainerBuilder().setAccentColor(colorJuego(juego));
    contenedor.addTextDisplayComponents(texto(`## ${emoji} Elige tu apuesta`));
    contenedor.addTextDisplayComponents(texto(`${textoEfectivo(saldo)}${lineaExtra}`));
    contenedor.addActionRowComponents(filaMontos(saldo, (m) => `casino_play_${juego}_${m}`));
    const botones = [backBtn()];
    if (juego === "tragaperras") botones.unshift(boton("casino_jackpots", "🏆 Jackpots"));
    contenedor.addActionRowComponents(filaSacar(userId, `casino_pick_${juego}`, ...botones));
    return aV2({ components: [contenedor] });
}

// ─── Jackpots ────────────────────────────────────────────────────────────────
/** Los últimos 10 jackpots de la tragaperras: quién, cuándo y cuánto (#456). */
function buildJackpots() {
    const lista = ultimosJackpots(10);
    const bote = obtenerJackpot();
    const lineas = lista.map(
        (j) => `<t:${Math.floor(Date.parse(j.fecha) / 1000)}:d> · <@${j.userId}> · **${formatoNumero(j.cantidad)}** 🪙`,
    );
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_RANKING);
    contenedor.addTextDisplayComponents(texto("## 🏆 Jackpots de la tragaperras"));
    contenedor.addTextDisplayComponents(texto(`🎰 **Bote actual:** ${formatoNumero(bote)} monedas`));
    contenedor.addSeparatorComponents(separadorV2());
    contenedor.addTextDisplayComponents(texto(lista.length ? lineas.join("\n") : "Todavía nadie ha ganado el jackpot."));
    contenedor.addTextDisplayComponents(texto("-# Los últimos 10. Tras cada premio el bote vuelve a 10.000."));
    contenedor.addActionRowComponents(
        new ActionRowBuilder().addComponents(boton("casino_pick_tragaperras", "🎰 Jugar", ButtonStyle.Primary), backBtn()),
    );
    return aV2({ components: [contenedor] });
}

// ─── PPT: elegir jugada ──────────────────────────────────────────────────────
const JUGADAS_PPT = [
    { value: "piedra", label: "🪨 Piedra" },
    { value: "papel", label: "📄 Papel" },
    { value: "tijera", label: "✂️ Tijera" },
];

/** Piedra, papel o tijera: elegir jugada con el importe ya elegido (casino_play_ppt_{importe}_{jugada}). */
function buildPickJugadaPpt(userId, apuesta) {
    const contenedor = new ContainerBuilder().setAccentColor(colorJuego("ppt"));
    contenedor.addTextDisplayComponents(texto("## ✂️ Piedra, papel o tijera"));
    contenedor.addTextDisplayComponents(
        texto(
            `Apuesta: **${formatoNumero(apuesta)}** 🪙\n${textoEfectivo(getSaldo(userId))}\n\n¿Qué sacas? Una mano, o 🏁 **al mejor de 3** (misma apuesta, gana quien llegue a 2 manos).`,
        ),
    );
    contenedor.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            ...JUGADAS_PPT.map((j) => boton(`casino_play_ppt_${apuesta}_${j.value}`, j.label, ButtonStyle.Primary)),
        ),
    );
    contenedor.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            ...JUGADAS_PPT.map((j) => boton(`casino_ppt3_ini_${apuesta}_${j.value}`, `🏁 ${j.label} (mejor de 3)`, ButtonStyle.Secondary)),
        ),
    );
    contenedor.addActionRowComponents(new ActionRowBuilder().addComponents(boton("casino_pick_ppt", "◄ Cambiar apuesta"), backBtn()));
    return aV2({ components: [contenedor] });
}

module.exports = {
    buildStats,
    buildHistorial,
    buildRanking,
    buildPickApuesta,
    buildJackpots,
    buildPickJugadaPpt,
    lineaRanking,
};
