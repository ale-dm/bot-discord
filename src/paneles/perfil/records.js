// 📊 Récords personales en 👤 Perfil (#995/#1262): mejor día de XP, mejor día en voz y mejor racha. Se entra con el
// botón 📊 Récords de 👤 Perfil (también en el perfil de otra persona) y la imagen se dibuja con el apodo del
// servidor; si falla el dibujo o la subida sale el texto completo. Con imagen no se repiten las cifras en texto.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const records = require("../../systems/xp/records");
const { nombreDePerfil } = require("./basicos");
const { obtenerMiembro } = require("./imagenBase");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { pantalla, textoCampos } = require("./pantallaV2");
const { filaVolverSeccion } = require("./perfilSecciones");
const { datosRecords, formatearXp, formatearVoz, formatearRacha, textoDesde, metaRecords } = require("./imagenRecords");

const EXPLICACION =
    "Los récords se apuntan solos: tu mejor día de XP, tu mejor día en voz y tu mejor racha. Si el historial empezó a " +
    "contarse a medias, la pantalla avisa desde cuándo cuentan.";

function camposRecords(datos) {
    return [
        { name: "📈 Mejor día de XP", value: formatearXp(datos), inline: false },
        { name: "🎙️ Mejor día en voz", value: formatearVoz(datos), inline: false },
        { name: "🔥 Mejor racha", value: formatearRacha(datos), inline: false },
    ];
}

function filaInfo(ownerId, targetId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`perfil_recordsinfo_${ownerId}_${targetId}`).setLabel("ℹ️").setStyle(ButtonStyle.Secondary),
    );
}

/** La pantalla 📊 Récords de `targetId`, vista por `ownerId`. */
async function buildRecords(guild, ownerId, targetId, { sinDibujo = false, origen = null } = {}) {
    const propio = ownerId === targetId;
    const member = await obtenerMiembro(guild, targetId);
    const nombre = member ? nombreDePerfil(member, targetId) : String(targetId);
    const registros = records.resumen(guild.id, targetId);
    const datos = datosRecords({ nombre, propio, registros });
    const vacio = !(datos.xp.valor > 0) && !(datos.voz.segundos > 0) && !(datos.racha.dias > 0);
    const mensajeVacio = vacio
        ? propio
            ? "Todavía no tienes récords: se apuntan al ganar XP, pasar tiempo en voz y mantener la racha."
            : "Todavía no hay récords en este perfil."
        : null;
    const desde = textoDesde(datos);
    const bloques = [];
    if (mensajeVacio) bloques.push(mensajeVacio);
    if (sinDibujo) {
        if (desde) bloques.push(`⚠️ ${desde}.`);
        bloques.push(textoCampos(camposRecords(datos)));
    }

    const filas = [filaInfo(ownerId, targetId)];
    const volver = filaVolverSeccion(ownerId, targetId, origen);
    if (volver) filas.push(volver);
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    const sinImagen = () => buildRecords(guild, ownerId, targetId, { sinDibujo: true, origen });
    const imagen = sinDibujo ? null : metaRecords({ guild, targetId, nombre, registros, propio, sinImagen });
    return pantalla({
        color: 0xe3bd68,
        titulo: propio ? "## 📊 Tus récords" : `## 📊 Récords de ${nombre}`,
        bloques,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

module.exports = { EXPLICACION, buildRecords, camposRecords };
