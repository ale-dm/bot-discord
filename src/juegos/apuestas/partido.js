// Las pantallas de un partido de ⚽ Apuestas: su ficha en V2 (cuotas y botones junto a lo que afectan), el formulario
// de la cantidad y la confirmación de la apuesta. Las reglas (cantidad, cuota, cobro), en systems/apuestas/formularioApuesta.js.
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
} = require("discord.js");
const dinero = require("../../systems/dinero");
const directo = require("../../systems/apuestas/directo");
const marcadorExacto = require("../../systems/apuestas/marcador");
const mercados = require("../../systems/apuestas/mercados");
const formulario = require("../../systems/apuestas/formularioApuesta");
const { filaTrasApostar } = require("../../paneles/misJugadas");
const { filasImporte } = require("../../paneles/importes");
const { COLOR_APUESTAS, contenedor, fechaLarga, separador, texto, v2 } = require("../../paneles/apuestasV2");

const { MIN_BET_AMOUNT, MAX_BET_AMOUNT } = formulario;

// La probabilidad que da cada cuota sin el margen de la casa (#370), junto a la cuota, y el margen total. Vacío si falta una cuota.
function textosProbabilidad(partido) {
    const p = mercados.probabilidadesSinMargen(partido);
    if (!p) return { home: "", draw: "", away: "", margen: "" };
    const pct = (n) => ` · ${mercados.fmtPorcentaje(n)}`;
    return {
        home: pct(p.home),
        draw: pct(p.draw),
        away: pct(p.away),
        margen: `📊 Margen de la casa: **${mercados.fmtPorcentaje(p.margen)}**`,
    };
}

function filaResultado(partido, match_id, habilitado) {
    const b = (customId, label, style) =>
        new ButtonBuilder().setCustomId(customId).setLabel(label.slice(0, 80)).setStyle(style).setDisabled(!habilitado);
    return new ActionRowBuilder().addComponents(
        b(`apuesta_home_${match_id}`, `🏠 ${partido.home_team}`, ButtonStyle.Success),
        b(`apuesta_draw_${match_id}`, "🤝 Empate", ButtonStyle.Primary),
        b(`apuesta_away_${match_id}`, `🚩 ${partido.away_team}`, ButtonStyle.Danger),
    );
}

function filaExacto(partido, match_id, habilitado) {
    const b = (customId, label) =>
        new ButtonBuilder().setCustomId(customId).setLabel(label.slice(0, 80)).setStyle(ButtonStyle.Secondary).setDisabled(!habilitado);
    return new ActionRowBuilder().addComponents(
        b(`apuesta_exacto_${match_id}`, `🎯 Marcador exacto (×${marcadorExacto.PREMIO})`),
        // 🔁 Exchange (#533): apostar contra otros jugadores en el libro de este partido.
        b(`exchange_ver_${match_id}`, "🔁 Exchange"),
    );
}

function botonMercado(partido, match_id, habilitado) {
    return (b) =>
        new ButtonBuilder()
            .setCustomId(`apuesta_mercado_${b.eleccion}_${match_id}`)
            .setLabel(b.etiqueta.slice(0, 80))
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!habilitado);
}

function filaMercados(partido, match_id, habilitado, extras) {
    const deExtras = new Set(extras.map((b) => b.eleccion));
    const botones = mercados
        .botonesDisponibles(partido)
        .filter((b) => !deExtras.has(b.eleccion))
        .map(botonMercado(partido, match_id, habilitado));
    // 🔔 Alerta de cuota (#345): con los mercados, en su fila; si no hay mercados, en una propia.
    botones.push(
        new ButtonBuilder()
            .setCustomId(`apuesta_alerta_${match_id}`)
            .setLabel("🔔 Alerta de cuota")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!habilitado),
    );
    return new ActionRowBuilder().addComponents(botones);
}

function filaCombinada(partido, match_id, habilitado) {
    const opciones = [
        partido.cuota_home && { value: "home", label: `🏠 ${partido.home_team} · cuota ${partido.cuota_home}` },
        partido.cuota_draw && { value: "draw", label: `🤝 Empate · cuota ${partido.cuota_draw}` },
        partido.cuota_away && { value: "away", label: `🚩 ${partido.away_team} · cuota ${partido.cuota_away}` },
        ...mercados.botonesDisponibles(partido).map((b) => ({
            value: b.eleccion,
            label: `${b.etiqueta} · cuota ${mercados.cuotaDe(partido, b.eleccion)}`,
        })),
    ].filter(Boolean);
    if (!opciones.length) return null;
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(`combinada_sumar_${match_id}`)
            .setPlaceholder("🧩 Sumar a mi combinada…")
            .setDisabled(!habilitado)
            .addOptions(opciones.map((o) => ({ ...o, label: o.label.slice(0, 100) }))),
    );
}

/** Las filas de un partido: 1X2, marcador exacto y exchange, mercados, extras y el menú de sumar a la combinada. */
function filasPartido(partido, match_id, habilitado = true) {
    const extras = mercados.botonesExtra(partido);
    const filas = [
        filaResultado(partido, match_id, habilitado),
        filaExacto(partido, match_id, habilitado),
        filaMercados(partido, match_id, habilitado, extras),
    ];
    // ⚽ Ambos marcan y 🔀 doble oportunidad (#532): en su propia fila (2 + 3 botones) y solo si la API dio sus cuotas.
    if (extras.length) filas.push(new ActionRowBuilder().addComponents(extras.map(botonMercado(partido, match_id, habilitado))));
    // 🧩 Sumar a mi combinada: el mismo partido con la elección que se quiera (una pata por partido).
    const combinada = filaCombinada(partido, match_id, habilitado);
    if (combinada) filas.push(combinada);
    return filas;
}

/** La ficha de un partido en V2: cuotas con su probabilidad, marcador exacto, mercados y los botones debajo. */
function pantallaPartido(partido) {
    const prob = textosProbabilidad(partido);
    const abierto = directo.abiertoParaApostar(partido);
    const c = contenedor(COLOR_APUESTAS);
    c.addTextDisplayComponents(texto(`## ⚽ ${partido.home_team} vs ${partido.away_team}`));
    c.addTextDisplayComponents(texto(`-# ${fechaLarga(partido.start_time)} · ${abierto ? "cierra al empezar" : "🔒 apuestas cerradas"}`));
    c.addSeparatorComponents(separador());
    const lineas = [
        `🏠 **${partido.home_team}**: cuota \`${partido.cuota_home}\`${prob.home}`,
        `🤝 **Empate**: cuota \`${partido.cuota_draw}\`${prob.draw}`,
        `🚩 **${partido.away_team}**: cuota \`${partido.cuota_away}\`${prob.away}`,
    ];
    if (prob.margen) lineas.push(prob.margen);
    lineas.push(`🎯 **Marcador exacto**: premio fijo de \`×${marcadorExacto.PREMIO}\` lo apostado`);
    for (const b of mercados.botonesDisponibles(partido)) {
        lineas.push(`${b.etiqueta}: cuota \`${mercados.cuotaDe(partido, b.eleccion)}\``);
    }
    if (mercados.tieneDoble(partido)) lineas.push(`-# ${mercados.LEYENDA_DOBLE}`);
    c.addTextDisplayComponents(texto(lineas.join("\n")));
    c.addSeparatorComponents(separador());
    for (const fila of filasPartido(partido, partido.match_id, abierto)) c.addActionRowComponents(fila);
    return v2(c);
}

// El formulario de la cantidad. En el marcador exacto, además, los goles de cada equipo.
function modalApuesta(eleccion, match) {
    const modal = new ModalBuilder().setCustomId(`apuestas_modal_${eleccion}_${match.match_id}`).setTitle("¿Cuánto quieres apostar?");

    if (eleccion === "exacto") {
        const goles = (id, equipo) =>
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId(id)
                    .setLabel(`Goles de ${equipo}`.slice(0, 45))
                    .setStyle(TextInputStyle.Short)
                    .setMinLength(1)
                    .setMaxLength(2)
                    .setPlaceholder("0")
                    .setRequired(true),
            );
        modal.setTitle(`🎯 Marcador exacto (×${marcadorExacto.PREMIO})`);
        modal.addComponents(goles("goles_local", match.home_team), goles("goles_visitante", match.away_team));
    }
    modal.addComponents(
        ...filasImporte({
            textoEtiqueta: `Otra cantidad (${MIN_BET_AMOUNT}-${MAX_BET_AMOUNT})`,
            placeholder: "Ejemplo: 100",
        }),
    );
    return modal;
}

function textoApuestaRegistrada({ userId, match, eleccion, linea, cantidad, cuota }) {
    const saldoActual = dinero.efectivo(userId);
    const resultadoTxt = marcadorExacto.marcadorDe(eleccion)
        ? `Marcador exacto ${match.home_team} ${marcadorExacto.marcadorDe(eleccion)} ${match.away_team}`
        : mercados.textoEleccion({ eleccion, linea, home_team: match.home_team, away_team: match.away_team });
    return {
        titulo: "✅ ¡Apuesta registrada!",
        cuerpo:
            `**Partido:** ${match.home_team} vs ${match.away_team}\n` +
            `**Opción:** ${resultadoTxt}\n` +
            `**Cantidad:** \`${cantidad}\` monedas\n` +
            `**Cuota:** \`${cuota}\`\n\n` +
            `💵 **Tu efectivo:** \`${saldoActual}\` monedas\n\n` +
            "¡Suerte!",
    };
}

// El embed de una apuesta cobrada (lo usa Repetir, que sigue con el formato clásico).
function embedApuestaRegistrada(apuesta) {
    const { titulo, cuerpo } = textoApuestaRegistrada(apuesta);
    return new EmbedBuilder().setTitle(titulo).setDescription(cuerpo).setColor(0x27ae60);
}

// La confirmación de una apuesta cobrada en V2.
async function confirmarApuesta(interaction, apuesta) {
    const { titulo, cuerpo } = textoApuestaRegistrada(apuesta);
    const c = contenedor(0x27ae60);
    c.addTextDisplayComponents(texto(`## ${titulo}\n\n${cuerpo}`));
    c.addSeparatorComponents(separador());
    c.addActionRowComponents(filaTrasApostar(apuesta.userId, { deporte: apuesta.match.deporte || "laliga" }));
    await interaction.reply(v2(c));
}

module.exports = {
    pantallaPartido,
    textosProbabilidad,
    filasPartido,
    modalApuesta,
    embedApuestaRegistrada,
    confirmarApuesta,
};
