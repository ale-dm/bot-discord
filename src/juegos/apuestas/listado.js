// El listado de partidos de ⚽ Apuestas en Components V2 (#1011): un título limpio, una sección por partido con su
// botón verde Apostar al lado, la paginación, las competiciones (con su quiniela, su liga y la combinada) y las
// pestañas. Cuatro partidos por página para que, con las tres filas de botones, no se pase de 40 componentes.
const { ButtonStyle, SectionBuilder } = require("discord.js");
const { DEPORTES } = require("../../services/oddsApi");
const { PARTIDOS_POR_PAGINA } = require("../../systems/apuestas/apostar");
const { filaPestanas } = require("../../paneles/pestanasJuegos");
const {
    COLOR_APUESTAS,
    boton,
    contenedor,
    fechaCorta,
    fila,
    filasBotones,
    recortar,
    separador,
    texto,
    v2,
} = require("../../paneles/apuestasV2");

function seccionPartido(p) {
    const linea =
        `**${recortar(p.home_team, 60)} – ${recortar(p.away_team, 60)}**\n-# ` +
        `${fechaCorta(p.start_time)} · ${p.cuota_home} · ${p.cuota_draw} · ${p.cuota_away}`;
    return new SectionBuilder()
        .addTextDisplayComponents(texto(linea))
        .setButtonAccessory(boton(`apuestas_partido_${p.match_id}`, "Apostar", ButtonStyle.Success));
}

function filaPagina({ deporteSeleccionado, page, offset, totalPartidos }) {
    const botones = [];
    if (page > 1) botones.push(boton(`apuestas_pagina_${deporteSeleccionado}_${page - 1}`, "⬅️ Anterior"));
    if (offset + PARTIDOS_POR_PAGINA < totalPartidos)
        botones.push(boton(`apuestas_pagina_${deporteSeleccionado}_${page + 1}`, "Siguiente ➡️"));
    return botones.length ? fila(...botones) : null;
}

function filasCompeticion(deporteSeleccionado) {
    const botones = [
        ...Object.entries(DEPORTES).map(([key, d]) =>
            boton(
                `apuestas_pagina_${key}_1`,
                `${d.emoji} ${d.name}`,
                key === deporteSeleccionado ? ButtonStyle.Primary : ButtonStyle.Secondary,
            ),
        ),
        boton(`quiniela_refrescar_${deporteSeleccionado}`, "🧾 Quiniela"),
        boton("liga_ver", "🏅 Liga"),
        boton("combinada_abrir", "🧩 Combinada"),
    ];
    return filasBotones(botones);
}

/** El payload V2 de la lista de partidos de una competición. */
function pantallaListado({ interaction, deporte, deporteSeleccionado, partidos, page, offset, totalPartidos }) {
    const c = contenedor(COLOR_APUESTAS);
    c.addTextDisplayComponents(texto(`## ⚽ Apuestas · ${deporte.name}`));
    for (const p of partidos) {
        c.addSeparatorComponents(separador());
        c.addSectionComponents(seccionPartido(p));
    }
    const paginacion = filaPagina({ deporteSeleccionado, page, offset, totalPartidos });
    if (paginacion) c.addActionRowComponents(paginacion);
    for (const filaBotones of filasCompeticion(deporteSeleccionado)) c.addActionRowComponents(filaBotones);
    c.addActionRowComponents(filaPestanas(interaction.user.id, "apuestas"));
    return v2(c);
}

/** La lista vacía o con el aviso de que la API no responde, en el mismo panel V2 y en privado. */
function pantallaListadoVacia(interaction, deporte, mensaje) {
    const c = contenedor(COLOR_APUESTAS);
    c.addTextDisplayComponents(texto(`## ⚽ Apuestas · ${deporte.name}\n\n${mensaje}`));
    c.addSeparatorComponents(separador());
    c.addActionRowComponents(filaPestanas(interaction.user.id, "apuestas"));
    return v2(c, true);
}

module.exports = { pantallaListado, pantallaListadoVacia, seccionPartido };
