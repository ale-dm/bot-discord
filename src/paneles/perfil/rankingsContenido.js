// Contenido de los rankings de /perfil con una sola lista (#693/#991/#996/#997/#1074): cada uno devuelve el texto
// completo (respaldo sin imagen) y el texto que acompaña al podio, con los mismos datos para que coincidan.
const xp = require("../../systems/xpSystem");
const dinero = require("../../systems/dinero");
const achievements = require("../../systems/achievementsSystem");
const rankingApuestas = require("../../systems/apuestas/ranking");
const mercado = require("../../systems/cripto/mercado");
const privacidad = require("../../systems/privacidadEconomia");
const { duracion } = require("../../systems/plexRankingSemanal");
const { fmtNumero } = require("../../core/formato");
const { MEDALLAS } = require("./basicos");
const { textoCampos } = require("./pantallaV2");
const { lineasLista, resultadoLista } = require("./rankingsPodio");
const { cambioEn, cambioPuesto, conCambio, filaPodio } = require("./rankingsCambios");

/** Texto del dato de un apostador (sin medalla ni mención). */
function textoApostador(c) {
    const signo = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;
    const acierto = c.acierto === null ? "sin partidos" : `${c.acierto.toLocaleString("es", { maximumFractionDigits: 1 })} % de acierto`;
    const racha = c.racha >= 2 ? ` · 🔥 ${c.racha} seguidas` : "";
    return `**${signo(c.beneficio)}** 🪙 · ${acierto}${racha}`;
}

/** ⚽ Apostadores (F-AP-03): beneficio en apuestas, % de acierto en partidos y mejor racha de partidos ganados seguidos. */
function contenidoRankingApuestas(viewerId = null, presentes = null, contexto = null) {
    const top = rankingApuestas.ranking({ presentes });
    const items = top.map((c, i) => {
        const cambio = cambioEn(contexto, "apuestas", c.userId, i + 1);
        return {
            userId: c.userId,
            valor: `${c.beneficio >= 0 ? "+" : ""}${c.beneficio.toLocaleString("es")}`,
            texto: conCambio(`<@${c.userId}> — ${textoApostador(c)}`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !top.some((c) => String(c.userId) === String(viewerId))) {
        const mio = rankingApuestas.posicion(viewerId, { presentes });
        if (mio) {
            const cambio = cambioPuesto(contexto, "apuestas", mio.userId, mio.puesto);
            extra = conCambio(`👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — ${textoApostador(mio)}`, cambio);
        }
    }
    return resultadoLista({
        color: 0x3498db,
        titulo: "## ⚽ Ranking de apostadores",
        tituloPodio: "APOSTADORES",
        items,
        vacio: `Nadie tiene todavía ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas.`,
        extra,
        pie: `-# Beneficio de partidos y quinielas resueltos · acierto y racha, de los partidos · mín. ${rankingApuestas.MIN_RESUELTAS} apuestas resueltas`,
    });
}

/** Un campo del ranking de voz con el puesto de quien mira al final si no sale en el top (#695). */
function campoRankingVoz(titulo, lista, viewerId, mio, { podio = false, contexto = null, clave = null } = {}) {
    const items = lista.map((v, i) => {
        const cambio = cambioEn(contexto, clave, v.userId, i + 1);
        return {
            userId: v.userId,
            valor: duracion(v.voz_segundos),
            texto: conCambio(`<@${v.userId}> — **${duracion(v.voz_segundos)}**`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    const lineas = lineasLista(items, { desde: podio ? 3 : 0 });
    const extraMio =
        mio && !lista.some((v) => String(v.userId) === String(viewerId))
            ? conCambio(
                  `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${duracion(mio.voz_segundos)}**`,
                  cambioPuesto(contexto, clave, viewerId, mio.puesto),
              )
            : "";
    const sinMas = podio && lista.length && !lineas ? "Sin más puestos." : "";
    const value = [lineas, extraMio, sinMas].filter(Boolean).join("\n");
    return { value: value || "Nadie ha pasado todavía tiempo en voz.", items };
}

/** 🎙️ Ranking de horas en voz (#695): top de este mes y de siempre, con el puesto de quien mira al final. */
function contenidoRankingVoz(guildId, viewerId = null, presentes = null, contexto = null) {
    const topMes = xp.getTopVozMes(guildId, 10, Date.now(), presentes);
    const topTotal = xp.getTopVoz(guildId, 10, presentes);
    const { dia, desde } = xp.getVozMesActual(guildId);
    const parcial = desde && desde.startsWith(dia.slice(0, 7)) && !desde.endsWith("-01");
    const tituloMes = `📅 Este mes${parcial ? ` (desde el ${desde.slice(8, 10)}/${desde.slice(5, 7)})` : ""}`;
    const miMes =
        viewerId && !topMes.some((v) => String(v.userId) === String(viewerId))
            ? xp.puestoVozMes(guildId, viewerId, Date.now(), presentes)
            : null;
    const miTotal =
        viewerId && !topTotal.some((v) => String(v.userId) === String(viewerId)) ? xp.puestoVoz(guildId, viewerId, presentes) : null;
    const campoMes = campoRankingVoz(tituloMes, topMes, viewerId, miMes, { contexto, clave: "vozMes" });
    const campoTotal = campoRankingVoz("⏱️ De siempre", topTotal, viewerId, miTotal, { contexto, clave: "vozTotal" });
    const campoMesPodio = campoRankingVoz(tituloMes, topMes, viewerId, miMes, { podio: true, contexto, clave: "vozMes" });
    const campoTotalPodio = campoRankingVoz("⏱️ De siempre", topTotal, viewerId, miTotal, { podio: true, contexto, clave: "vozTotal" });
    const bloques = [];
    if (campoMes.items.length)
        bloques.push({
            titulo: `VOZ · ${tituloMes.replace(/^📅\s*/, "").toUpperCase()}`,
            filas: campoMes.items.slice(0, 3).map(filaPodio),
        });
    if (campoTotal.items.length)
        bloques.push({
            titulo: "VOZ · DE SIEMPRE",
            filas: campoTotal.items.slice(0, 3).map(filaPodio),
        });
    return {
        color: 0x1abc9c,
        titulo: "## 🎙️ Horas en voz",
        cuerpo: textoCampos([
            { name: tituloMes, value: campoMes.value },
            { name: "⏱️ De siempre", value: campoTotal.value },
        ]),
        cuerpoPodio: textoCampos([
            { name: tituloMes, value: campoMesPodio.value },
            { name: "⏱️ De siempre", value: campoTotalPodio.value },
        ]),
        podio: bloques.length ? { bloques } : null,
        pie: "-# Tiempo en canales de voz · el mes cuenta desde el día 1 (hora de Madrid)",
    };
}

/** 🔥 Rachas (#339): las mejores rachas de siempre, con la racha actual de cada uno y el puesto de quien lo mira. */
function contenidoRankingRachas(guildId, viewerId, presentes = null, contexto = null) {
    const top = xp.getTopRachas(guildId, 10, presentes);
    const items = top.map((r, i) => {
        const actual = r.actual > 0 ? `${r.actual} ${r.actual === 1 ? "día" : "días"}` : "sin racha";
        const cambio = cambioEn(contexto, "rachas", r.userId, i + 1);
        return {
            userId: r.userId,
            valor: `${r.mejor} ${r.mejor === 1 ? "día" : "días"}`,
            texto: conCambio(`<@${r.userId}> — mejor **${r.mejor}** · actual ${actual}`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    const mio = viewerId && !top.some((r) => r.userId === viewerId) ? xp.puestoRacha(guildId, viewerId, presentes) : null;
    const extra = mio
        ? conCambio(`Tu puesto: **#${mio.puesto}** (mejor racha ${mio.mejor})`, cambioPuesto(contexto, "rachas", viewerId, mio.puesto))
        : "";
    return resultadoLista({
        color: 0xff6b35,
        titulo: "## 🔥 Ranking de rachas",
        tituloPodio: "MEJORES RACHAS",
        items,
        vacio: "Nadie tiene todavía una racha.",
        extra,
        pie: "-# Ordenado por la mejor racha de días seguidos ganando XP",
    });
}

/** 💰 Los más ricos, con el puesto de quien mira al final si no sale en el top (#693) o si oculta su economía (#997). */
function contenidoRankingRiqueza(viewerId, presentes = null, privado = false, contexto = null) {
    const top = dinero.masRicos(10, presentes, { incluirOcultos: false });
    const items = top.map((r, i) => {
        const cambio = cambioEn(contexto, "riqueza", r.userId, i + 1);
        return {
            userId: r.userId,
            valor: fmtNumero(r.total),
            texto: conCambio(
                `<@${r.userId}> — **${fmtNumero(r.total)}** 🪙 (💵 ${fmtNumero(r.efectivo)} · 🏦 ${fmtNumero(r.banco)})`,
                cambio,
            ),
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !top.some((r) => String(r.userId) === String(viewerId))) {
        const mio = dinero.puestoRico(viewerId, presentes);
        if (mio) {
            const cifras = `**${fmtNumero(mio.total)}** 🪙 (💵 ${fmtNumero(mio.efectivo)} · 🏦 ${fmtNumero(mio.banco)})`;
            if (privacidad.oculta(viewerId)) {
                extra = `👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — 🙈 oculto para los demás${privado ? ` — ${cifras}` : ""}`;
            } else {
                extra = conCambio(
                    `👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — ${cifras}`,
                    cambioPuesto(contexto, "riqueza", mio.userId, mio.puesto),
                );
            }
        }
    }
    return resultadoLista({
        color: 0xf1c40f,
        titulo: "## 💰 Los más ricos",
        tituloPodio: "LOS MÁS RICOS",
        items,
        vacio: privacidad.ocultos().size ? "Nadie muestra su economía todavía." : "No hay datos todavía.",
        extra,
        pie: "-# Efectivo + banco · Quien oculta su economía no sale en el ranking.",
    });
}

/** 🏅 Top logros, con el puesto de quien mira al final si no sale en el top (#693). */
function contenidoRankingLogros(guild, viewerId, presentes = null, contexto = null) {
    const top = achievements.getTopUsers(guild.id, 10, presentes);
    const items = top.map((u, i) => {
        const cambio = cambioEn(contexto, "logros", u.userId, i + 1);
        return {
            userId: u.userId,
            valor: `${u.completed} logros`,
            texto: conCambio(`<@${u.userId}> — **${u.completed}** completados (${u.claimed} reclamados)`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !top.some((u) => String(u.userId) === String(viewerId))) {
        const mio = achievements.getTopPosition(guild.id, viewerId, presentes);
        if (mio) {
            extra = conCambio(
                `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${mio.completed}** completados (${mio.claimed} reclamados)`,
                cambioPuesto(contexto, "logros", viewerId, mio.puesto),
            );
        }
    }
    return resultadoLista({
        color: 0xf39c12,
        titulo: "## 🏅 Top logros",
        tituloPodio: "TOP LOGROS",
        items,
        vacio: "Sin datos todavía.",
        extra,
        formatoPos: (i) => `${i + 1}.`,
    });
}

/** 📈 Quién tiene más $TTCL, con el puesto de quien mira al final si no sale en el top (#693) o si oculta su economía (#997). */
function contenidoRankingTtcl(viewerId, presentes = null, privado = false, contexto = null) {
    const top = mercado.topTenedoresTtcl(10, presentes);
    const items = top.map((t, i) => {
        const cambio = cambioEn(contexto, "ttcl", t.userId, i + 1);
        return {
            userId: t.userId,
            valor: `${t.cantidad.toFixed(2)} TTCL`,
            texto: conCambio(`<@${t.userId}> — **${t.cantidad.toFixed(2)}** TTCL`, cambio),
            ...(cambio ? { cambio } : {}),
        };
    });
    let extra = "";
    if (viewerId && !top.some((t) => String(t.userId) === String(viewerId))) {
        const mio = mercado.puestoTtcl(viewerId, presentes);
        if (mio) {
            const cifra = `**${mio.cantidad.toFixed(2)}** TTCL`;
            if (privacidad.oculta(viewerId)) {
                extra = `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — 🙈 oculto para los demás${privado ? ` — ${cifra}` : ""}`;
            } else {
                extra = conCambio(
                    `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — ${cifra}`,
                    cambioPuesto(contexto, "ttcl", viewerId, mio.puesto),
                );
            }
        }
    }
    return resultadoLista({
        color: 0x9b59b6,
        titulo: "## 📈 Quién tiene más $TTCL",
        tituloPodio: "MÁS TTCL",
        items,
        vacio: privacidad.ocultos().size ? "Nadie muestra su economía todavía." : "Nadie tiene $TTCL todavía.",
        extra,
        pie: "-# Quien oculta su economía no sale en el ranking.",
        formatoPos: (i) => `${i + 1}.`,
    });
}

module.exports = {
    MEDALLAS,
    textoApostador,
    contenidoRankingApuestas,
    campoRankingVoz,
    contenidoRankingVoz,
    contenidoRankingRachas,
    contenidoRankingRiqueza,
    contenidoRankingLogros,
    contenidoRankingTtcl,
};
