// 🔁 Lo que se ve del exchange (#533) en V2 (#1011): el libro de un partido, los formularios de ir a favor y en
// contra, las confirmaciones con lo que se gana, la comisión y lo que se arriesga, y «Mis órdenes» con el menú para
// cancelar lo no cruzado.
const {
    ActionRowBuilder,
    ButtonStyle,
    ModalBuilder,
    LabelBuilder,
    StringSelectMenuBuilder,
    TextInputBuilder,
    TextInputStyle,
} = require("discord.js");
const exchange = require("../systems/apuestas/exchange");
const mercados = require("../systems/apuestas/mercados");
const { paginaDeLista } = require("./menuPaginado");
const { fmtNumero } = require("../core/formato");
const { COLOR_EXCHANGE, boton, contenedor, fila, recortar, separador, texto, v2 } = require("./v2Comun");

const COLOR = COLOR_EXCHANGE;
const MAX_NIVELES = 5;
const ESTADO = {
    abierta: "⏳ sin cruzar",
    parcial: "🟡 en parte",
    casada: "🤝 cruzada",
    cancelada: "🚫 cancelada",
    liquidada: "✔️ liquidada",
};

const nombreEleccion = (p, e) => (e === "home" ? p.home_team : e === "away" ? p.away_team : "Empate");

function textoLibro(p) {
    const libro = exchange.libro(p.match_id);
    const casa = mercados.cuotas1X2(p);
    return exchange.ELECCIONES.map((e) => {
        const niveles = libro[e].slice(0, MAX_NIVELES).map((n) => `\`${n.cuota}\` · ${fmtNumero(n.disponible)} 🪙`);
        return `**${nombreEleccion(p, e)}** (casa ${casa[e] ?? "—"})\n${niveles.join(" | ") || "_sin órdenes_"}`;
    });
}

/** El libro de un partido, con la cuota de la casa de referencia. */
function vistaLibro(p, aviso = "") {
    const c = contenedor(COLOR);
    c.addTextDisplayComponents(texto(`## 🔁 Exchange · ${recortar(p.home_team, 60)} vs ${recortar(p.away_team, 60)}`));
    if (aviso) c.addTextDisplayComponents(texto(recortar(aviso, 300)));
    c.addSeparatorComponents(separador());
    for (const bloque of textoLibro(p)) {
        c.addTextDisplayComponents(texto(bloque));
        c.addSeparatorComponents(separador());
    }
    c.addTextDisplayComponents(
        texto(
            "**➕ A favor**: publicas tu cuota y esperas a que alguien la cruce. **🤝 En contra**: cruzas las del libro (la más " +
                `baja primero) y arriesgas lo apostado × (cuota − 1). Quien gana paga un **${exchange.COMISION_PCT} %** de su ganancia ` +
                "neta. Lo que no se cruce se devuelve al empezar el partido.",
        ),
    );
    c.addActionRowComponents(
        fila(
            boton(`exchange_publicar_${p.match_id}`, "➕ A favor", ButtonStyle.Success),
            boton(`exchange_casar_${p.match_id}`, "🤝 En contra", ButtonStyle.Primary),
            boton("exchange_mias", "📋 Mis órdenes"),
            boton(`exchange_ver_${p.match_id}`, "🔄 Actualizar"),
        ),
    );
    return v2(c);
}

const campoTexto = (id, etiqueta, ejemplo) =>
    new LabelBuilder()
        .setLabel(etiqueta)
        .setTextInputComponent(
            new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setPlaceholder(ejemplo).setRequired(true),
        );

/** El formulario de ir a favor (`publicar`) o en contra (`casar`). */
function formulario(tipo, p) {
    const contra = tipo === "casar";
    return new ModalBuilder()
        .setCustomId(`exchange_modal_${tipo}_${p.match_id}`)
        .setTitle(contra ? "🤝 Ir en contra" : "➕ Ir a favor")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel(contra ? "¿En contra de qué resultado?" : "¿A favor de qué resultado?")
                .setStringSelectMenuComponent(
                    new StringSelectMenuBuilder()
                        .setCustomId("eleccion")
                        .setRequired(true)
                        .addOptions(exchange.ELECCIONES.map((e) => ({ label: nombreEleccion(p, e).slice(0, 100), value: e }))),
                ),
            campoTexto("cuota", contra ? "Cuota máxima que aceptas" : `Tu cuota (${exchange.MIN_CUOTA} a ${exchange.MAX_CUOTA})`, "2,10"),
            campoTexto("cantidad", contra ? "Cuánto de la apuesta a favor cubres" : "Cuánto apuestas", "100"),
        );
}

const filaConfirmar = (id, etiqueta, matchId) =>
    fila(boton(id, etiqueta, ButtonStyle.Success), boton(`exchange_ver_${matchId}`, "◀ Volver al libro"));

const idConfirmar = (tipo, p, eleccion, cuota, cantidad) =>
    `exchange_ok${tipo}_${p.match_id}_${eleccion}_${Math.round(cuota * 100)}_${cantidad}`;

function pantallaConfirmar(titulo, cuerpo, id, etiqueta, matchId) {
    const c = contenedor(COLOR);
    c.addTextDisplayComponents(texto(`## ${titulo}`));
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(texto(cuerpo));
    c.addActionRowComponents(filaConfirmar(id, etiqueta, matchId));
    return v2(c);
}

/** ¿Seguro? Ir a favor: lo que cobras si gana (menos la comisión) y lo que pierdes si no. */
function confirmarPublicar(p, eleccion, cuota, cantidad) {
    const neto = Math.round(cantidad * (cuota - 1));
    const com = exchange.comision(neto);
    const cuerpo =
        `A favor de **${nombreEleccion(p, eleccion)}** @\`${cuota}\` con **${fmtNumero(cantidad)}** 🪙.\n` +
        `✅ Si gana y te cruzan entera: cobras **${fmtNumero(cantidad + neto - com)}** 🪙 (comisión de ${fmtNumero(com)}).\n` +
        `❌ Si no gana: pierdes lo cruzado. Lo que nadie cruce se devuelve al empezar el partido o al cancelarla.`;
    return pantallaConfirmar(
        "➕ ¿Publicar esta orden?",
        cuerpo,
        idConfirmar("pub", p, eleccion, cuota, cantidad),
        "➕ Publicar",
        p.match_id,
    );
}

/** ¿Seguro? Ir en contra: qué se cruzaría, el riesgo y lo que se cobra si no gana (menos la comisión). */
function confirmarCasar(p, eleccion, cuotaMax, cantidad, plan) {
    const com = exchange.comision(plan.cubierto);
    const cuerpo =
        `En contra de **${nombreEleccion(p, eleccion)}** hasta @\`${cuotaMax}\`.\n` +
        `Se cruzarían **${fmtNumero(plan.cubierto)}** de ${fmtNumero(cantidad)} 🪙 (${plan.cruces.map((c) => `${fmtNumero(c.cantidad)} @${c.cuota}`).join(", ")}).\n` +
        `💰 Arriesgas **${fmtNumero(plan.riesgo)}** 🪙.\n` +
        `✅ Si no gana: cobras **${fmtNumero(plan.riesgo + plan.cubierto - com)}** 🪙 (comisión de ${fmtNumero(com)}).\n❌ Si gana: pierdes el riesgo.`;
    return pantallaConfirmar("🤝 ¿Ir en contra?", cuerpo, idConfirmar("cas", p, eleccion, cuotaMax, cantidad), "🤝 Cruzar", p.match_id);
}

function filaCancelar(cancelables) {
    if (!cancelables.length) return null;
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("exchange_cancelar")
            .setPlaceholder("🚫 Cancelar lo no cruzado de una orden")
            .addOptions(
                paginaDeLista(cancelables).items.map((o) => ({
                    label: `#${o.id} · ${o.home_team ?? "?"} vs ${o.away_team ?? "?"}`.slice(0, 100),
                    description: `${fmtNumero(o.cantidad - o.casado - o.devuelto)} 🪙 sin cruzar @${o.cuota}`.slice(0, 100),
                    value: String(o.id),
                })),
            ),
    );
}

/** «Mis órdenes»: las publicadas (con lo cruzado) y las cruzadas en contra, y el menú para cancelar lo no cruzado. */
function vistaMias(userId, aviso = "") {
    const { ordenes, enContra } = exchange.deUsuario(userId);
    const lineaOrden = (o) =>
        `**#${o.id}** ${o.home_team ?? "?"} vs ${o.away_team ?? "?"} · a favor de ${exchange.NOMBRE[o.eleccion]} @${o.cuota} · ` +
        `${fmtNumero(o.casado)}/${fmtNumero(o.cantidad)} cruzado · ${ESTADO[o.estado]}`;
    const lineaCruce = (c) =>
        `${c.home_team ?? "?"} vs ${c.away_team ?? "?"} · en contra de ${exchange.NOMBRE[c.eleccion]} @${c.cuota} · riesgo ${fmtNumero(c.riesgo)} · ` +
        (c.estado === "abierto"
            ? "⏳ en juego"
            : c.estado === "anulado"
              ? "↩️ devuelto"
              : c.ganador_id === String(userId)
                ? `🏆 +${fmtNumero(c.pago)}`
                : "❌ perdido");

    const c = contenedor(COLOR);
    c.addTextDisplayComponents(texto("## 📋 Mis órdenes del exchange"));
    if (aviso) c.addTextDisplayComponents(texto(recortar(aviso, 300)));
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(texto(`**➕ A favor**\n${(ordenes.map(lineaOrden).join("\n") || "Ninguna.").slice(0, 1024)}`));
    const cancelables = ordenes.filter((o) => exchange.ABIERTAS.includes(o.estado));
    const filaCancelarOrdenes = filaCancelar(cancelables);
    if (filaCancelarOrdenes) c.addActionRowComponents(filaCancelarOrdenes);
    c.addSeparatorComponents(separador());
    c.addTextDisplayComponents(texto(`**🤝 En contra**\n${(enContra.map(lineaCruce).join("\n") || "Ninguna.").slice(0, 1024)}`));
    return v2(c, false);
}

module.exports = { vistaLibro, formulario, confirmarPublicar, confirmarCasar, vistaMias, idConfirmar };
