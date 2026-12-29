// Piezas comunes de las pantallas de sugerencias de películas y series (🎯 Para la sesión y 🎯 Para ti): las líneas
// de cada sugerencia con su «Porque …» y la fila de botones 📥 para pedirla en Seerr.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const ETIQUETA_TIPO = { movie: "Película", tv: "Serie" };

/** Las líneas numeradas de `sugerencias`, con el verbo de «Porque …» y las etiquetas de tipo de cada pantalla. */
function lineasSugerencias(sugerencias, { porque, tipoDe = (s) => ETIQUETA_TIPO[s.mediaType] || s.mediaType }) {
    return sugerencias.map((s, i) => {
        const anyo = s.anyo ? ` (${s.anyo})` : "";
        return `${i + 1}. **${s.titulo}**${anyo} · ${tipoDe(s)}\n   Porque ${porque} ${s.porque.slice(0, 2).join(", ")}`;
    });
}

/** La fila de botones 📥 de cada sugerencia; el mismo customId en las dos pantallas. */
function filaPedir(sugerencias, etiqueta) {
    return new ActionRowBuilder().addComponents(
        sugerencias.map((s) =>
            new ButtonBuilder()
                .setCustomId(`recomendar_pedir_${s.mediaType}_${s.tmdbId}`)
                .setLabel(etiqueta(s))
                .setStyle(ButtonStyle.Success),
        ),
    );
}

module.exports = { ETIQUETA_TIPO, lineasSugerencias, filaPedir };
