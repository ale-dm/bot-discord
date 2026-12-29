// 🎂 Pantalla de tu cumpleaños dentro de ⚙️ Mis ajustes (#427/#1072/#1261): tu fecha, los próximos cinco del
// servidor y los botones para guardarlo, cambiarlo o borrarlo. Es por servidor.
const { ActionRowBuilder, ButtonStyle } = require("discord.js");
const cumpleanos = require("../../systems/cumpleanos");
const { momentoMadrid } = require("../../core/zonaMadrid");
const { boton } = require("../v2Comun");
const { bloque, conOrigen } = require("./secciones");
const { pantalla } = require("./pantallaV2");

const COLOR = 0xe67e22;
const EXPLICACION =
    "Es por servidor: puedes guardar una fecha distinta en cada uno. Te felicitaré ese día en el canal de avisos del " +
    "servidor. El 29 de febrero se celebra el 28 en los años no bisiestos.";

/** «<@id> · 14 de octubre (hoy)» / «(mañana)» / «(en 5 días)». */
function lineaProximo(p) {
    const cuando = p.enDias === 0 ? "hoy" : p.enDias === 1 ? "mañana" : `en ${p.enDias} días`;
    return `<@${p.userId}> · ${cumpleanos.textoFecha(p.dia, p.mes)} (${cuando})`;
}

function elementoPropio(actual) {
    return bloque(
        "🎂 Tu cumpleaños",
        actual ? `**${cumpleanos.textoFecha(actual.dia, actual.mes)}**` : "todavía no lo has guardado en este servidor.",
    );
}

function bloqueProximos(guildId) {
    const lista = cumpleanos.proximos(guildId, momentoMadrid(Date.now()), 5);
    const resumen = lista.length ? lista.map(lineaProximo) : "nadie ha guardado su cumpleaños todavía.";
    return bloque("🎉 Próximos cumpleaños del servidor", resumen);
}

function filas(userId, actual, origen) {
    return [
        new ActionRowBuilder().addComponents(
            boton(
                conOrigen(`perfil_ajustes_cumplefecha_${userId}_${userId}`, origen),
                actual ? "📝 Cambiar mi cumpleaños" : "📝 Guardar mi cumpleaños",
                ButtonStyle.Primary,
            ),
            boton(
                conOrigen(`perfil_ajustes_cumpleborrar_${userId}_${userId}`, origen),
                "🗑️ Borrar mi cumpleaños",
                ButtonStyle.Secondary,
                !actual,
            ),
            boton(`perfil_cumpleinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
        ),
        new ActionRowBuilder().addComponents(
            boton(conOrigen(`perfil_ajustes_${userId}_${userId}`, origen), "⚙️ Mis ajustes", ButtonStyle.Secondary),
        ),
    ];
}

/** La pantalla de 🎂 Cumpleaños, siempre de la persona que la abre y en su servidor. */
function buildCumpleanos(guildId, userId, aviso = null, opciones = {}) {
    if (aviso && typeof aviso === "object") {
        opciones = aviso;
        aviso = opciones.aviso ?? null;
    }
    const actual = cumpleanos.de(userId, guildId);
    const origen = opciones.origen || null;
    return pantalla({
        color: COLOR,
        titulo: "## 🎂 Tu cumpleaños",
        aviso,
        elementos: [elementoPropio(actual), bloqueProximos(guildId)],
        filas: filas(userId, actual, origen),
        usuarioId: userId,
    });
}

module.exports = { COLOR, EXPLICACION, buildCumpleanos };
