// Pestaña "📋 Lo mío" → 📊 Stats de /casino: casino, apuestas, retos y póker juntos, con el beneficio total. El resto
// de vistas están en paneles/casino (Juegos), paneles/casinoSalas (Salas), juegos/apuestas (Apuestas), paneles/retos
// (Retos) y paneles/misJugadas (Lo mío).
const casino = require("./casino");
const { camposStatsApuestas } = require("./misJugadas");
const { filaPestanas } = require("./pestanasJuegos");
const retos = require("../systems/retos");
const mesas = require("../systems/poker/mesas");
const { contenedor, separador, texto, v2 } = require("./v2Comun");

const fmt = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;

function buildStatsJuegos(userId, username) {
    // Las del casino (resumen y por juego), y debajo las de apuestas, retos y póker.
    const datosCasino = casino.datosStatsCasino(userId, username);
    const netoCasino = datosCasino.stats.ganancia;
    const { campos, beneficio } = camposStatsApuestas(userId);
    const r = retos.estadisticas(userId);
    const poker = mesas.stats(userId);
    const pctPoker = poker.manos ? Math.round((poker.ganadas / poker.manos) * 100) : 0;
    const total = netoCasino + beneficio + r.beneficio;
    const bloques = [
        `**🎰 Casino**\n${datosCasino.resumen}\n**Por juego**\n${datosCasino.porJuego}`,
        ...campos.map((campo) => `**${campo.name}**\n${campo.value}`),
        `**⚔️ Retos**\n` +
            `• **${r.ganados}** ganados | **${r.perdidos}** perdidos | **${r.devueltos}** devueltos → **${fmt(r.beneficio)}**` +
            (r.enJuego ? `\n• **${r.enJuego}** en juego` : ""),
        `**🃏 Póker**\n` +
            `• **${poker.manos}** manos jugadas · **${poker.ganadas}** ganadas (${pctPoker} %) · **${poker.fichas_ganadas.toLocaleString("es")}** fichas ganadas`,
        `**📊 Total**\nCasino **${fmt(netoCasino)}** · Apuestas **${fmt(beneficio)}** · Retos **${fmt(r.beneficio)}** → **${fmt(total)}** ${total >= 0 ? "🟢" : "🔴"}`,
    ];
    const c = contenedor(total >= 0 ? 0x27ae60 : 0xe74c3c);
    c.addTextDisplayComponents(texto(`## ${datosCasino.titulo}\n\n${bloques.join("\n\n")}`));
    c.addSeparatorComponents(separador());
    c.addActionRowComponents(filaPestanas(userId, "stats"));
    return v2(c);
}

module.exports = { buildStatsJuegos };
