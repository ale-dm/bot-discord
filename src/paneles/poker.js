// 🃏 El mensaje de una mesa de póker (#531, dibujado en #1019): en Components V2 con la mesa dibujada (cartas
// comunitarias, bote, asientos y de quién es el turno) y los botones de jugar (o los de sentarse, repartir y
// levantarse entre manos). Con imagen no se repiten en texto las cartas ni los asientos; el resultado de la mano y
// los formularios se mantienen. Las cartas privadas de cada uno salen en un mensaje aparte. Solo construye mensajes;
// las reglas están en systems/poker/ y systems/poker/mesas.js.
const { ActionRowBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const mesas = require("../systems/poker/mesas");
const mano = require("../systems/poker/mano");
const repo = require("../repositorios/casino");
const { fmtNumero } = require("../core/formato");
const { boton, contenedor, fila, texto, v2 } = require("./v2Comun");

const COLOR = 0x0b6623;
const CALLE = { preflop: "Antes del flop", flop: "Flop", turn: "Turn", river: "River" };

const cartas = (lista) => lista.map((c) => `\`${c.texto}\``).join(" ");

function lineasMano(m) {
    return m.jugadores
        .map((j, i) => {
            const marcas = `${i === m.turno ? "▶️ " : ""}${i === m.boton ? "🔘 " : ""}`;
            const estado = j.retirado ? " · 🏳️ se retira" : j.allIn ? " · 🔥 all-in" : "";
            const apuesta = j.apostadoCalle ? ` · apuesta ${fmtNumero(j.apostadoCalle)}` : "";
            return `${marcas}<@${j.userId}> · ${fmtNumero(j.fichas)} fichas${apuesta}${estado}`;
        })
        .join("\n");
}

function lineasMesa(mesaId) {
    const lista = mesas.asientos(mesaId);
    return (
        lista.map((a) => `<@${a.userId}> · ${fmtNumero(a.fichas)} fichas${a.fuera ? " · 💤 sentado fuera" : ""}`).join("\n") ||
        "Nadie sentado."
    );
}

function descripcionMano(m) {
    const a = mano.acciones(m);
    return (
        `**${CALLE[m.calle]}** · 💰 Bote **${fmtNumero(mano.bote(m))}**\n🂠 ${m.mesa.length ? cartas(m.mesa) : "—"}\n\n${lineasMano(m)}` +
        (a ? `\n\nTurno de <@${a.userId}> (45 segundos).` : "")
    );
}

function descripcionMesa(mesa, conImagen) {
    if (mesa.estado === "cerrada") return "🔒 Mesa cerrada: se han devuelto las fichas.";
    const base =
        `Siéntate con de ${fmtNumero(mesas.COMPRA_MIN)} a ${fmtNumero(mesas.COMPRA_MAX)} fichas (con efectivo). ` +
        `Hacen falta ${mesas.MIN_JUGADORES}; caben ${mesas.MAX_JUGADORES}. Al levantarte cobras tus fichas.`;
    return conImagen ? base : `${base}\n\n${lineasMesa(mesa.id)}`;
}

function filaAcciones(mesa, m) {
    const a = mano.acciones(m);
    if (!a) return null;
    const igualar = a.pasar ? "✋ Pasar" : `📞 Igualar ${fmtNumero(a.igualar)}`;
    return fila(
        boton(`poker_retirarse_${mesa.id}`, "🏳️ Retirarse", ButtonStyle.Danger),
        boton(`poker_igualar_${mesa.id}`, igualar, ButtonStyle.Primary),
        boton(`poker_subir_${mesa.id}`, "⬆️ Subir", ButtonStyle.Success, !a.puedeSubir || a.subirMin >= a.subirMax),
        boton(`poker_allin_${mesa.id}`, "🔥 All-in", ButtonStyle.Danger),
    );
}

const filaEntreManos = (mesa) =>
    fila(
        boton(`poker_sentarse_${mesa.id}`, "🪑 Sentarse", ButtonStyle.Success),
        boton(`poker_empezar_${mesa.id}`, "▶️ Repartir", ButtonStyle.Primary),
        boton(`poker_volver_${mesa.id}`, "🔙 Volver a jugar"),
        boton(`poker_levantarse_${mesa.id}`, "🚪 Levantarse", ButtonStyle.Danger),
    );

/** El mensaje de la mesa: con una mano en juego (`m`) o entre manos, con su escena dibujada si `conImagen`. */
function mensajeMesa(mesa, m = null, opciones = {}) {
    const op = typeof opciones === "string" ? { aviso: opciones } : opciones || {};
    const { conImagen = false, aviso = "" } = op;
    const panel = contenedor(COLOR);
    panel.addTextDisplayComponents(texto(`## 🃏 Mesa de póker #${mesa.id} · ciegas ${mesas.CIEGAS.sb}/${mesas.CIEGAS.bb}`));
    if (m && !m.fin) {
        if (!conImagen) panel.addTextDisplayComponents(texto(descripcionMano(m)));
        const acciones = filaAcciones(mesa, m);
        if (acciones) panel.addActionRowComponents(acciones);
        panel.addActionRowComponents(fila(boton(`poker_cartas_${mesa.id}`, "🃏 Mis cartas")));
        return v2(panel);
    }
    const cerrada = mesa.estado === "cerrada";
    if (m && m.fin) {
        panel.addTextDisplayComponents(texto(aviso || textoResultado(m, { conImagen })));
        if (!cerrada) panel.addTextDisplayComponents(texto(descripcionMesa(mesa, conImagen)));
    } else {
        if (aviso) panel.addTextDisplayComponents(texto(aviso));
        panel.addTextDisplayComponents(texto(descripcionMesa(mesa, conImagen)));
    }
    if (!cerrada) panel.addActionRowComponents(filaEntreManos(mesa));
    return v2(panel);
}

/** El resumen de una mano terminada: quién gana y, si hubo showdown, las manos. Con imagen no repite la mesa. */
function textoResultado(m, opciones = {}) {
    const { conImagen = false } = opciones;
    const ganan = [...m.resultado.pagos].filter(([, x]) => x > 0).map(([u, x]) => `<@${u}> gana **${fmtNumero(x)}**`);
    if (!m.resultado.showdown) return `🃏 ${ganan.join(" · ")} (sin enseñar cartas).`;
    const manos = [...m.resultado.manos].map(([u, h]) => {
        const j = m.jugadores.find((x) => x.userId === u);
        return `<@${u}> ${cartas(j.cartas)} · ${h.nombre}`;
    });
    return `${conImagen ? "" : `🃏 Mesa: ${cartas(m.mesa)}\n`}${manos.join("\n")}\n${ganan.join(" · ")}`;
}

/** La vista normalizada para la escena pública; nunca lleva las cartas privadas de los jugadores. */
function vistaMesa(mesa, m = null) {
    const lista = mesas.asientos(mesa.id);
    const enMano = new Map((m?.jugadores || []).map((j) => [String(j.userId), j]));
    const ganadores = new Set();
    if (m?.fin && m.resultado?.pagos) for (const [u, x] of m.resultado.pagos) if (x > 0) ganadores.add(String(u));
    const turnoId = m && !m.fin ? m.jugadores[m.turno]?.userId : null;
    const nombres = repo.nombresDe(lista.map((a) => a.userId));
    const asientos = lista.slice(0, mesas.MAX_JUGADORES).map((a) => {
        const j = enMano.get(String(a.userId));
        return {
            nombre: nombres.get(String(a.userId)) || String(a.userId),
            fichas: j ? j.fichas : a.fichas,
            enMano: Boolean(j),
            turno: turnoId !== null && String(turnoId) === String(a.userId),
            retirado: Boolean(j?.retirado),
            allIn: Boolean(j?.allIn),
            ganador: ganadores.has(String(a.userId)),
            fuera: Boolean(a.fuera),
        };
    });
    const fase = m ? (m.fin ? "final" : "mano") : mesa.estado === "cerrada" ? "cerrada" : "esperando";
    return {
        mesa: mesa.id,
        fase,
        bote: m ? mano.bote(m) : 0,
        cartas: m ? m.mesa.map((c) => ({ rango: c.rango, palo: c.palo, texto: c.texto })) : [],
        ciegas: { sb: mesas.CIEGAS.sb, bb: mesas.CIEGAS.bb },
        asientos,
    };
}

/** La vista privada de las cartas de un jugador (solo la ve su dueño). */
function vistaPrivada(mesaId, lista) {
    return {
        mesa: mesaId,
        cartas: (Array.isArray(lista) ? lista : []).map((c) => ({ rango: c.rango, palo: c.palo, texto: c.texto })),
    };
}

/** El mensaje privado de las cartas de un jugador. Sin imagen, las escribe en texto. */
function mensajeCartas(mesaId, lista, opciones = {}) {
    const { conImagen = false } = opciones;
    const panel = contenedor(COLOR);
    panel.addTextDisplayComponents(texto(`## 🃏 Tus cartas · mesa #${mesaId}`));
    panel.addTextDisplayComponents(texto(conImagen ? "Solo tú ves esta mano." : `Tus cartas: ${cartas(lista || [])}`));
    return v2(panel, true);
}

const campo = (id, etiqueta, valor) =>
    new ActionRowBuilder().addComponents(
        new TextInputBuilder()
            .setCustomId(id)
            .setLabel(etiqueta)
            .setStyle(TextInputStyle.Short)
            .setMaxLength(7)
            .setRequired(true)
            .setValue(valor),
    );

function modalAbrirMesa() {
    const miles = (n) => n.toLocaleString("es-ES", { useGrouping: "always" });
    return new ModalBuilder()
        .setCustomId("poker_modal_abrir")
        .setTitle("🃏 Abrir mesa de póker")
        .addComponents(campo("compra", `Fichas (${miles(mesas.COMPRA_MIN)} a ${miles(mesas.COMPRA_MAX)})`, String(mesas.COMPRA_MIN * 2)));
}

function modalSentarse(mesaId) {
    return new ModalBuilder()
        .setCustomId(`poker_modal_sentarse_${mesaId}`)
        .setTitle("🪑 Sentarse a la mesa")
        .addComponents(
            campo("compra", `Fichas (${fmtNumero(mesas.COMPRA_MIN)} a ${fmtNumero(mesas.COMPRA_MAX)})`, String(mesas.COMPRA_MIN * 2)),
        );
}

function modalSubir(mesaId, a) {
    return new ModalBuilder()
        .setCustomId(`poker_modal_subir_${mesaId}`)
        .setTitle("⬆️ Subir")
        .addComponents(campo("total", `Subir hasta un total de (${a.subirMin} a ${a.subirMax})`, String(a.subirMin)));
}

module.exports = {
    mensajeMesa,
    mensajeCartas,
    vistaMesa,
    vistaPrivada,
    textoResultado,
    modalAbrirMesa,
    modalSentarse,
    modalSubir,
    cartas,
};
