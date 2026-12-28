// Datos de las pantallas de perfil: la ficha de nivel (👤 Perfil), el top de nivel y las recompensas de nivel.
// Devuelven los textos y campos ya listos para montar el contenedor V2 en ficha.js o rankings.js.

const xp = require("../../systems/xpSystem");
const achievements = require("../../systems/achievementsSystem");
const vitrina = require("../../systems/logros/vitrina");
const eventos = require("../../systems/eventos");
const ventajas = require("../../systems/ventajas");
const { fmtNumero } = require("../../core/formato");
const { colorByLevel, progressBar, nombreDePerfil } = require("./basicos");
const { cambioEn, cambioPuesto, conCambio } = require("./rankingsCambios");
const { estiloDeTarjeta } = require("./estiloTarjeta");
const { asegurar } = require("../../systems/miembrosPresentes");

/** ⏳ A tu ritmo: días que faltan para el siguiente nivel según la XP de los últimos 7 días (#687). */
function campoRitmo(guildId, userId) {
    const e = xp.estimacionNivel(guildId, userId);
    if (!e) return { name: "⏳ A tu ritmo", value: "Sin actividad reciente de XP", inline: true };
    const dias = e.dias === 1 ? "1 día" : `${e.dias} días`;
    return { name: "⏳ A tu ritmo", value: `≈ ${dias} (${fmtNumero(Math.round(e.ritmo))} XP/día)`, inline: true };
}

/** ⭐ La vitrina de logros que cada persona eligió para enseñar; a los demás solo lo que dejan ver (#690). */
function campoVitrina(guildId, userId, propio) {
    const lista = vitrina.visibles(guildId, userId, propio);
    if (!lista.length) return null;
    return {
        name: "⭐ Vitrina",
        value: lista
            .map((a) => `🏅 **${a.name}**`)
            .join("\n")
            .slice(0, 1024),
        inline: false,
    };
}

/** 📈 La XP de los últimos 30 días en barras, con el aviso de desde cuándo hay datos si son pocos (#685). */
function campoEvolucionXp(guildId, userId, evolucion = null) {
    const e = evolucion || xp.evolucionXp(guildId, userId);
    if (e.sinDatos) return { name: "📈 XP · últimos 30 días", value: "Todavía sin historial de XP diaria.", inline: false };
    const lineas = [`\`${e.barras}\``];
    lineas.push(e.total > 0 ? `Total **${fmtNumero(e.total)}** XP · media **${fmtNumero(e.media)}** XP/día` : "Sin XP en estos 30 días.");
    if (e.parcial) {
        lineas.push(
            `⚠️ Pocos días de datos: desde el ${e.desde.slice(8, 10)}/${e.desde.slice(5, 7)} (${e.diasConDatos} de ${e.totalDias} días).`,
        );
    }
    return { name: "📈 XP · últimos 30 días", value: lineas.join("\n"), inline: false };
}

/** 🎁 Las ventajas del bot que da el nivel (#789). */
function campoVentajas(guildId, userId) {
    const { activas, siguiente } = ventajas.resumen(guildId, userId);
    const lineas = activas.length ? activas.map((a) => `• ${a}`) : ["Todavía ninguna."];
    if (siguiente.length) lineas.push(`**En el nivel ${siguiente[0].nivel}:** ${siguiente.map((s) => s.texto).join(" · ")}`);
    return { name: "🎁 Ventajas en el bot", value: lineas.join("\n"), inline: false };
}

/** 🎙️ Voz: total histórico y del mes; si el mes empezó a contarse a mitad, dice desde qué día (#686). */
function textoVoz(guildId, userId, profile) {
    const horas = (segundos) => (segundos / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const mes = xp.getVozMes(guildId, userId);
    const desde = mes.desde || mes.dia;
    const parcial = desde.startsWith(mes.dia.slice(0, 7)) && !desde.endsWith("-01");
    const aviso = parcial ? ` (desde el ${desde.slice(8, 10)}/${desde.slice(5, 7)})` : "";
    return `${horas(profile.voz_segundos || 0)} h · ${horas(mes.segundosDelMes)} h este mes${aviso}`;
}

/** Los campos de la ficha de nivel (menos vitrina, evolución y ventajas, que se añaden después). */
function camposBasePerfil(guildId, userId, { profile, summary, nextReward, streakText, historyText, propio }) {
    const campos = [
        { name: "🏆 Ranking", value: profile.rank ? `#${profile.rank}` : "Sin puesto", inline: true },
        { name: "✨ XP total", value: `${profile.xp_total}`, inline: true },
        { name: "🎙️ Voz", value: textoVoz(guildId, userId, profile), inline: true },
        { name: "🏅 Logros", value: `${summary.completed}/${summary.total} (${summary.completionPct}%)`, inline: true },
        { name: "🔥 Racha", value: streakText, inline: true },
        {
            name: "🎯 Próxima recompensa",
            value: nextReward
                ? `LVL ${nextReward.nivel} · <@&${nextReward.roleId}>${nextReward.descripcion ? ` — ${nextReward.descripcion}` : ""}`
                : "Sin recompensa siguiente",
            inline: false,
        },
        { name: "🕒 Últimos hitos", value: historyText, inline: false },
    ];
    if (propio) campos.push(campoRitmo(guildId, userId));
    return campos;
}

/** Los datos de la ficha de 👤 Perfil: cabecera con avatar, descripción de la barra de XP y campos. */
async function datosPerfil(guild, userId, opcionesLogros = {}, propio = false) {
    const presentes = await asegurar(guild);
    const profile = xp.getProfile(guild.id, userId, presentes);
    const member = guild.members.cache.get(userId) || (await guild.members.fetch(userId).catch(() => null));
    const nombre = nombreDePerfil(member, userId);
    const avatarUrl = member?.user?.displayAvatarURL({ size: 256, extension: "png" }) || null;
    const bannerColor = member?.user?.accentColor || null;

    const rewards = xp.getRewards(guild.id);
    const nextReward = rewards.find((r) => r.nivel > profile.nivel);
    const summary = achievements.getSummary(guild.id, userId, opcionesLogros);
    const currentTitle = profile.title || { title: "SIN RANGO", emoji: "▫️" };
    const estilo = estiloDeTarjeta(guild.id, userId, profile.nivel, currentTitle.title || "");
    const xpPct = profile.xp_need > 0 ? Math.floor((profile.xp / profile.xp_need) * 100) : 0;
    const history = xp.getLevelHistory(guild.id, userId, 4);
    const historyText = history.length
        ? history.map((h) => `LVL ${h.nivel} · <t:${Math.floor(Number(h.createdAt) / 1000)}:R>`).join("\n")
        : "Sin subidas registradas aún";
    const streakText = profile.streak >= 2 ? `🔥 ${profile.streak} días (+${profile.streakBonusPct.toFixed(0)}% XP)` : "Sin racha activa";

    const vitrinaLista = vitrina.visibles(guild.id, userId, propio);
    const evolucion = xp.evolucionXp(guild.id, userId);
    const campos = camposBasePerfil(guild.id, userId, {
        profile,
        summary,
        nextReward,
        streakText,
        historyText,
        propio,
    });
    const vitrinaVisible = campoVitrina(guild.id, userId, propio);
    if (vitrinaVisible) campos.push(vitrinaVisible);
    campos.push(campoEvolucionXp(guild.id, userId, evolucion));
    campos.push(campoVentajas(guild.id, userId));

    const descripcion =
        `\`${progressBar(profile.xp, profile.xp_need)}\` **${profile.xp} / ${profile.xp_need} XP** (${xpPct}%)` +
        (eventos.lineaXp(guild.id) ? `\n${eventos.lineaXp(guild.id)}` : "");

    return {
        color: bannerColor || colorByLevel(profile.nivel),
        titulo: `## ${currentTitle.emoji || "▫️"} ${currentTitle.title || "SIN RANGO"} · Nivel ${profile.nivel}\n**${nombre}**`,
        miniatura: avatarUrl,
        descripcion,
        campos,
        nombre,
        avatarUrl,
        rango: currentTitle.title || "Sin rango",
        estilo: estilo.clave,
        profile,
        summary,
        evolucion,
        vitrinaNombres: vitrinaLista.map((a) => a.name),
    };
}

/** Una línea del top de nivel: medalla en el podio (1-3) y número en el resto. */
function lineaTopNivel(guild, r, pos, cambio = null) {
    const medal = pos <= 3 ? ["🥇", "🥈", "🥉"][pos - 1] : `\`${pos}.\``;
    const member = guild.members?.cache?.get?.(r.userId);
    const title = xp.titleForLevel(guild.id, r.nivel);
    const rankStr = title?.title ? ` ${title.emoji || ""} ${title.title}` : "";
    return conCambio(
        `${medal} **${nombreDePerfil(member, r.userId)}** · LVL ${r.nivel}${rankStr} — ${r.xp_total.toLocaleString("es")} XP`,
        cambio,
    );
}

/** Los datos del top de nivel paginado: cabecera con el icono del servidor, líneas y pie con la página. */
async function datosTop(guild, page = 0, viewerId = null, presentes = null, contexto = null) {
    const pageSize = 10;
    const rows = xp.getTop(guild.id, pageSize, page * pageSize, presentes);
    const cambios = rows.map((r, i) => cambioEn(contexto, "nivel", r.userId, page * pageSize + i + 1));
    const items = rows.map((r, i) => ({
        userId: r.userId,
        valor: `${r.xp_total.toLocaleString("es")} XP`,
        texto: conCambio(
            `**${nombreDePerfil(guild.members?.cache?.get?.(r.userId), r.userId)}** · LVL ${r.nivel} — ${r.xp_total.toLocaleString("es")} XP`,
            cambios[i],
        ),
        ...(cambios[i] ? { cambio: cambios[i] } : {}),
    }));
    let tuPuesto = "";
    if (viewerId && !rows.some((r) => String(r.userId) === String(viewerId))) {
        const mio = xp.puestoNivel(guild.id, viewerId, presentes);
        if (mio) {
            tuPuesto = conCambio(
                `👤 Tu puesto: **#${mio.puesto}** · LVL ${mio.nivel} — ${mio.xp_total.toLocaleString("es")} XP`,
                cambioPuesto(contexto, "nivel", viewerId, mio.puesto),
            );
        }
    }
    const lineas = rows.map((r, i) => lineaTopNivel(guild, r, page * pageSize + i + 1, cambios[i])).join("\n");
    const cuerpo = [lineas || "Aún no hay datos de nivel.", tuPuesto].filter(Boolean).join("\n\n");
    const resto =
        page === 0 && rows.length > 3
            ? rows
                  .slice(3)
                  .map((r, i) => lineaTopNivel(guild, r, 4 + i, cambios[i + 3]))
                  .join("\n")
            : "";
    return {
        color: 0xf1c40f,
        titulo: `## 🏆 Clasificación · ${guild.name}`,
        cuerpo,
        cuerpoPodio: page === 0 ? [resto, tuPuesto].filter(Boolean).join("\n\n") : cuerpo,
        extraTitulo: guild.name,
        podio:
            page === 0 && items.length
                ? {
                      bloques: [
                          {
                              titulo: "CLASIFICACIÓN",
                              filas: items.slice(0, 3).map((it) => ({
                                  userId: it.userId,
                                  valor: it.valor,
                                  ...(it.cambio ? { cambio: it.cambio } : {}),
                              })),
                          },
                      ],
                  }
                : null,
        pie: `-# Página ${page + 1}`,
        miniatura: guild.iconURL?.({ size: 128, extension: "png" }) || null,
    };
}

/** El campo de rangos de nivel (`xp_level_titles`) con el rango actual marcado; coincide con la escalera dibujada. */
function campoRangos(titulos, nivel, propio) {
    if (!titulos.length) return { name: "🪜 Rangos de nivel", value: "Este servidor no tiene rangos configurados." };
    let actual = null;
    for (const t of titulos) if (t.nivel <= nivel) actual = t;
    const quien = propio ? "Tu" : "Su";
    const resumen = actual
        ? `${quien} rango actual: **${actual.title || "Sin rango"}** (LVL ${nivel})`
        : `${quien} nivel actual: **LVL ${nivel}** (sin rango todavía)`;
    const lineas = titulos.map((t) => `LVL ${t.nivel} · ${t.title || "Sin rango"}${actual && t.nivel === actual.nivel ? " · ← aquí" : ""}`);
    return { name: "🪜 Rangos de nivel", value: [resumen, ...lineas].join("\n") };
}

/** Los datos de 🎭 Recompensas de nivel: rangos del servidor, roles y permisos desbloqueables. */
function datosRecompensas(guild, { nivel = 0, propio = true } = {}) {
    const rewards = xp.getRewards(guild.id);
    const titulos = xp.getTitles(guild.id);
    const rankLines = [];
    const permLines = [];
    for (const r of rewards) {
        if (r.descripcion) permLines.push(`${r.emoji || "🔓"} **LVL ${r.nivel}** · <@&${r.roleId}> — ${r.descripcion}`);
        else rankLines.push(`🎖️ **LVL ${r.nivel}** · <@&${r.roleId}>`);
    }
    const campos = [campoRangos(titulos, nivel, propio)];
    if (rankLines.length) campos.push({ name: "🏅 Roles de rango", value: rankLines.join("\n") });
    if (permLines.length) campos.push({ name: "🔑 Permisos desbloqueables", value: permLines.join("\n") });
    if (!rankLines.length && !permLines.length) campos.push({ name: "Sin recompensas", value: "No hay roles configurados aún." });
    return {
        color: 0x9b59b6,
        titulo: "## 🎭 Recompensas de niveles",
        descripcion: "Al alcanzar cada nivel el bot te otorga los roles automáticamente.",
        campos,
        titulos,
    };
}

module.exports = {
    campoRitmo,
    campoVitrina,
    campoEvolucionXp,
    campoVentajas,
    textoVoz,
    datosPerfil,
    datosTop,
    datosRecompensas,
};
