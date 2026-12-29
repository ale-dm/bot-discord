// 🏆 Rankings: 📅 Esta semana (#368), 📆 XP del mes (#996), 🗓️ Semanas (#360) y 🏦 Patrimonio neto (#401). Devuelven
// los datos que monta rankings.js; las reglas están en systems/xp, systems/clasificacionSemanal y
// systems/patrimonioNeto.
const xp = require("../../systems/xpSystem");
const guildSettings = require("../../systems/guildSettings");
const clasificacion = require("../../systems/clasificacionSemanal");
const historial = require("../../systems/clasificacion/historial");
const patrimonioNeto = require("../../systems/patrimonioNeto");
const privacidad = require("../../systems/privacidadEconomia");
const { momentoMadrid, lunesDe, sumarDias, fechaMadridAMs, aFecha } = require("../../core/zonaMadrid");
const { fmtNumero } = require("../../core/formato");
const { resultadoLista } = require("./rankingsPodio");
const { cambioEn, cambioPuesto, conCambio } = require("./rankingsCambios");
const { avisoMesParcial } = require("./vozFormato");

/** Cuándo se publica la próxima clasificación: el próximo lunes a la hora de publicación, en hora de Madrid (ms). */
function proximaPublicacion(ahora = Date.now()) {
    const { dia, hora } = momentoMadrid(ahora);
    let lunes = lunesDe(dia);
    if (!(lunes === dia && hora < clasificacion.HORA)) lunes = sumarDias(lunes, 7);
    const [a, m, d] = lunes.split("-");
    return fechaMadridAMs(`${d}/${m}/${a} ${clasificacion.HORA}:00`);
}

/** 📅 Esta semana (#1259): el top 10 por XP ganada desde el último corte, en filas, con el aviso si no hay canal. */
function datosEstaSemana(guildId, ahora = Date.now(), viewerId = null, presentes = null) {
    const cfg = guildSettings.getSettings(guildId).clasificacion;
    const lista = clasificacion.ranking(guildId, 10, presentes).filter((r) => r.xp > 0);
    const proxima = Math.floor(proximaPublicacion(ahora) / 1000);
    const items = lista.map((r) => ({
        userId: r.userId,
        valor: `+${fmtNumero(r.xp)} XP`,
        linea: `<@${r.userId}> — **+${fmtNumero(r.xp)}** XP`,
    }));
    let extra = "";
    if (viewerId && !lista.some((r) => String(r.userId) === String(viewerId))) {
        const mio = clasificacion.puestoEstaSemana(guildId, viewerId, presentes);
        if (mio) extra = `👤 Tu puesto: **#${mio.puesto}** — **+${fmtNumero(mio.xp)}** XP`;
    }
    return {
        vista: "semana",
        color: 0x3498db,
        titulo: "## 📅 Esta semana",
        items,
        vacio: "Nadie ha ganado XP desde el último corte.",
        extra,
        aviso: cfg.canal
            ? null
            : "⚠️ **Sin canal de clasificación configurado** no hay cortes: esta lista cuenta la XP desde que se instaló el bot, y no se publica nada.",
        nota: cfg.canal ? `-# ⏳ Próxima clasificación: se publica <t:${proxima}:F> (<t:${proxima}:R>).` : null,
    };
}

/** 📆 XP del mes (#996): top 10 de la XP ganada en el mes en curso, con el puesto de quien mira. */
function datosXpMes(guildId, ahora = Date.now(), viewerId = null, presentes = null, contexto = null) {
    const top = xp.getTopXpMes(guildId, 10, ahora, presentes);
    const { dia, desde } = xp.getXpMesActual(guildId, ahora);
    const desdeTexto = avisoMesParcial(dia, desde);
    const items = top.map((r, i) => {
        const cambio = cambioEn(contexto, "mes", r.userId, i + 1);
        return {
            userId: r.userId,
            valor: `+${fmtNumero(r.xp)} XP`,
            linea: conCambio(`<@${r.userId}> — **+${fmtNumero(r.xp)}** XP`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !top.some((r) => String(r.userId) === String(viewerId))) {
        const mio = xp.puestoXpMes(guildId, viewerId, ahora, presentes);
        if (mio) {
            extra = conCambio(
                `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **+${fmtNumero(mio.xp)}** XP`,
                cambioPuesto(contexto, "mes", viewerId, mio.puesto),
            );
        }
    }
    return resultadoLista({
        color: 0x9b59b6,
        titulo: `## 📆 XP del mes${desdeTexto}`,
        tituloPodio: `XP DEL MES${desdeTexto.toUpperCase()}`,
        items,
        vacio: "Nadie ha ganado XP todavía este mes.",
        extra,
    });
}

/** 🗓️ Semanas: los ganadores de las últimas 8 semanas, la más reciente primero, un bloque por semana. */
function datosSemanas(guildId) {
    const semanas = historial.ultimasSemanas(guildId, 8);
    if (!semanas.length) {
        return {
            vista: "bloques",
            color: 0xf1c40f,
            titulo: "## 🗓️ Ganadores de las últimas semanas",
            bloques: [],
            vacio: "Todavía no hay semanas guardadas: se guardan desde la próxima clasificación.",
        };
    }
    const bloques = semanas.map((s) => {
        const lineas = clasificacion.CATEGORIAS.filter((c) => s.ganadores[c.id]).map((c) => `${c.emoji} <@${s.ganadores[c.id].userId}>`);
        const fecha = aFecha(s.semana).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });
        return { titulo: `Semana del ${fecha}`, lineas: [lineas.join(" · ") || "—"] };
    });
    return { vista: "bloques", color: 0xf1c40f, titulo: "## 🗓️ Ganadores de las últimas semanas", bloques };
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
function datosPatrimonioNeto(viewerId = null, presentes = null, privado = false, contexto = null) {
    const top = patrimonioNeto.ranking(10, presentes);
    const items = top.map((f, i) => {
        const cambio = cambioEn(contexto, "patrimonio", f.userId, i + 1);
        return {
            userId: f.userId,
            valor: fmtNumero(f.total),
            linea: conCambio(`<@${f.userId}> — **${fmtNumero(f.total)}** 🪙`, cambio),
            detalle: `💵 ${fmtNumero(f.efectivo)} · 🏦 ${fmtNumero(f.banco)} · 🏪 ${fmtNumero(f.negocios)} · 💹 ${fmtNumero(f.cripto)}`,
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !top.some((f) => String(f.userId) === String(viewerId))) {
        const mio = patrimonioNeto.puesto(viewerId, presentes);
        if (mio) {
            const cambio = privacidad.oculta(viewerId) ? null : cambioPuesto(contexto, "patrimonio", viewerId, mio.puesto);
            extra = privacidad.oculta(viewerId)
                ? lineaPatrimonioOculto(mio, privado)
                : conCambio(lineaPatrimonio(mio, `👤 Tu puesto: **#${mio.puesto}**`), cambio);
        }
    }
    return resultadoLista({
        color: 0x16a085,
        titulo: "## 🏦 Patrimonio neto",
        tituloPodio: "PATRIMONIO NETO",
        items,
        vacio: privacidad.ocultos().size ? "Nadie muestra su economía todavía." : "Nadie tiene patrimonio todavía.",
        extra,
    });
}

module.exports = { proximaPublicacion, datosEstaSemana, datosXpMes, datosSemanas, datosPatrimonioNeto };
