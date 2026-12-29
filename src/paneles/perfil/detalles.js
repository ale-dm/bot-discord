// 📊 Más detalles de 👤 Perfil (#684): lo que la tarjeta no enseña, sin perder ningún dato que daba la ficha:
// XP total, logros, premios semanales, ventajas, últimos hitos, «a tu ritmo» (solo en tu perfil), el total y aviso
// de la XP de 30 días y el evento de XP activo si lo hay.
const eventos = require("../../systems/eventos");
const plexTrofeos = require("../../systems/plexTrofeos");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { datosPerfil } = require("./embeds");
const { camposExtraPerfil } = require("./ficha");
const { pantalla, textoCampos } = require("./pantallaV2");
const { filaVolverSeccion } = require("./perfilSecciones");

const NOMBRES = ["✨ XP total", "🏅 Logros", "🎁 Ventajas en el bot", "🕒 Últimos hitos", "⏳ A tu ritmo", "📈 XP · últimos 30 días"];

function camposDetalles(datos, extraCampos) {
    const premios = extraCampos.find((c) => c.name === "🏆 Premios semanales");
    const pedidos = NOMBRES.map((nombre) => datos.campos.find((c) => c.name === nombre)).filter(Boolean);
    if (premios) pedidos.splice(2, 0, premios);
    return pedidos;
}

/** La pantalla 📊 Más detalles de `targetId`, vista por `ownerId`. */
async function buildDetalles(guild, ownerId, targetId, { origen = null } = {}) {
    const propio = ownerId === targetId;
    const datos = await datosPerfil(guild, targetId, plexTrofeos.opcionesPerfil(guild.id, targetId, propio), propio);
    const extraCampos = camposExtraPerfil(ownerId, targetId);
    const evento = eventos.lineaXp(guild.id);
    const bloques = [evento, textoCampos(camposDetalles(datos, extraCampos))].filter(Boolean);
    const filas = [];
    const volver = filaVolverSeccion(ownerId, targetId, origen);
    if (volver) filas.push(volver);
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return pantalla({
        color: datos.color,
        titulo: "## 📊 Más detalles",
        bloques,
        filas,
        usuarioId: targetId,
    });
}

module.exports = { buildDetalles, camposDetalles };
