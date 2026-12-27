// Pestaña "📋 Lo mío" → 📊 Stats de /casino: casino, apuestas, retos y póker juntos, con el beneficio total. El resto
// de vistas están en paneles/casino (Juegos), paneles/casinoSalas (Salas), juegos/apuestas (Apuestas), paneles/retos
// (Retos) y paneles/misJugadas (Lo mío).
const casino = require("./casino");
const { camposStatsApuestas } = require("./misJugadas");
const { filaPestanas } = require("./pestanasJuegos");
const retos = require("../systems/retos");
const mesas = require("../systems/poker/mesas");
const { aV2 } = require("./v2");

function buildStatsJuegos(userId, username) {
    // Las del casino (resumen y por juego), y debajo las de apuestas, retos y póker.
    const embed = casino.embedStatsCasino(userId, username);
    const netoCasino = casino.getUserStats(userId).ganancia;
    const { campos, beneficio } = camposStatsApuestas(userId);
    const r = retos.estadisticas(userId);
    const poker = mesas.stats(userId);
    const pctPoker = poker.manos ? Math.round((poker.ganadas / poker.manos) * 100) : 0;
    const total = netoCasino + beneficio + r.beneficio;
    embed
        .setTitle(`📊 Estadísticas de ${username}`)
        .spliceFields(0, 1, { ...embed.data.fields[0], name: "🎰 Casino" })
        .addFields(
            ...campos,
            {
                name: "⚔️ Retos",
                value:
                    `• **${r.ganados}** ganados | **${r.perdidos}** perdidos | **${r.devueltos}** devueltos → **${fmt(r.beneficio)}**` +
                    (r.enJuego ? `\n• **${r.enJuego}** en juego` : ""),
                inline: false,
            },
            {
                name: "🃏 Póker",
                value: `• **${poker.manos}** manos jugadas · **${poker.ganadas}** ganadas (${pctPoker} %) · **${poker.fichas_ganadas.toLocaleString("es")}** fichas ganadas`,
                inline: false,
            },
            {
                name: "📊 Total",
                value: `Casino **${fmt(netoCasino)}** · Apuestas **${fmt(beneficio)}** · Retos **${fmt(r.beneficio)}** → **${fmt(total)}** ${total >= 0 ? "🟢" : "🔴"}`,
                inline: false,
            },
        )
        .setColor(total >= 0 ? 0x27ae60 : 0xe74c3c);
    return aV2({ embeds: [embed], components: [filaPestanas(userId, "stats")] });
}

const fmt = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;

module.exports = { buildStatsJuegos };
