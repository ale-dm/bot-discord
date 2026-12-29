// 🛡️ La pantalla del límite de pérdidas personal (#319), dentro de 💰 Economía de /perfil: el límite que tienes, lo que llevas perdido
// en el periodo, el cambio pendiente (si subes o quitas el límite tarda 24 h) y los botones para ponerlo, cambiarlo o quitarlo.
// Las reglas están en systems/limitePerdidas; los botones dinero_limite* los atiende src/perfil/dinero.
const {
    ActionRowBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
    RadioGroupBuilder,
} = require("discord.js");
const limitePerdidas = require("../systems/limitePerdidas");
const { fmtNumero } = require("../core/formato");
const { boton, texto } = require("./v2Comun");
const { bloque, conOrigen } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { ABIERTAS } = require("./economiaSecciones");

const POR = { dia: "por día", semana: "por semana" };
const EXPLICACION =
    "Pon tú mismo un tope de lo que pierdes en el 🎰 casino, las ⚽ apuestas y los ⚔️ retos (pérdidas netas: lo perdido menos lo ganado), " +
    "por día o por semana, en hora de Madrid. Al alcanzarlo no podrás apostar hasta que empiece el periodo siguiente, " +
    "y una apuesta que lo pasaría tampoco se acepta.\n\n" +
    "**Bajarlo** vale al momento. **Subirlo o quitarlo** tarda **24 horas**, para que no lo quites en mitad de una mala racha.";

/** Qué pasa con el cambio pendiente, en una línea. */
function textoPendiente(pendiente) {
    const cuando = `<t:${Math.floor(pendiente.aplicaEn / 1000)}:R>`;
    return pendiente.limite === 0
        ? `se quitará el límite ${cuando}`
        : `pasará a **${fmtNumero(pendiente.limite)}** 🪙 ${POR[pendiente.periodo]} ${cuando}`;
}

function lineasLimite(userId, actual) {
    if (!actual) return ["Sin límite"];
    const perdidas = limitePerdidas.perdidasDelPeriodo(userId, actual.periodo);
    const lineas = [
        `**${fmtNumero(actual.limite)}** 🪙 ${POR[actual.periodo]}`,
        `Perdido ${POR[actual.periodo]}: **${fmtNumero(perdidas)}** 🪙`,
    ];
    if (actual.pendiente) lineas.push(`⏳ Cambio pendiente: ${textoPendiente(actual.pendiente)}`);
    return lineas;
}

function filaLimite(userId, actual, { origen, seccion }) {
    return new ActionRowBuilder().addComponents(
        boton(conOrigen("dinero_limite_editar", origen), "✏️ Poner o cambiar", ButtonStyle.Primary),
        boton(conOrigen("dinero_limite_quitar", origen), "🗑️ Quitar", ButtonStyle.Danger, !actual || actual.pendiente?.limite === 0),
        boton(`perfil_ecosec_${userId}_${userId}_${seccion}`, "◀ Economía", ButtonStyle.Secondary),
        boton(`perfil_limiteinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
    );
}

/**
 * La pantalla del límite. `aviso`: lo que se acaba de hacer (se ve arriba).
 * @returns {object} payload
 */
function buildLimite(userId, aviso = null, { origen = null } = {}) {
    const actual = limitePerdidas.estado(userId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const seccion = origenValido || "seguridad";
    const elementos = [bloque("🛡️ Tu límite", lineasLimite(userId, actual))];
    if (aviso) elementos.unshift(texto(aviso));
    return pantalla({
        color: 0x3498db,
        titulo: "## 🛡️ Límite de pérdidas",
        elementos,
        filas: [filaLimite(userId, actual, { origen: origenValido, seccion })],
        usuarioId: userId,
    });
}

/** El formulario: cuánto y por qué periodo (con lo que ya tiene puesto, si lo tiene). */
function modalLimite(userId, origen = null) {
    const actual = limitePerdidas.estado(userId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const cantidad = new TextInputBuilder()
        .setCustomId("limite")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(10)
        .setPlaceholder("1000");
    if (actual) cantidad.setValue(String(actual.limite));
    return new ModalBuilder()
        .setCustomId(conOrigen("dinero_modal_limite", origenValido))
        .setTitle("🛡️ Límite de pérdidas")
        .addLabelComponents(
            new LabelBuilder().setLabel("Cuántas monedas como máximo").setTextInputComponent(cantidad),
            new LabelBuilder().setLabel("Periodo").setRadioGroupComponent(
                new RadioGroupBuilder()
                    .setCustomId("periodo")
                    .setRequired(true)
                    .addOptions(
                        { label: "Por día", value: "dia", default: (actual?.periodo ?? "dia") === "dia" },
                        { label: "Por semana", value: "semana", default: actual?.periodo === "semana" },
                    ),
            ),
        );
}

/** Lo que se le dice a quien pone o cambia el límite. */
function avisoDeFijar(r, limite, periodo) {
    const cantidad = `**${fmtNumero(limite)}** 🪙 ${POR[periodo]}`;
    if (r.inmediato) return `✅ Límite de pérdidas: ${cantidad}. Ya está en marcha.`;
    return `⏳ Subir el límite a ${cantidad} tarda 24 horas: hasta <t:${Math.floor(r.aplicaEn / 1000)}:f> sigue el de ahora.`;
}

module.exports = { EXPLICACION, buildLimite, modalLimite, avisoDeFijar };
