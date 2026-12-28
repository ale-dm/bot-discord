// Lo que se ve de una partida de ruleta: textos, embeds y botones. El flujo está en juegos/casino/ruleta y la
// escena dibujada en juegos/casino/ruletaDibujo.
const { EmbedBuilder } = require("discord.js");
const casino = require("../../paneles/casino");
const { esRojo, infoNum, numerosDeCalle } = require("../../systems/casino/ruletaNumeros");
const { lineaFrase } = require("./frases");

const COLOR_GIRO = 0x5865f2;
const MENSAJE_CALLE_INVALIDA = "❌ Esa calle no existe: elige una fila del tapete (1-2-3, 4-5-6… 34-35-36).";
const MENSAJE_EN_CURSO = "🎡 Ya hay una tirada en curso: espera a que pare la rueda.";
// Si la transacción falla, no se anuncia un resultado que el saldo no refleja.
const ERROR_PAGO_RULETA = "❌ No se pudo registrar el resultado de la ruleta. Avisa a un admin: tu saldo no refleja esta jugada.";

const emojiNum = (n) => (n === 0 ? "🟢" : esRojo(n) ? "🔴" : "⚫");

function descApuesta(tipo, valor) {
    if (tipo === "numero") return `número exacto **${valor}** (×36)`;
    if (tipo === "color") return `color **${valor}** (×2)`;
    if (tipo === "paridad") return `**${valor}** (×2)`;
    if (tipo === "mitad") return `**${valor === "bajo" ? "Bajo 1-18" : "Alto 19-36"}** (×2)`;
    if (tipo === "docena") return `**${valor}ª docena** (×3)`;
    if (tipo === "calle") return `calle **${numerosDeCalle(valor).join("-")}** (×12)`;
    return tipo;
}

function descApuestaPlana(tipo, valor) {
    if (tipo === "numero") return `el número ${valor}`;
    if (tipo === "color") return String(valor);
    if (tipo === "paridad") return String(valor);
    if (tipo === "mitad") return valor === "bajo" ? "bajo 1-18" : "alto 19-36";
    if (tipo === "docena") return `${valor}ª docena`;
    if (tipo === "calle") return `calle ${numerosDeCalle(valor).join("-")}`;
    return String(tipo);
}

/** Pantalla de mientras gira la rueda: solo la apuesta, sin número, resultado ni saldo. */
function payloadGiro(apuesta, apDescCorta) {
    const embed = new EmbedBuilder()
        .setTitle("🎡 Ruleta — Girando...")
        .setDescription(`**Tu apuesta:** ${apuesta.toLocaleString("es")} 🪙 · ${apDescCorta}`)
        .setColor(COLOR_GIRO)
        .setFooter({ text: "Ruleta Europea • 0-36 • El Duende Casino" });
    return { embeds: [embed], components: [] };
}

// El embed final: el número, la apuesta, los saldos antes y después, y el neto.
function embedResultado(numeroSalido, { apuesta, apDescCorta, gananciaNet, saldoAntes, saldoDespues }) {
    const gano = gananciaNet > 0;
    const numInfo = infoNum(numeroSalido);
    const numDesc =
        numeroSalido === 0
            ? `🟢 **0** — verde (banca gana)`
            : `${emojiNum(numeroSalido)} **${numeroSalido}** — ${numInfo.colorNombre}, ${numInfo.par ? "par" : "impar"}, ${
                  numInfo.mitad === "bajo" ? "bajo 1-18" : "alto 19-36"
              }, ${numInfo.docena}ª docena`;

    return new EmbedBuilder()
        .setTitle(gano ? "🏆  ¡¡ G A N A S T E !!  🏆" : "💀  P E R D I S T E  💀")
        .setColor(gano ? 0x2ecc71 : 0xe74c3c)
        .setDescription(
            `${numDesc}\n\n` +
                `**Apostaste:** ${apuesta.toLocaleString("es")} 🪙 a ${apDescCorta}\n` +
                (gano
                    ? `> ✅  **+${gananciaNet.toLocaleString("es")} 🪙  ¡Enhorabuena!**`
                    : `> ❌  **-${apuesta.toLocaleString("es")} 🪙**`) +
                lineaFrase({ juego: "ruleta", neto: gananciaNet }),
        )
        .addFields(
            { name: "💰 Antes", value: `${saldoAntes.toLocaleString("es")} 🪙`, inline: true },
            { name: "💎 Ahora", value: `${saldoDespues.toLocaleString("es")} 🪙`, inline: true },
            { name: "📊 Neto", value: `${gananciaNet >= 0 ? "+" : ""}${gananciaNet.toLocaleString("es")} 🪙`, inline: true },
        )
        .setFooter({ text: "Ruleta Europea • 0-36 — El Duende Casino" });
}

// La fila común de final de partida; Repetir lleva también el tipo de apuesta.
function buildRow(apuesta, tipo, valor, userId) {
    return casino.filaFinJuego("ruleta", apuesta, { repetir: `casino_play_ruleta_${apuesta}_${tipo}_${valor}`, userId });
}

function payloadResultado(numeroSalido, datos) {
    const embed = embedResultado(numeroSalido, datos);
    return { embeds: [embed], components: [buildRow(datos.apuesta, datos.tipo, datos.valor, datos.userId)] };
}

function vistaResultado(numeroSalido, { apuesta, tipo, valor, gananciaNet, ultimos }) {
    return {
        numero: numeroSalido,
        apuesta,
        apuestaTexto: descApuestaPlana(tipo, valor),
        gananciaNet,
        ultimos,
    };
}

module.exports = {
    COLOR_GIRO,
    MENSAJE_CALLE_INVALIDA,
    MENSAJE_EN_CURSO,
    ERROR_PAGO_RULETA,
    emojiNum,
    descApuesta,
    descApuestaPlana,
    payloadGiro,
    embedResultado,
    payloadResultado,
    vistaResultado,
    buildRow,
};
