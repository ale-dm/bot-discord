// 📊 Más detalles de 👤 Perfil (#684/#1262): portada con tres secciones que se abren (Progreso, Ventajas e
// Hitos y ritmo) y una pantalla por sección, sin perder ningún dato que daba antes la ficha.
const eventos = require("../../systems/eventos");
const plexTrofeos = require("../../systems/plexTrofeos");
const ventajas = require("../../systems/ventajas");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { datosPerfil } = require("./embeds");
const { camposExtraPerfil } = require("./ficha");
const { pantalla } = require("./pantallaV2");
const { filaVolverSeccion } = require("./perfilSecciones");
const { bloque, cabeceraSeccion, conOrigen, indiceSecciones } = require("./secciones");

const NOMBRES = ["✨ XP total", "🏅 Logros", "🎁 Ventajas en el bot", "🕒 Últimos hitos", "⏳ A tu ritmo", "📈 XP · últimos 30 días"];
const SECCIONES = {
    progreso: { titulo: "📈 Progreso", resumen: "Nivel, XP, logros, premios y XP de 30 días." },
    ventajas: { titulo: "🎁 Ventajas", resumen: "Ventajas activas y las del siguiente nivel." },
    hitos: { titulo: "🕒 Hitos y ritmo", resumen: "Últimos hitos, a tu ritmo y evento de XP." },
};
const ABIERTAS = Object.keys(SECCIONES);

function seccionAbierta(seccion) {
    return seccion && ABIERTAS.includes(seccion) ? seccion : null;
}

const idSeccion = (ownerId, targetId, seccion = null) =>
    seccion ? `perfil_detsec_${ownerId}_${targetId}_${seccion}` : `perfil_masdetalles_${ownerId}_${targetId}`;

function camposDetalles(datos, extraCampos) {
    const premios = extraCampos.find((c) => c.name === "🏆 Premios semanales");
    const pedidos = NOMBRES.map((nombre) => datos.campos.find((c) => c.name === nombre)).filter(Boolean);
    if (premios) pedidos.splice(2, 0, premios);
    return pedidos;
}

function camposPorNombre(datos, extraCampos, nombres) {
    const todos = [...datos.campos, ...(extraCampos || [])];
    return nombres
        .map((nombre) => todos.find((c) => c.name === nombre))
        .filter(Boolean)
        .map((c) => bloque(c.name, c.value));
}

/** Las recompensas del nivel activas y las del siguiente nivel, en dos bloques separados. */
function elementosVentajas(guildId, targetId, ventajasResumen) {
    const { activas, siguiente } = ventajasResumen || ventajas.resumen(guildId, targetId);
    const lineas = activas.length ? activas.map((a) => `• ${a}`) : ["Todavía ninguna."];
    const elementos = [bloque("🎁 Ventajas en el bot", lineas)];
    if (siguiente.length) {
        elementos.push(bloque(`✨ En el nivel ${siguiente[0].nivel}`, siguiente.map((s) => s.texto).join(" · ")));
    }
    return elementos;
}

function elementosContenido(seccion, guild, targetId, datos, extraCampos, evento) {
    if (seccion === "progreso") {
        return camposPorNombre(datos, extraCampos, ["✨ XP total", "🏅 Logros", "🏆 Premios semanales", "📈 XP · últimos 30 días"]);
    }
    if (seccion === "ventajas") return elementosVentajas(guild.id, targetId);
    const hitos = camposPorNombre(datos, extraCampos, ["🕒 Últimos hitos", "⏳ A tu ritmo"]);
    if (evento) hitos.push(bloque("✨ Evento de XP", evento));
    return hitos;
}

function elementosPortada(ownerId, targetId, origen) {
    return indiceSecciones({
        intro: "Elige qué parte quieres ver.",
        entradas: ABIERTAS.map((id) => ({ ...SECCIONES[id], id })),
        customIdDe: (entrada) => conOrigen(idSeccion(ownerId, targetId, entrada.id), origen),
    });
}

/** La pantalla 📊 Más detalles de `targetId`, vista por `ownerId`; `seccion` abre una de sus partes. */
async function buildDetalles(guild, ownerId, targetId, { origen = null, seccion = null } = {}) {
    const abierta = seccionAbierta(seccion);
    const propio = ownerId === targetId;
    const datos = await datosPerfil(guild, targetId, plexTrofeos.opcionesPerfil(guild.id, targetId, propio), propio);
    const extraCampos = camposExtraPerfil(ownerId, targetId);
    const evento = eventos.lineaXp(guild.id);
    const elementos = abierta
        ? [
              cabeceraSeccion({ titulo: SECCIONES[abierta].titulo, customId: conOrigen(idSeccion(ownerId, targetId), origen) }),
              ...elementosContenido(abierta, guild, targetId, datos, extraCampos, evento),
          ]
        : elementosPortada(ownerId, targetId, origen);
    const filas = [];
    const volver = filaVolverSeccion(ownerId, targetId, origen);
    if (volver) filas.push(volver);
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return pantalla({
        color: datos.color,
        titulo: "## 📊 Más detalles",
        elementos,
        filas,
        usuarioId: targetId,
    });
}

module.exports = { buildDetalles, camposDetalles, SECCIONES, seccionAbierta, idSeccion };
