// 🛡️ Pase de batalla (#36/#1073): sección de /perfil en Components V2 (solo lo ves tú): resumen, niveles, misiones, top,
// topes de hoy (#331) e historial de temporadas (#300). El dibujo llegará en #1074.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const pase = require("../systems/pase/pase");
const historial = require("../systems/pase/historial");
const { ETIQUETAS, MISION_XP, BONUS_DIA_PERFECTO, RACHA_HITOS } = require("../systems/pase/constantes");
const { ajustes } = require("../systems/pase/ajustes");
const { fmtNumero } = require("../core/formato");
const { filaPestanasPerfil, filaMasPerfil } = require("./pestanasPerfil");
const { pantalla, textoCampos } = require("./perfil/pantallaV2");
const { metaCaminoPase } = require("./perfil/imagenPase");
const { metaPodio } = require("./perfil/imagenPodio");
const { bloquesPodio } = require("./perfil/rankingsPodio");

const COLOR = 0x2ecc71;
const COLOR_HISTORIAL = 0x9b59b6;
const PIE =
    "Lo que ves solo lo ves tú. Las recompensas son monedas (🪙) y objetos, no permisos de Discord; se cobran solas al subir de nivel.";

const barra = (parte, total) => {
    const llenos = Math.round(10 * Math.min(1, total ? parte / total : 0));
    return `${"█".repeat(llenos)}${"░".repeat(10 - llenos)}`;
};
const dias = (ms) => {
    const d = Math.floor(ms / (86400 * 1000));
    const h = Math.floor((ms % (86400 * 1000)) / 3600000);
    return `${d}d ${h}h`;
};

const VISTAS = [
    ["pase_vista_resumen", "🛡️ Resumen"],
    ["pase_vista_niveles", "📜 Niveles"],
    ["pase_vista_misiones", "🧩 Misiones"],
    ["pase_vista_top", "🏆 Top"],
    ["pase_vista_topes", "📊 Topes"],
    ["pase_vista_historial", "🕰️ Historial"],
];

/** Los botones de las vistas, en dos filas (Discord admite 5 por fila). */
function filasVistas(actual) {
    const boton = ([id, texto]) =>
        new ButtonBuilder()
            .setCustomId(id)
            .setLabel(texto)
            .setStyle(id.endsWith(actual) ? ButtonStyle.Primary : ButtonStyle.Secondary);
    return [
        new ActionRowBuilder().addComponents(VISTAS.slice(0, 5).map(boton)),
        new ActionRowBuilder().addComponents(VISTAS.slice(5).map(boton)),
    ];
}

/** Los campos comunes del resumen: próxima recompensa, cobrado y racha. */
function camposResumen(e) {
    const siguiente = e.nivel < pase.NIVEL_MAX ? e.recompensas[e.nivel] : null;
    const cobradas = e.recompensas.filter((r) => r.cobrada);
    return textoCampos([
        {
            name: "Próxima recompensa",
            value: siguiente ? `Nivel ${siguiente.nivel}: ${fmtNumero(siguiente.monedas)} 🪙` : "Ya están todas.",
            inline: true,
        },
        {
            name: "Cobrado",
            value: cobradas.length
                ? `${cobradas.length} ${cobradas.length === 1 ? "nivel" : "niveles"} · ${fmtNumero(cobradas.reduce((t, r) => t + r.monedas, 0))} 🪙`
                : "Nada todavía.",
            inline: true,
        },
        { name: "🔥 Racha", value: `${e.racha.dias} ${e.racha.dias === 1 ? "día" : "días"} con las tres misiones`, inline: true },
    ]);
}

/** Texto de los campos de Niveles: las recompensas de los niveles 1 a 20. */
function bloquesNiveles(e) {
    const linea = (r) =>
        `${r.cobrada ? "✅" : r.alcanzada ? "🎁" : "🔒"} **Nivel ${r.nivel}** · ${fmtNumero(r.monedas)} 🪙${r.objeto ? ` + 🎒 ${r.objeto.nombre}` : ""}`;
    return [
        "Cada nivel alcanzado se cobra solo en tu efectivo.",
        textoCampos([
            { name: "Niveles 1–10", value: e.recompensas.slice(0, 10).map(linea).join("\n") },
            { name: "Niveles 11–20", value: e.recompensas.slice(10).map(linea).join("\n") },
        ]),
    ];
}

/** La línea del día perfecto (#334) y la racha (#335) de las misiones y del resumen. */
function textoDiaPerfecto(e) {
    const hitos = RACHA_HITOS.map((h) => `${h.dias} días: +${h.xp} XP`).join(" · ");
    return (
        `${e.racha.hoyPerfecto ? "✅" : "⬜"} **Día perfecto** (las tres misiones): +${BONUS_DIA_PERFECTO} XP\n` +
        `🔥 **Racha:** ${e.racha.dias} ${e.racha.dias === 1 ? "día" : "días"} seguidos con las tres (${hitos})`
    );
}

function bloquesMisiones(e) {
    const hoy = e.misiones
        .map((m) => `${m.completada ? "✅" : "⬜"} ${m.nombre}\n\`${barra(m.progreso, m.meta)}\` ${m.progreso}/${m.meta}`)
        .join("\n\n");
    return [
        `Son 3 al día. Cada una completada da **${MISION_XP}** XP de pase.`,
        textoCampos([
            { name: "Hoy", value: hoy },
            { name: "Día perfecto", value: textoDiaPerfecto(e) },
        ]),
    ];
}

/** Tu posición en el top (#332), si no estás entre los que salen: el puesto y lo que falta para entrar. */
function textoPosicion(p, limite) {
    if (p.puesto === null) return "📍 Tu posición: sin puesto todavía (aún no tienes XP de pase esta temporada).";
    if (p.puesto <= limite) return null;
    return `📍 Tu posición: **#${p.puesto}** · ${fmtNumero(p.xp)} XP. Te faltan **${fmtNumero(p.faltan)}** XP para entrar en el top ${limite}.`;
}

function itemsTopPase(guildId, ahora) {
    return pase.top(guildId, 10, ahora).map((t) => ({
        userId: t.userId,
        valor: `nivel ${t.nivel}`,
        texto: `<@${t.userId}> · nivel **${t.nivel}** (${fmtNumero(t.xp)} XP)`,
    }));
}

function bloquesTop(guildId, userId, ahora, { conPodio = false, items = itemsTopPase(guildId, ahora) } = {}) {
    const desde = conPodio ? 3 : 0;
    const lineasTop = items
        .slice(desde)
        .map((it, i) => `${desde + i + 1}. ${it.texto}`)
        .join("\n");
    const lineas = lineasTop || (conPodio ? "" : items.length ? "" : "Todavía nadie tiene XP de pase.");
    const posicion = textoPosicion(pase.posicionDe(guildId, userId, 10, ahora), 10);
    return { bloques: [lineas, posicion].filter(Boolean), items };
}

function bloquesTopes(guildId, userId, ahora) {
    const lineas = pase.topesDeHoy(guildId, userId, ahora).map((t) => {
        const resto = t.tope - t.usado;
        return `${t.lleno ? "🔴" : "🟢"} ${ETIQUETAS[t.categoria]}: **${fmtNumero(t.usado)} / ${fmtNumero(t.tope)}** XP${t.lleno ? " · tope alcanzado" : ` · quedan ${fmtNumero(resto)}`}`;
    });
    return [
        "La XP de pase de cada categoría tiene un tope diario (se reinicia a medianoche, hora de Madrid). Las misiones y el día perfecto van aparte.",
        lineas.join("\n"),
    ];
}

function bloquesResumen(e, ahora, conImagen = false) {
    if (conImagen) {
        const xp = `${fmtNumero(e.xp)}${e.xpSiguiente ? ` / ${fmtNumero(e.xpSiguiente)}` : ""} XP del pase`;
        return [`**Nivel ${e.nivel}** · ${xp}`, camposResumen(e)];
    }
    const bar = e.xpSiguiente ? barra(e.xp - e.xpNivelActual, e.xpSiguiente - e.xpNivelActual) : "██████████";
    return [
        `Termina en ${dias(e.fin - ahora)}`,
        `**Nivel ${e.nivel}** de ${pase.NIVEL_MAX}\n\`${bar}\` ${fmtNumero(e.xp)}${e.xpSiguiente ? ` / ${fmtNumero(e.xpSiguiente)} XP` : " XP (nivel máximo)"}`,
        camposResumen(e),
    ];
}

/** Datos del camino dibujado: bloque de diez niveles que contiene el nivel actual, con su estado. */
function datosCaminoPase(e, ahora) {
    const inicio = e.nivel <= 10 ? 1 : 11;
    const niveles = Array.from({ length: 10 }, (_, i) => {
        const r = e.recompensas[inicio - 1 + i];
        const etiqueta = r ? `${fmtNumero(r.monedas)}${r.objeto ? " + objeto" : ""}` : "";
        const estado = r?.cobrada ? "cobrado" : r?.alcanzada ? "alcanzado" : "por_alcanzar";
        return { etiqueta, estado };
    });
    return {
        titulo: `TEMPORADA ${e.temporada + 1}`,
        restante: `quedan ${dias(Math.max(0, e.fin - ahora))}`,
        actual: e.nivel,
        inicio,
        niveles,
    };
}

/** El resumen de una temporada pasada (#300): quién participó, el top, el nivel más alto y lo cobrado. */
function textoTemporadaPasada(r) {
    const top = r.top
        .slice(0, 3)
        .map((t, i) => `${["🥇", "🥈", "🥉"][i]} <@${t.userId}> · nivel ${t.nivel} (${fmtNumero(t.xp)} XP)`)
        .join("\n");
    return (
        `👥 **${r.participantes}** ${r.participantes === 1 ? "participante" : "participantes"} · ${fmtNumero(r.xp_total)} XP en total · nivel más alto: **${r.nivel_max}**\n` +
        `🎁 **${r.reclamados}** ${r.reclamados === 1 ? "recompensa cobrada" : "recompensas cobradas"} (${fmtNumero(r.monedas)} 🪙)\n\n${top || "Nadie sumó XP."}`
    );
}

/** Vista Historial (#300): las temporadas ya cerradas y, con el menú, el resumen de la que elijas (por defecto, la última). */
function datosHistorial(guildId, temporada, ahora) {
    historial.cerrarPasadas(ahora); // por si una temporada acaba de cerrarse y el cron aún no la ha guardado
    const pasadas = historial.temporadasPasadas(guildId);
    if (!pasadas.length) {
        return {
            color: COLOR_HISTORIAL,
            titulo: "## 🕰️ Historial de temporadas",
            bloques: ["Todavía no ha acabado ninguna temporada."],
            menu: null,
        };
    }
    const elegida = pasadas.find((p) => p.temporada === Number(temporada)) || pasadas[0];
    const menu = new StringSelectMenuBuilder()
        .setCustomId("pase_historial_sel")
        .setPlaceholder("Otra temporada")
        .addOptions(
            pasadas.map((p) => ({
                label: `Temporada ${p.temporada + 1}`,
                value: String(p.temporada),
                default: p.temporada === elegida.temporada,
            })),
        );
    return {
        color: COLOR_HISTORIAL,
        titulo: `## 🕰️ Temporada ${elegida.temporada + 1}`,
        bloques: [textoTemporadaPasada(elegida)],
        menu: new ActionRowBuilder().addComponents(menu),
    };
}

function datosVista(guildId, userId, vista, ahora, e, temporada, { conImagen = false } = {}) {
    if (vista === "niveles") return { color: COLOR, titulo: `## 📜 Niveles · temporada ${e.temporada + 1}`, bloques: bloquesNiveles(e) };
    if (vista === "misiones") return { color: COLOR, titulo: "## 🧩 Misiones de hoy", bloques: bloquesMisiones(e) };
    if (vista === "top") {
        const items = itemsTopPase(guildId, ahora);
        const hayPodio = conImagen && items.length > 0;
        const top = bloquesTop(guildId, userId, ahora, { conPodio: hayPodio, items });
        return {
            color: COLOR,
            titulo: "## 🏆 Top del pase",
            bloques: top.bloques,
            podio: hayPodio ? bloquesPodio("TOP DEL PASE", top.items) : null,
        };
    }
    if (vista === "topes") return { color: COLOR, titulo: "## 📊 Topes de hoy", bloques: bloquesTopes(guildId, userId, ahora) };
    if (vista === "historial") return datosHistorial(guildId, temporada, ahora);
    return {
        color: COLOR,
        titulo: `## 🛡️ Pase de batalla · temporada ${e.temporada + 1}`,
        bloques: bloquesResumen(e, ahora, conImagen),
        camino: datosCaminoPase(e, ahora),
    };
}

/**
 * La pantalla de una vista: "resumen", "niveles", "misiones", "top", "topes" o "historial". `aviso`: resultado de la última acción;
 * `temporada`: la temporada pasada que se enseña en el historial.
 */
function pantallaPase(
    guildId,
    userId,
    vista = "resumen",
    { aviso = null, ahora = Date.now(), temporada = null, guild = null, sinDibujo = false } = {},
) {
    if (!ajustes(guildId).activo) {
        return pantalla({
            color: 0x95a5a6,
            bloques: ["🛡️ El pase de batalla está desactivado en este servidor."],
            usuarioId: userId,
            tituloCabecera: "Pase de batalla",
        });
    }
    const e = pase.estado(guildId, userId, ahora);
    const conImagen = !sinDibujo && (vista === "resumen" || vista === "top");
    const datos = datosVista(guildId, userId, vista, ahora, e, temporada, { conImagen });
    const sinImagen = () => pantallaPase(guildId, userId, vista, { aviso, ahora, temporada, guild, sinDibujo: true });
    let imagen = null;
    if (!sinDibujo && vista === "resumen") imagen = metaCaminoPase({ datos: datos.camino, sinImagen });
    if (!sinDibujo && vista === "top" && datos.podio) imagen = metaPodio({ guild, bloques: datos.podio, sinImagen });
    const filas = [...filasVistas(vista), ...(datos.menu ? [datos.menu] : []), filaPestanasPerfil(userId, userId, null)];
    filas.push(filaMasPerfil(userId, userId, "pase", guildId));
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        aviso,
        bloques: datos.bloques,
        pie: PIE,
        filas,
        ...(imagen ? { imagen } : { usuarioId: userId }),
    });
}

module.exports = { pantallaPase, textoTemporadaPasada };
