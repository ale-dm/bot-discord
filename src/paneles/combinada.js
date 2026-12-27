// 🧩 Combinada (#1): el boleto que se va armando (privado, en un mensaje efímero) y las combinadas en juego.
// En V2 (#1011): cada pata es una sección con su botón Quitar al lado y las acciones del boleto al final.
const { ButtonStyle, SectionBuilder } = require("discord.js");
const combinadas = require("../systems/apuestas/combinadas");
const sistemas = require("../systems/apuestas/sistemas");
const mercados = require("../systems/apuestas/mercados");
const { fmtNumero } = require("../core/formato");
const { COLOR_COMBINADA, boton, contenedor, recortar, separador, texto, v2, fila } = require("./apuestasV2");

function textoPata(p, i) {
    return (
        `${i + 1}. **${mercados.textoEleccion({ ...p.partido, eleccion: p.eleccion, linea: p.linea })}** · ` +
        `${recortar(p.partido.home_team, 60)} vs ${recortar(p.partido.away_team, 60)} · cuota \`${p.cuota}\``
    );
}

// Las acciones del boleto: apostar (solo con las patas mínimas), sistema, vaciar y actualizar.
function filaAcciones(patas) {
    return fila(
        boton("combinada_apostar", "💰 Apostar combinada", ButtonStyle.Success, patas.length < combinadas.MIN_PATAS),
        // 🎛️ Sistema (#534): con 3, 4 o 5 partidos, las combinaciones parciales (2 de 3, 3 de 4, 3 de 5).
        boton("combinada_sistema", "🎛️ Sistema", ButtonStyle.Primary, !sistemas.tamanosPara(patas.length).length),
        boton("combinada_vaciar", "🗑️ Vaciar", ButtonStyle.Danger, !patas.length),
        boton("combinada_ver", "🔄 Actualizar"),
    );
}

function textoResumen(patas, cuota) {
    if (!patas.length) return "Todavía no has sumado ningún partido. En un partido de ⚽ Apuestas, elige **🧩 Sumar a mi combinada**.";
    if (patas.length < combinadas.MIN_PATAS) return `Hacen falta al menos **${combinadas.MIN_PATAS}** partidos.`;
    return `**Cuota total:** \`${cuota}\` · con **100** monedas cobrarías **${fmtNumero(combinadas.premioDe(100, cuota))}** 🪙`;
}

function textoEnJuego(enJuego) {
    if (!enJuego.length) return null;
    return (
        "**⏳ Tus combinadas en juego**\n" +
        enJuego
            .map(
                (c) =>
                    `**${fmtNumero(c.cantidad)}** 🪙 · cuota \`${c.cuota}\` · ${c.patas.length} partidos · cobrarías **${fmtNumero(combinadas.premioDe(c.cantidad, c.cuota))}** 🪙`,
            )
            .join("\n")
            .slice(0, 1024)
    );
}

/** La pantalla del boleto en armado de alguien. `aviso`: una línea de resultado de la última acción. */
function pantallaCombinada(userId, aviso = null) {
    const patas = combinadas.borrador(userId);
    const cuota = patas.length ? combinadas.cuotaTotal(patas.map((p) => p.cuota)) : 0;
    const enJuego = combinadas.de(userId);

    const c = contenedor(COLOR_COMBINADA);
    c.addTextDisplayComponents(texto("## 🧩 Tu combinada"));
    if (aviso) c.addTextDisplayComponents(texto(recortar(aviso, 300)));
    c.addSeparatorComponents(separador());
    patas.forEach((p, i) => {
        if (i > 0) c.addSeparatorComponents(separador());
        c.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(texto(recortar(textoPata(p, i), 300)))
                .setButtonAccessory(boton(`combinada_quitar_${p.matchId}`, `✖ Quitar ${i + 1}`)),
        );
    });
    if (patas.length) c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(texto(textoResumen(patas, cuota)));
    const enJuegoTxt = textoEnJuego(enJuego);
    if (enJuegoTxt) c.addTextDisplayComponents(texto(enJuegoTxt));
    c.addTextDisplayComponents(texto(`-# De ${combinadas.MIN_PATAS} a ${combinadas.MAX_PATAS} partidos; se gana solo si aciertas todos.`));
    c.addActionRowComponents(filaAcciones(patas));
    return v2(c);
}

module.exports = { pantallaCombinada };
