// Embeds de adivinar: una ronda con su acertijo, la pérdida, el premio final y el retiro. Los botones y el flujo
// están en juegos/casino/adivinar; la escena dibujada, en juegos/casino/adivinarDibujo.
const { EmbedBuilder } = require("discord.js");
const { lineaFrase } = require("./frases");

function embedInicio(apuesta) {
    return new EmbedBuilder()
        .setTitle("🃏 Adivinar la carta — Ronda 1/4: Color")
        .setDescription(
            `💰 **Apuesta:** \`${apuesta}\` monedas\n\n` +
                "Supera 4 rondas adivinando cartas: si fallas pierdes la apuesta; desde la ronda 3 puedes retirarte con lo ganado, y si aciertas las 4 ganas ×20.\n\n" +
                "¿De qué color será la carta?\n\n" +
                "🔴 **Rojo** (♥♦)\n⚫ **Negro** (♠♣)",
        )
        .setColor(0x2ecc40)
        .setThumbnail("https://cdn-icons-png.flaticon.com/512/616/616492.png")
        .setFooter({ text: "Elige un color para continuar" });
}

function embedPerdida(carta, apuesta = 0) {
    return new EmbedBuilder()
        .setTitle("❌ Fin del juego")
        .setDescription(
            `🃏 **Carta final:** ${carta.valor}${carta.palo}\n\n` +
                "😢 **¡Incorrecto! Pierdes tu apuesta.**" +
                lineaFrase({ juego: "adivinar", neto: -Number(apuesta || 0) }),
        )
        .setColor(0xe74c3c)
        .setThumbnail("https://cdn-icons-png.flaticon.com/512/1828/1828843.png")
        .setFooter({ text: "Adivinar la carta" });
}

function embedRonda2(partida, carta) {
    return new EmbedBuilder()
        .setTitle("🃏 Adivinar la carta — Ronda 2/4: Mayor o Menor")
        .setDescription(
            `✅ **¡Correcto!** La carta era **${carta.valor}${carta.palo}**\n\n` +
                `💰 **Acumulado:** \`${partida.acumulado}\` monedas\n\n` +
                `¿La siguiente carta será **🔼 mayor** o **🔽 menor** que **${carta.valor}${carta.palo}**?`,
        )
        .setColor(0x3498db)
        .setThumbnail("https://cdn-icons-png.flaticon.com/512/616/616494.png")
        .setFooter({ text: "Elige mayor o menor" });
}

function embedRonda3(partida, carta1, carta2) {
    return new EmbedBuilder()
        .setTitle("🃏 Adivinar la carta — Ronda 3/4: Dentro o Fuera")
        .setDescription(
            `🃏 **Cartas anteriores:** ${carta1.valor}${carta1.palo}, ${carta2.valor}${carta2.palo}\n\n` +
                `✅ **¡Correcto!** La carta era **${carta2.valor}${carta2.palo}**\n\n` +
                `💰 **Acumulado:** \`${partida.acumulado}\` monedas\n\n` +
                "¿La siguiente carta estará **🟩 dentro** (entre ambas, inclusive) o **🟥 fuera**?\n\n" +
                "O puedes retirarte y cobrar tu ganancia actual.",
        )
        .setColor(0xf1c40f)
        .setThumbnail("https://cdn-icons-png.flaticon.com/512/616/616495.png")
        .setFooter({ text: "Elige dentro, fuera o retirarte" });
}

function embedRonda4(partida, carta1, carta2, carta3) {
    return new EmbedBuilder()
        .setTitle("🃏 Adivinar la carta — Ronda 4/4: Palo")
        .setDescription(
            `🃏 **Cartas anteriores:** ${carta1.valor}${carta1.palo}, ${carta2.valor}${carta2.palo}, ${carta3.valor}${carta3.palo}\n\n` +
                `✅ **¡Correcto!** La carta era **${carta3.valor}${carta3.palo}**\n\n` +
                `💰 **Acumulado:** \`${partida.acumulado}\` monedas\n\n` +
                "¿De qué palo será la siguiente carta?\n\n" +
                "O puedes retirarte y cobrar tu ganancia actual.\n\n" +
                "♠ Espadas | ♣ Tréboles | ♥ Corazones | ♦ Diamantes",
        )
        .setColor(0x8e44ad)
        .setThumbnail("https://cdn-icons-png.flaticon.com/512/616/616496.png")
        .setFooter({ text: "Elige un palo o retírate" });
}

function embedPalo(acierta, carta4, premio, apuesta = 0) {
    if (acierta) {
        return new EmbedBuilder()
            .setTitle("🎉 ¡Victoria! — Fin del juego")
            .setDescription(
                `🎊 **¡FELICIDADES!** Has acertado el palo.\n\n🃏 **Carta final:** ${carta4.valor}${carta4.palo}\n\n💰 **Premio:** \`${premio}\` monedas` +
                    lineaFrase({ juego: "adivinar", neto: Number(premio) - Number(apuesta || 0) }),
            )
            .setColor(0x2ecc40)
            .setThumbnail("https://cdn-icons-png.flaticon.com/512/616/616496.png")
            .setFooter({ text: "Adivinar la carta" });
    }
    return embedPerdida(carta4, apuesta);
}

function embedRetiro(ronda, ganancia) {
    return new EmbedBuilder()
        .setTitle("🟢 Te has retirado")
        .setDescription(
            `Has decidido retirarte tras la ronda ${ronda - 1}.\n\n` +
                `💰 **Ganancia:** \`${ganancia}\` monedas` +
                lineaFrase({ juego: "adivinar", neto: ganancia }),
        )
        .setColor(0x27ae60)
        .setThumbnail("https://cdn-icons-png.flaticon.com/512/616/616492.png");
}

module.exports = {
    embedInicio,
    embedPerdida,
    embedRonda2,
    embedRonda3,
    embedRonda4,
    embedPalo,
    embedRetiro,
};
