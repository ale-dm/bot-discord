// Mensajes privados de los retos: tu mano de un blackjack (solo la ves tú) y el menú de admins para decir qué opción
// de una porra ha ganado, el selector de cara a cara y su resumen. Todos en V2 privado.
const { ButtonStyle, StringSelectMenuBuilder, UserSelectMenuBuilder } = require("discord.js");
const retos = require("../systems/retos");
const { fmtNumero } = require("../core/formato");
const { COLOR, corto, manoTexto, persona } = require("./retosComun");
const { boton, contenedor, fila, texto, v2 } = require("./v2Comun");

/** Tu mano de un duelo de blackjack (mensaje privado), con Pedir y Plantarse mientras juegas. */
function vistaManoBlackjack(reto, userId) {
    const yo = String(userId);
    const valor = retos.valorMano(reto, yo);
    const terminado = reto.estado !== "en_juego";
    const plantado = terminado || reto.datos.plantados[yo];
    const c = contenedor(terminado ? COLOR[reto.estado] || 0x3498db : 0x3498db);
    c.addTextDisplayComponents(
        texto(
            `## 🃏 Tu mano\n\n` +
                `${manoTexto(reto, yo)}${valor > 21 ? "\n💥 Te has pasado." : ""}\n\n` +
                (terminado
                    ? "El duelo ha terminado: el resultado está en el mensaje del reto."
                    : plantado
                      ? "✋ Has terminado. Falta el otro."
                      : "¿Otra carta o te plantas? El otro no ve tu mano hasta el final."),
        ),
    );
    if (!plantado) {
        const acciones = [
            boton(`retos_bj_pedir_${reto.id}`, "🃏 Pedir", ButtonStyle.Primary),
            boton(`retos_bj_plantar_${reto.id}`, "✋ Plantarse", ButtonStyle.Secondary),
        ];
        // Doblar (#444): solo con las dos primeras cartas; pone otra vez lo mismo, da una carta más y planta la mano.
        if ((reto.datos.manos[yo] || []).length === 2) {
            acciones.push(boton(`retos_bj_doblar_${reto.id}`, `✖️2 Doblar (${fmtNumero(reto.cantidad)} 🪙)`, ButtonStyle.Danger));
        }
        c.addActionRowComponents(fila(...acciones));
    }
    return v2(c, true);
}

/** Elegir con quién ver el cara a cara (#437): un selector de una persona (mensaje privado). */
function elegirRivalCaraACara() {
    const c = contenedor(COLOR.en_juego);
    c.addTextDisplayComponents(texto("## 🆚 Cara a cara\n\n¿Con quién quieres ver tu cara a cara?"));
    c.addActionRowComponents(
        fila(new UserSelectMenuBuilder().setCustomId("retos_cara_sel").setPlaceholder("Elige a alguien").setMinValues(1).setMaxValues(1)),
    );
    return v2(c, true);
}

const signo = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmtNumero(Math.abs(n))}`;

/** El cara a cara entre `a` (quien lo mira) y `b` (#437): victorias de cada uno, beneficio neto y los últimos retos resueltos entre ambos. */
function vistaCaraACara(a, b, resumen) {
    const c = contenedor(COLOR.pendiente);
    if (!resumen.total) {
        c.addTextDisplayComponents(texto(`## 🆚 Cara a cara\n\nTodavía no habéis resuelto ningún reto ${persona(a)} y ${persona(b)}.`));
        return v2(c, true);
    }
    const ultimos = resumen.ultimos.map((r) => {
        const ganador = r.participantes.find((p) => p.premio > 0)?.userId;
        const tipo =
            r.tipo === "duelo" ? `${retos.JUEGOS[r.juego]?.emoji || "🎲"} ${retos.JUEGOS[r.juego]?.nombre || r.juego}` : "⚽ Partido";
        return `#${r.id} · ${tipo} · ${fmtNumero(r.cantidad)} 🪙 · gana ${persona(ganador)}`;
    });
    c.addTextDisplayComponents(
        texto(
            `## 🆚 Cara a cara\n\n` +
                `${persona(a)} **${resumen.victoriasA}** – **${resumen.victoriasB}** ${persona(b)} (${resumen.total} ${resumen.total === 1 ? "reto" : "retos"} resueltos)\n` +
                `💰 Beneficio neto de ${persona(a)} contra ${persona(b)}: **${signo(resumen.netoA)}** 🪙\n\n` +
                `**Últimos ${ultimos.length}**\n${ultimos.join("\n")}\n\n_Los retos devueltos no cuentan._`,
        ),
    );
    return v2(c, true);
}

/** Menú (privado, para admins) para decir qué opción de una porra ha ganado. */
function elegirGanadoraPorra(reto) {
    const c = contenedor(COLOR.abierta);
    c.addTextDisplayComponents(
        texto(
            `## ⚖️ ${reto.pregunta}\n\n¿Qué opción ha ganado? El bote se reparte entre los que la eligieron (si nadie la eligió, se devuelve).`,
        ),
    );
    c.addActionRowComponents(
        fila(
            new StringSelectMenuBuilder()
                .setCustomId(`retos_porra_ganadora_${reto.id}`)
                .setPlaceholder("Opción ganadora")
                .addOptions(
                    reto.opciones.map((opcion, n) => ({
                        label: corto(opcion, 100),
                        description: `${reto.participantes.filter((p) => p.opcion === String(n)).length} la eligieron`,
                        value: String(n),
                    })),
                ),
        ),
    );
    return v2(c, true);
}

/** Un aviso corto en privado (V2), para el resultado de un menú privado de retos. */
function avisoPrivado(mensaje, color = COLOR.en_juego) {
    const c = contenedor(color);
    c.addTextDisplayComponents(texto(mensaje));
    return v2(c, true);
}

module.exports = { vistaManoBlackjack, elegirGanadoraPorra, elegirRivalCaraACara, vistaCaraACara, avisoPrivado };
