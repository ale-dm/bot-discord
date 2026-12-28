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

/** Texto del dato de un apostador (sin medalla ni mención). */
function textoApostador(c) {
    const signo = (n) => `${n >= 0 ? "+" : ""}${n.toLocaleString("es")}`;
    const acierto = c.acierto === null ? "sin partidos" : `${c.acierto.toLocaleString("es", { maximumFractionDigits: 1 })} % de acierto`;
    const racha = c.racha >= 2 ? ` · 🔥 ${c.racha} seguidas` : "";
    return `**${signo(c.beneficio)}** 🪙 · ${acierto}${racha}`;
}

/** ⚽ Apostadores (F-AP-03): beneficio en apuestas, % de acierto en partidos y mejor racha de partidos ganados seguidos. */
function contenidoRankingApuestas(viewerId = null, presentes = null) {
    const top = rankingApuestas.ranking({ presentes });
    const items = top.map((c) => ({
        userId: c.userId,
        valor: `${c.beneficio >= 0 ? "+" : ""}${c.beneficio.toLocaleString("es")}`,
        texto: `<@${c.userId}> — ${textoApostador(c)}`,
    }));
    let extra = "";
    if (viewerId && !top.some((c) => String(c.userId) === String(viewerId))) {
        const mio = rankingApuestas.posicion(viewerId, { presentes });
        if (mio) extra = `👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — ${textoApostador(mio)}`;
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
function campoRankingVoz(titulo, lista, viewerId, mio, { podio = false } = {}) {
    const items = lista.map((v) => ({
        userId: v.userId,
        valor: duracion(v.voz_segundos),
        texto: `<@${v.userId}> — **${duracion(v.voz_segundos)}**`,
    }));
    const lineas = lineasLista(items, { desde: podio ? 3 : 0 });
    const extraMio =
        mio && mio.puesto > lista.length ? `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${duracion(mio.voz_segundos)}**` : "";
    const sinMas = podio && lista.length && !lineas ? "Sin más puestos." : "";
    const value = [lineas, extraMio, sinMas].filter(Boolean).join("\n");
    return { value: value || "Nadie ha pasado todavía tiempo en voz.", items };
}

/** 🎙️ Ranking de horas en voz (#695): top de este mes y de siempre, con el puesto de quien mira al final. */
function contenidoRankingVoz(guildId, viewerId = null, presentes = null) {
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
    const campoMes = campoRankingVoz(tituloMes, topMes, viewerId, miMes);
    const campoTotal = campoRankingVoz("⏱️ De siempre", topTotal, viewerId, miTotal);
    const campoMesPodio = campoRankingVoz(tituloMes, topMes, viewerId, miMes, { podio: true });
    const campoTotalPodio = campoRankingVoz("⏱️ De siempre", topTotal, viewerId, miTotal, { podio: true });
    const bloques = [];
    if (campoMes.items.length)
        bloques.push({
            titulo: `VOZ · ${tituloMes.replace(/^📅\s*/, "").toUpperCase()}`,
            filas: campoMes.items.slice(0, 3).map((it) => ({ userId: it.userId, valor: it.valor })),
        });
    if (campoTotal.items.length)
        bloques.push({
            titulo: "VOZ · DE SIEMPRE",
            filas: campoTotal.items.slice(0, 3).map((it) => ({ userId: it.userId, valor: it.valor })),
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
function contenidoRankingRachas(guildId, viewerId, presentes = null) {
    const top = xp.getTopRachas(guildId, 10, presentes);
    const items = top.map((r) => {
        const actual = r.actual > 0 ? `${r.actual} ${r.actual === 1 ? "día" : "días"}` : "sin racha";
        return {
            userId: r.userId,
            valor: `${r.mejor} ${r.mejor === 1 ? "día" : "días"}`,
            texto: `<@${r.userId}> — mejor **${r.mejor}** · actual ${actual}`,
        };
    });
    const mio = viewerId && !top.some((r) => r.userId === viewerId) ? xp.puestoRacha(guildId, viewerId, presentes) : null;
    const extra = mio ? `Tu puesto: **#${mio.puesto}** (mejor racha ${mio.mejor})` : "";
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
function contenidoRankingRiqueza(viewerId, presentes = null, privado = false) {
    const top = dinero.masRicos(10, presentes, { incluirOcultos: false });
    const items = top.map((r) => ({
        userId: r.userId,
        valor: fmtNumero(r.total),
        texto: `<@${r.userId}> — **${fmtNumero(r.total)}** 🪙 (💵 ${fmtNumero(r.efectivo)} · 🏦 ${fmtNumero(r.banco)})`,
    }));
    let extra = "";
    if (viewerId && !top.some((r) => String(r.userId) === String(viewerId))) {
        const mio = dinero.puestoRico(viewerId, presentes);
        if (mio) {
            const cifras = `**${fmtNumero(mio.total)}** 🪙 (💵 ${fmtNumero(mio.efectivo)} · 🏦 ${fmtNumero(mio.banco)})`;
            if (privacidad.oculta(viewerId)) {
                extra = `👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — 🙈 oculto para los demás${privado ? ` — ${cifras}` : ""}`;
            } else {
                extra = `👤 Tu puesto: **#${mio.puesto}** <@${mio.userId}> — ${cifras}`;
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
function contenidoRankingLogros(guild, viewerId, presentes = null) {
    const top = achievements.getTopUsers(guild.id, 10, presentes);
    const items = top.map((u) => ({
        userId: u.userId,
        valor: `${u.completed} logros`,
        texto: `<@${u.userId}> — **${u.completed}** completados (${u.claimed} reclamados)`,
    }));
    let extra = "";
    if (viewerId && !top.some((u) => String(u.userId) === String(viewerId))) {
        const mio = achievements.getTopPosition(guild.id, viewerId, presentes);
        if (mio) extra = `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — **${mio.completed}** completados (${mio.claimed} reclamados)`;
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
function contenidoRankingTtcl(viewerId, presentes = null, privado = false) {
    const top = mercado.topTenedoresTtcl(10, presentes);
    const items = top.map((t) => ({
        userId: t.userId,
        valor: `${t.cantidad.toFixed(2)} TTCL`,
        texto: `<@${t.userId}> — **${t.cantidad.toFixed(2)}** TTCL`,
    }));
    let extra = "";
    if (viewerId && !top.some((t) => String(t.userId) === String(viewerId))) {
        const mio = mercado.puestoTtcl(viewerId, presentes);
        if (mio) {
            const cifra = `**${mio.cantidad.toFixed(2)}** TTCL`;
            if (privacidad.oculta(viewerId)) {
                extra = `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — 🙈 oculto para los demás${privado ? ` — ${cifra}` : ""}`;
            } else {
                extra = `👤 Tu puesto: **#${mio.puesto}** <@${viewerId}> — ${cifra}`;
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
