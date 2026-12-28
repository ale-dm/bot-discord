// Pasos para lanzar un reto (partido, duelo o porra): elegir el partido o el juego, el lado, a quién se reta, y la
// cantidad o las opciones de la porra en un formulario. Solo construye mensajes; los modales quedan igual.
const {
    ActionRowBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    LabelBuilder,
    UserSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
} = require("discord.js");
const retos = require("../systems/retos");
const { DEPORTES } = require("../services/oddsApi");
const { fmtNumero } = require("../core/formato");
const { ts, corto, VOLVER } = require("./retosComun");
const { filasImporte } = require("./importes");
const { boton, contenedor, fila, texto, v2 } = require("./v2Comun");

/** El campo del formulario con las partidas del duelo. */
const CAMPO_SERIE = "serie";
const COLOR_PASO = 0x3498db;

// ─── Pasos para lanzar un reto ───────────────────────────────────────────────

function buildElegirPartido(partidos) {
    const c = contenedor(COLOR_PASO);
    const cuerpo = partidos.length
        ? "Elige el partido. Después dices qué crees que pasará y a quién retas: el otro va con lo contrario, y el que acierte se lleva lo de los dos."
        : "No hay partidos próximos ahora mismo.";
    c.addTextDisplayComponents(texto(`## ⚽ Retar a un partido\n\n${cuerpo}`));
    if (partidos.length) {
        c.addActionRowComponents(
            fila(
                new StringSelectMenuBuilder()
                    .setCustomId("retos_partido_select")
                    .setPlaceholder("Elige un partido")
                    .addOptions(
                        partidos.map((p) => ({
                            label: corto(`${p.home_team} vs ${p.away_team}`, 100),
                            description: `${DEPORTES[p.deporte]?.name || p.deporte} · ${new Date(p.start_time).toLocaleString("es-ES", {
                                day: "2-digit",
                                month: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                            })}`,
                            value: p.match_id,
                        })),
                    ),
            ),
        );
    }
    c.addActionRowComponents(fila(VOLVER()));
    return v2(c);
}

function buildElegirLado(p) {
    const c = contenedor(COLOR_PASO);
    c.addTextDisplayComponents(
        texto(
            `## ⚽ ${p.home_team} vs ${p.away_team}\n\n${ts(Date.parse(p.start_time), "f")} (${ts(Date.parse(p.start_time))})\n\n¿Qué crees que pasará?`,
        ),
    );
    const lado = (eleccion, label, style) => boton(`retos_lado_${eleccion}_${p.match_id}`, corto(label, 80), style);
    c.addActionRowComponents(
        fila(
            lado("home", `🏠 Gana ${p.home_team}`, ButtonStyle.Success),
            lado("draw", "🤝 Empate", ButtonStyle.Primary),
            lado("away", `🚩 Gana ${p.away_team}`, ButtonStyle.Danger),
        ),
    );
    c.addActionRowComponents(fila(VOLVER()));
    return v2(c);
}

function buildElegirJuego() {
    const c = contenedor(COLOR_PASO);
    c.addTextDisplayComponents(
        texto(
            "## 🎲 Duelo\n\n" +
                "Elige el juego. Los dos ponéis lo mismo y el que gane se lo lleva todo.\n\n" +
                "🪨 **Piedra, papel o tijera**: cada uno elige en secreto. Si empatáis, otra ronda.\n" +
                "🎲 **Dados**: dos dados cada uno al aceptar; gana la suma más alta.\n" +
                "🃏 **Blackjack**: cada uno juega su mano sin ver la del otro; gana quien más se acerque a 21 sin pasarse.",
        ),
    );
    c.addActionRowComponents(
        fila(...Object.entries(retos.JUEGOS).map(([id, j]) => boton(`retos_juego_${id}`, `${j.emoji} ${j.nombre}`, ButtonStyle.Primary))),
    );
    c.addActionRowComponents(fila(VOLVER()));
    return v2(c);
}

/**
 * Elegir a quién se reta. `clave`: p_{eleccion}_{matchId} (partido) o d_{juego} (duelo). Un duelo también se
 * puede lanzar abierto (#438): sin rival, y lo acepta el primero que quiera.
 */
function buildElegirRival(clave, cuerpo) {
    const c = contenedor(COLOR_PASO);
    c.addTextDisplayComponents(texto(`## ⚔️ ¿A quién retas?\n\n${cuerpo}`));
    c.addActionRowComponents(
        fila(
            new UserSelectMenuBuilder()
                .setCustomId(`retos_rival_${clave}`)
                .setPlaceholder("Elige a quién retas")
                .setMinValues(1)
                .setMaxValues(1),
        ),
    );
    const volver = fila(VOLVER());
    if (clave.startsWith("d_"))
        volver.addComponents(boton(`retos_abierto_${clave}`, "🌐 Abierto: que acepte cualquiera", ButtonStyle.Success));
    c.addActionRowComponents(volver);
    return v2(c);
}

/** Las partidas del duelo (#436), en el formulario de la cantidad: una sola o al mejor de tres. */
function campoSerie() {
    return new LabelBuilder().setLabel("¿Cuántas partidas?").setStringSelectMenuComponent(
        new StringSelectMenuBuilder()
            .setCustomId(CAMPO_SERIE)
            .setRequired(false)
            .setMinValues(0)
            .setMaxValues(1)
            .setPlaceholder("Una partida")
            .addOptions(
                { label: "Una partida", value: "1", default: true },
                {
                    label: "Al mejor de 3",
                    value: "3",
                    description: "Gana quien llegue antes a dos victorias; el bote se paga al final",
                },
            ),
    );
}

/** `conSerie`: añade el desplegable de partidas, para los duelos (#436). */
function modalCantidad(customId, titulo, efectivo, { conSerie = false, conProvocacion = true } = {}) {
    return new ModalBuilder()
        .setCustomId(customId)
        .setTitle(corto(titulo, 45))
        .addComponents(
            ...filasImporte({
                textoEtiqueta: `Otra cantidad, cada uno (${retos.MIN}-${fmtNumero(retos.MAX)})`,
                placeholder: `Tienes ${fmtNumero(efectivo)} en efectivo`,
            }),
            // Opcional: sale en el mensaje público del reto (#440).
            ...(conProvocacion
                ? [
                      new ActionRowBuilder().addComponents(
                          new TextInputBuilder()
                              .setCustomId("provocacion")
                              .setLabel("Una frase para picar al rival (opcional)")
                              .setStyle(TextInputStyle.Short)
                              .setPlaceholder("Te voy a dejar sin monedas")
                              .setMaxLength(retos.MAX_PROVOCACION)
                              .setRequired(false),
                      ),
                  ]
                : []),
            ...(conSerie ? [campoSerie()] : []),
        );
}

function modalPorra() {
    const input = (id, label, style, extra = (b) => b) =>
        new ActionRowBuilder().addComponents(extra(new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style)));
    return new ModalBuilder()
        .setCustomId("retos_modal_porra")
        .setTitle("🗳️ Nueva porra")
        .addComponents(
            input("pregunta", "Pregunta", TextInputStyle.Short, (b) =>
                b.setPlaceholder("¿Llegará Jorge tarde?").setMaxLength(200).setRequired(true),
            ),
            input("opciones", `Opciones (una por línea, de 2 a ${retos.PORRA_MAX_OPCIONES})`, TextInputStyle.Paragraph, (b) =>
                b.setPlaceholder("Sí\nNo").setMaxLength(300).setRequired(false),
            ),
            input("cantidad", `Entrada para cada uno (${retos.MIN}-${fmtNumero(retos.MAX)})`, TextInputStyle.Short, (b) =>
                b.setPlaceholder("100").setMaxLength(7).setRequired(true),
            ),
            // Opcional (#448): sin él, la porra se cierra a mano.
            input("cierre", "Se cierra en… (opcional: 30m, 2h, 1d)", TextInputStyle.Short, (b) =>
                b.setPlaceholder("2h").setMaxLength(8).setRequired(false),
            ),
        );
}

module.exports = {
    CAMPO_SERIE,
    buildElegirPartido,
    buildElegirLado,
    buildElegirJuego,
    buildElegirRival,
    modalCantidad,
    modalPorra,
};
