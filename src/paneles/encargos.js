// 📋 La pantalla de los encargos semanales (#523), desde /perfil → 💰 Economía: los tres de la semana con su
// dificultad, premio y progreso, cuándo caducan y los botones de volver e información. Solo payloads; las reglas están en
// systems/encargos.js.
const { ActionRowBuilder, ButtonStyle } = require("discord.js");
const encargos = require("../systems/encargos");
const { fmtNumero } = require("../core/formato");
const { boton, texto } = require("./v2Comun");
const { bloque } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { ABIERTAS } = require("./economiaSecciones");

const COLOR = 0x8e44ad;
const ANCHO = 10;
const DIFICULTAD = { facil: "🟢", media: "🟡", dificil: "🔴" };
const EXPLICACION =
    "Tres retos nuevos cada lunes, con lo que haces de verdad en el servidor. La recompensa se cobra sola al completarlos. " +
    "Caducan el lunes siguiente, sin penalización.";

function barra(progreso, meta) {
    const llenos = Math.round((Math.min(progreso, meta) / meta) * ANCHO);
    return `${"█".repeat(llenos)}${"░".repeat(ANCHO - llenos)} ${fmtNumero(progreso)}/${fmtNumero(meta)}`;
}

function estado(e) {
    if (e.reclamado_en) return "✅ cobrado";
    if (e.completado_en) return "🎁 completado (se cobra solo)";
    return "⏳ en marcha";
}

function bloqueEncargo(e) {
    const titulo = `${DIFICULTAD[e.dificultad] || "•"} ${e.nombreDificultad} · ${e.texto} · **${fmtNumero(e.recompensa)}** 🪙`;
    return bloque(titulo, `${fmtNumero(e.progreso)}/${fmtNumero(e.meta)} · ${estado(e)}`);
}

/** Los encargos de esta semana de `userId`. */
function pantallaEncargos(guildId, userId, aviso = "", { origen = null } = {}) {
    const { fin, encargos: lista } = encargos.deLaSemana(guildId, userId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const seccion = origenValido || "retos";
    const elementos = [];
    if (aviso) elementos.push(texto(aviso));
    elementos.push(texto(`-# Caducan <t:${Math.floor(fin / 1000)}:R> · sin penalización.`));
    elementos.push(...lista.map(bloqueEncargo));
    const fila = new ActionRowBuilder().addComponents(
        boton(`perfil_ecosec_${userId}_${userId}_${seccion}`, "◀ Economía", ButtonStyle.Secondary),
        boton(`perfil_encargosinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary),
    );
    return pantalla({
        color: COLOR,
        titulo: "## 📋 Encargos de la semana",
        elementos,
        filas: [fila],
        usuarioId: userId,
    });
}

module.exports = { EXPLICACION, pantallaEncargos, barra };
