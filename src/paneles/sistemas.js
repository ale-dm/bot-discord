// 🎛️ Lo que se ve de las apuestas de sistema (#534): el formulario (tamaño e importe por combinación), la confirmación con el
// coste, el retorno máximo y cuántas patas pueden fallar, y el texto de un sistema con el detalle de cada subcombinación para
// 📋 Mis jugadas.
const { ButtonStyle, ModalBuilder, LabelBuilder, StringSelectMenuBuilder } = require("discord.js");
const sistemas = require("../systems/apuestas/sistemas");
const combinadas = require("../systems/apuestas/combinadas");
const mercados = require("../systems/apuestas/mercados");
const { filasImporte } = require("./importes");
const { fmtNumero } = require("../core/formato");
const { COLOR_COMBINADA, boton, contenedor, recortar, separador, texto, v2, fila } = require("./v2Comun");

const COLOR = COLOR_COMBINADA;
const ICONO = { pendiente: "⏳", acierta: "✅", falla: "❌", anulada: "➖" };

/** El formulario: qué sistema (los que valen para `m` patas) y el importe de cada combinación. */
function formularioSistema(m) {
    return new ModalBuilder()
        .setCustomId("combinada_modal_sistema")
        .setTitle("🎛️ Apuesta de sistema")
        .addLabelComponents(
            new LabelBuilder().setLabel("Sistema").setStringSelectMenuComponent(
                new StringSelectMenuBuilder()
                    .setCustomId("tamano")
                    .setRequired(true)
                    .addOptions(
                        sistemas.tamanosPara(m).map((k) => ({
                            label: `${k} de ${m} (${sistemas.combinaciones(m, k).length} combinaciones)`,
                            value: String(k),
                        })),
                    ),
            ),
        )
        .addComponents(
            ...filasImporte({
                textoEtiqueta: `Importe por combinación (${combinadas.MIN_APUESTA}-${combinadas.MAX_APUESTA})`,
                placeholder: "Ejemplo: 100",
            }),
        );
}

/** ¿Seguro? Coste total, retorno si aciertan todas y el peor escenario, antes de cobrar nada. */
function confirmarSistema(p, cantidad, aviso = "") {
    const c = contenedor(COLOR);
    c.addTextDisplayComponents(texto(`## 🎛️ Sistema ${p.k} de ${p.m}`));
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(
        texto(
            (aviso ? `${aviso}\n\n` : "") +
                `**${p.combinaciones}** combinaciones de **${fmtNumero(cantidad)}** 🪙 → coste total **${fmtNumero(p.coste)}** 🪙 (se cobra una vez).\n` +
                `🏆 Si aciertas los ${p.m}: **${fmtNumero(p.premioMaximo)}** 🪙.\n` +
                `🛟 Puedes fallar hasta **${p.puedenFallar}** ${p.puedenFallar === 1 ? "partido" : "partidos"} y seguir cobrando las combinaciones que no los llevan.`,
        ),
    );
    c.addTextDisplayComponents(texto(`-# Coste máximo ${fmtNumero(sistemas.MAX_COSTE)}. Un partido anulado cuenta con cuota 1,00.`));
    c.addActionRowComponents(
        fila(
            boton(
                `combinada_sistemaok_${p.k}_${cantidad}`,
                `✅ Apostar ${fmtNumero(p.coste)}`,
                ButtonStyle.Success,
                p.coste > sistemas.MAX_COSTE,
            ),
            boton("combinada_ver", "◀ Volver al boleto"),
        ),
    );
    return v2(c);
}

/** Un sistema con sus patas y cada subcombinación (cuota y lo que cobró), para 📋 Mis jugadas. */
function textoSistema(s) {
    const estado =
        s.estado === "abierta"
            ? "⏳ En juego"
            : s.estado === "reembolsada"
              ? `↩️ Devuelto (+${fmtNumero(s.premio)})`
              : s.premio > 0
                ? `🏆 +${fmtNumero(s.premio)}`
                : "❌ Sin premio";
    const patas = s.patas
        .map(
            (p, i) =>
                `${i + 1}. ${ICONO[p.resultado]} ${recortar(p.home_team ?? "?", 30)} vs ${recortar(p.away_team ?? "?", 30)} · ${mercados.textoEleccion(p)} @${p.cuota}`,
        )
        .join("\n");
    const combos = s.combinaciones
        .map((c) => {
            const nombre = c.indices
                .split(",")
                .map((i) => Number(i) + 1)
                .join("+");
            return `${nombre} @${c.cuota}${c.premio === null ? "" : c.premio > 0 ? ` ✅ ${fmtNumero(c.premio)}` : " ❌"}`;
        })
        .join(" · ");
    return `**Sistema ${s.k} de ${s.m}** · ${s.combinaciones} × ${fmtNumero(s.cantidad)} = ${fmtNumero(s.coste)} 🪙 · ${estado}\n${patas}\n${combos}`;
}

module.exports = { formularioSistema, confirmarSistema, textoSistema };
