// 🏆 Rankings: 📅 Esta semana (#368), 📆 XP del mes (#996), 🗓️ Semanas (#360) y 🏦 Patrimonio neto (#401). Devuelven
// los datos de texto que monta rankings.js; las reglas están en systems/xp, systems/clasificacionSemanal y
// systems/patrimonioNeto.
const xp = require("../../systems/xpSystem");
const guildSettings = require("../../systems/guildSettings");
const clasificacion = require("../../systems/clasificacionSemanal");
const historial = require("../../systems/clasificacion/historial");
const patrimonioNeto = require("../../systems/patrimonioNeto");
const privacidad = require("../../systems/privacidadEconomia");
const { momentoMadrid, lunesDe, sumarDias, fechaMadridAMs, aFecha } = require("../../core/zonaMadrid");
const { fmtNumero } = require("../../core/formato");
const { MEDALLAS } = require("./basicos");
const { textoCampos } = require("./pantallaV2");

const medalla = (i) => MEDALLAS[i] || `**${i + 1}.**`;

/** Cuándo se publica la próxima clasificación: el próximo lunes a la hora de publicación, en hora de Madrid (ms). */
function proximaPublicacion(ahora = Date.now()) {
    const { dia, hora } = momentoMadrid(ahora);
    let lunes = lunesDe(dia);
    if (!(lunes === dia && hora < clasificacion.HORA)) lunes = sumarDias(lunes, 7);
    const [a, m, d] = lunes.split("-");
    return fechaMadridAMs(`${d}/${m}/${a} ${clasificacion.HORA}:00`);
}

/** 📅 Esta semana: el top 10 por XP ganada desde el último corte, con la fecha de la próxima publicación. */
function datosEstaSemana(guildId, ahora = Date.now(), viewerId = null, presentes = null) {
    const cfg = guildSettings.getSettings(guildId).clasificacion;
    const lista = clasificacion.ranking(guildId, 10, presentes).filter((r) => r.xp > 0);
    const proxima = Math.floor(proximaPublicacion(ahora) / 1000);
    let descripcion = lista.map((r, i) => `${medalla(i)} <@${r.userId}> — **+${fmtNumero(r.xp)}** XP`).join("\n");
    if (viewerId && !lista.some((r) => String(r.userId) === String(viewerId))) {
        const mio = clasificacion.puestoEstaSemana(guildId, viewerId, presentes);
        if (mio) descripcion += `\n\n👤 Tu puesto: **#${mio.puesto}** — **+${fmtNumero(mio.xp)}** XP`;
    }
    const pie = cfg.canal
        ? `Se publica la clasificación <t:${proxima}:F> (<t:${proxima}:R>).`
        : "⚠️ Sin canal de clasificación no hay cortes: esta lista cuenta la XP desde que se instaló el bot, y no se publica nada.";
    return {
        color: 0x3498db,
        titulo: "## 📅 Esta semana",
        cuerpo: `${descripcion || "Nadie ha ganado XP desde el último corte."}\n\n**⏳ Próxima clasificación**\n${pie}`,
    };
}

/** 📆 XP del mes (#996): top 10 de la XP ganada en el mes en curso, con el puesto de quien mira. */
function datosXpMes(guildId, ahora = Date.now(), viewerId = null, presentes = null) {
    const top = xp.getTopXpMes(guildId, 10, ahora, presentes);
    const { dia, desde } = xp.getXpMesActual(guildId, ahora);
    const parcial = Boolean(desde && desde.startsWith(dia.slice(0, 7)) && !desde.endsWith("-01"));
    let descripcion = top.map((r, i) => `${medalla(i)} <@${r.userId}> — **+${fmtNumero(r.xp)}** XP`).join("\n");
    if (viewerId && !top.some((r) => String(r.userId) === String(viewerId))) {
        const mio = xp.puestoXpMes(guildId, viewerId, ahora, presentes);
        if (mio) descripcion += `\n\n👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **+${fmtNumero(mio.xp)}** XP`;
    }
    return {
        color: 0x9b59b6,
        titulo: `## 📆 XP del mes${parcial ? ` (desde el ${desde.slice(8, 10)}/${desde.slice(5, 7)})` : ""}`,
        cuerpo: descripcion || "Nadie ha ganado XP todavía este mes.",
        pie: "-# XP ganada cada día del mes · el mes cuenta desde el día 1 (hora de Madrid)",
    };
}

/** 🗓️ Semanas: los ganadores de las últimas 8 semanas, la más reciente primero. */
function datosSemanas(guildId) {
    const semanas = historial.ultimasSemanas(guildId, 8);
    if (!semanas.length) {
        return {
            color: 0xf1c40f,
            titulo: "## 🗓️ Ganadores de las últimas semanas",
            cuerpo: "Todavía no hay semanas guardadas: se guardan desde la próxima clasificación.",
        };
    }
    const campos = semanas.map((s) => {
        const lineas = clasificacion.CATEGORIAS.filter((c) => s.ganadores[c.id]).map((c) => `${c.emoji} <@${s.ganadores[c.id].userId}>`);
        const fecha = aFecha(s.semana).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });
        return { name: `Semana del ${fecha}`, value: lineas.join(" · ") || "—" };
    });
    return { color: 0xf1c40f, titulo: "## 🗓️ Ganadores de las últimas semanas", cuerpo: textoCampos(campos) };
}

function lineaPatrimonio(f, prefijo) {
    return `${prefijo} <@${f.userId}> — **${fmtNumero(f.total)}** 🪙\n   💵 ${fmtNumero(f.efectivo)} · 🏦 ${fmtNumero(f.banco)} · 🏪 ${fmtNumero(f.negocios)} · 💹 ${fmtNumero(f.cripto)}`;
}

/** Línea del puesto de quien oculta su economía: en público sin cifras; en privado, con el desglose (#997). */
function lineaPatrimonioOculto(f, privado) {
    const cabecera = `👤 Tu puesto: **#${f.puesto}** <@${f.userId}> — 🙈 oculto para los demás`;
    if (!privado) return cabecera;
    return (
        `${cabecera} — **${fmtNumero(f.total)}** 🪙\n` +
        `   💵 ${fmtNumero(f.efectivo)} · 🏦 ${fmtNumero(f.banco)} · 🏪 ${fmtNumero(f.negocios)} · 💹 ${fmtNumero(f.cripto)}`
    );
}

/** 🏦 Patrimonio neto: efectivo + banco + negocios + cripto valorada. */
function datosPatrimonioNeto(viewerId = null, presentes = null, privado = false) {
    const top = patrimonioNeto.ranking(10, presentes);
    const lineas = top.map((f, i) => lineaPatrimonio(f, medalla(i)));
    if (!lineas.length && privacidad.ocultos().size) lineas.push("Nadie muestra su economía todavía.");
    if (viewerId && !top.some((f) => String(f.userId) === String(viewerId))) {
        const mio = patrimonioNeto.puesto(viewerId, presentes);
        if (mio) {
            lineas.push(
                "",
                privacidad.oculta(viewerId)
                    ? lineaPatrimonioOculto(mio, privado)
                    : lineaPatrimonio(mio, `👤 Tu puesto: **#${mio.puesto}**`),
            );
        }
    }
    return {
        color: 0x16a085,
        titulo: "## 🏦 Patrimonio neto",
        cuerpo: lineas.join("\n") || "Nadie tiene patrimonio todavía.",
        pie: "-# Efectivo + banco + negocios (lo pagado) + cripto valorada. El dinero negro no cuenta hasta blanquearse. Quien oculta su economía no sale en el ranking.",
    };
}

module.exports = { proximaPublicacion, datosEstaSemana, datosXpMes, datosSemanas, datosPatrimonioNeto };
