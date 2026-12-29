// 🛡️ Pase de batalla (#36/#1073/#1260): sección de /perfil en Components V2 (solo lo ves tú): resumen, niveles,
// misiones, top, topes de hoy (#331) e historial de temporadas (#300). Cada vista en bloques cortos; lo que pinta la
// imagen (camino, podio o cabecera) no se repite en texto y las explicaciones van tras ℹ️ (privado).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const pase = require("../systems/pase/pase");
const historial = require("../systems/pase/historial");
const { ETIQUETAS, MISION_XP, BONUS_DIA_PERFECTO, RACHA_HITOS } = require("../systems/pase/constantes");
const { ajustes } = require("../systems/pase/ajustes");
const { fmtNumero } = require("../core/formato");
const { filaPestanasPerfil, filaMasPerfil } = require("./pestanasPerfil");
const { pantalla } = require("./perfil/pantallaV2");
const { texto, recortar } = require("./v2Comun");
const { bloque } = require("./perfil/secciones");
const { metaCaminoPase } = require("./perfil/imagenPase");
const { metaPodio } = require("./perfil/imagenPodio");
const { bloquesPodio } = require("./perfil/rankingsPodio");

const COLOR = 0x2ecc71;
const COLOR_HISTORIAL = 0x9b59b6;
const PIE =
    "Lo que ves solo lo ves tú. Las recompensas son monedas (🪙) y objetos, no permisos de Discord; se cobran solas al subir de nivel.";
const TOPES_INFO =
    "La XP de pase de cada categoría tiene un tope diario (se reinicia a medianoche, hora de Madrid). Las misiones y el día perfecto van aparte.";
const EXPLICACION = PIE;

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

/** La explicación privada del ℹ️ de cada vista (la frase del pie y, en Topes, la del tope diario). */
const explicacionDe = (vista) => (vista === "topes" ? `${EXPLICACION}\n\n${TOPES_INFO}` : EXPLICACION);

/** Los botones de las vistas en dos filas (Discord admite 5 por fila), con ℹ️ al lado de Historial. */
function filasVistas(actual) {
    const boton = ([id, etiqueta]) =>
        new ButtonBuilder()
            .setCustomId(id)
            .setLabel(etiqueta)
            .setStyle(id.endsWith(actual) ? ButtonStyle.Primary : ButtonStyle.Secondary);
    const info = new ButtonBuilder().setCustomId(`pase_info_${actual}`).setLabel("ℹ️").setStyle(ButtonStyle.Secondary);
    return [
        new ActionRowBuilder().addComponents(VISTAS.slice(0, 5).map(boton)),
        new ActionRowBuilder().addComponents([...VISTAS.slice(5).map(boton), info]),
    ];
}

/** La línea de 🎁 Cobrado: niveles y monedas, o «Nada todavía.». */
function lineaCobrado(e) {
    const cobradas = e.recompensas.filter((r) => r.cobrada);
    if (!cobradas.length) return "Nada todavía.";
    const n = cobradas.length;
    return `**${n}** ${n === 1 ? "nivel" : "niveles"} · **${fmtNumero(cobradas.reduce((t, r) => t + r.monedas, 0))}** 🪙`;
}

const lineaRacha = (racha) => `**${racha.dias} ${racha.dias === 1 ? "día" : "días"}** con las tres misiones`;

/** Piezas del resumen: lo que pinta el camino (nivel, XP y próxima recompensa) solo sale sin imagen. */
function elementosResumen(e, ahora, conImagen) {
    const elementos = [];
    if (!conImagen) {
        const bar = e.xpSiguiente ? barra(e.xp - e.xpNivelActual, e.xpSiguiente - e.xpNivelActual) : "██████████";
        const siguiente = e.nivel < pase.NIVEL_MAX ? e.recompensas[e.nivel] : null;
        elementos.push(texto(`Termina en ${dias(e.fin - ahora)}`));
        elementos.push(
            texto(
                `**Nivel ${e.nivel}** de ${pase.NIVEL_MAX}\n\`${bar}\` ${fmtNumero(e.xp)}${e.xpSiguiente ? ` / ${fmtNumero(e.xpSiguiente)} XP` : " XP (nivel máximo)"}`,
            ),
        );
        elementos.push(
            bloque(
                "🎯 Próxima recompensa",
                siguiente
                    ? `Nivel ${siguiente.nivel}: ${fmtNumero(siguiente.monedas)} 🪙${siguiente.objeto ? ` + 🎒 ${recortar(siguiente.objeto.nombre, 100)}` : ""}`
                    : "Ya están todas.",
            ),
        );
    }
    elementos.push(bloque("🎁 Cobrado", lineaCobrado(e)), bloque("🔥 Racha", lineaRacha(e.racha)));
    return elementos;
}

/** Una línea por nivel con su estado (✅ cobrado, 🎁 alcanzado, 🔒 por alcanzar), monedas y objeto. */
function lineasNiveles(recompensas) {
    return recompensas.map(
        (r) =>
            `${r.cobrada ? "✅" : r.alcanzada ? "🎁" : "🔒"} Nivel ${r.nivel} · ${fmtNumero(r.monedas)} 🪙` +
            `${r.objeto ? ` + 🎒 ${recortar(r.objeto.nombre, 100)}` : ""}`,
    );
}

/** Piezas de Niveles: cada nivel alcanzado se cobra solo y los 20 niveles en dos bloques. */
function elementosNiveles(e) {
    return [
        texto("-# Cada nivel alcanzado se cobra solo en tu efectivo."),
        bloque("Niveles 1–10", lineasNiveles(e.recompensas.slice(0, 10))),
        bloque("Niveles 11–20", lineasNiveles(e.recompensas.slice(10))),
    ];
}

/** La línea del día perfecto (#334) y la racha (#335). */
function lineasDiaPerfecto(e) {
    const hitos = RACHA_HITOS.map((h) => `${h.dias} días: +${h.xp} XP`).join(" · ");
    return [
        `${e.racha.hoyPerfecto ? "✅" : "⬜"} **Día perfecto** (las tres misiones): +${BONUS_DIA_PERFECTO} XP`,
        `🔥 **Racha:** ${e.racha.dias} ${e.racha.dias === 1 ? "día" : "días"} seguidos con las tres (${hitos})`,
    ];
}

/** Piezas de Misiones: las tres de hoy con su progreso, el día perfecto y la racha. */
function elementosMisiones(e) {
    const hoy = e.misiones.map((m) => `${m.completada ? "✅" : "⬜"} ${m.nombre} — ${m.progreso}/${m.meta}`);
    return [
        texto(`-# Son 3 al día. Cada una completada da **${MISION_XP} XP** de pase.`),
        bloque("🧩 Hoy", hoy),
        bloque("🏆 Día perfecto", lineasDiaPerfecto(e)),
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

/** Piezas del top: con podio, el resto desde el 4.º; sin imagen, los diez puestos. */
function elementosTop(guildId, userId, ahora, { conPodio = false, items = itemsTopPase(guildId, ahora) } = {}) {
    const elementos = [];
    if (conPodio) {
        const resto = items.slice(3).map((it, i) => `${4 + i}. ${it.texto}`);
        if (resto.length) elementos.push(bloque("📜 Resto del top", resto));
    } else if (items.length) {
        elementos.push(
            bloque(
                "📜 Top del pase",
                items.map((it, i) => `${i + 1}. ${it.texto}`),
            ),
        );
    } else {
        elementos.push(texto("Todavía nadie tiene XP de pase."));
    }
    const posicion = textoPosicion(pase.posicionDe(guildId, userId, 10, ahora), 10);
    if (posicion) elementos.push(texto(posicion));
    return elementos;
}

/** Piezas de Topes: una línea por categoría con lo usado hoy y lo que queda. */
function elementosTopes(guildId, userId, ahora) {
    const lineas = pase.topesDeHoy(guildId, userId, ahora).map((t) => {
        const resto = t.tope - t.usado;
        return `${t.lleno ? "🔴" : "🟢"} ${ETIQUETAS[t.categoria]}: **${fmtNumero(t.usado)} / ${fmtNumero(t.tope)}** XP${t.lleno ? " · tope alcanzado" : ` · quedan ${fmtNumero(resto)}`}`;
    });
    return [bloque("📊 Topes de hoy", lineas)];
}

/** Las dos líneas del resumen de una temporada pasada (#300): participantes y recompensas cobradas. */
function lineasTemporada(r) {
    return [
        `👥 **${r.participantes}** ${r.participantes === 1 ? "participante" : "participantes"} · **${fmtNumero(r.xp_total)}** XP en total · nivel más alto: **${r.nivel_max}**`,
        `🎁 **${r.reclamados}** ${r.reclamados === 1 ? "recompensa cobrada" : "recompensas cobradas"} (**${fmtNumero(r.monedas)}** 🪙)`,
    ];
}

function lineasTopTemporada(r) {
    return r.top.slice(0, 3).map((t, i) => `${["🥇", "🥈", "🥉"][i]} <@${t.userId}> · nivel ${t.nivel} (${fmtNumero(t.xp)} XP)`);
}

/** Texto plano del resumen de una temporada pasada (se conserva exportado para reutilizarlo). */
function textoTemporadaPasada(r) {
    const top = lineasTopTemporada(r);
    return [...lineasTemporada(r), "", ...(top.length ? top : ["Nadie sumó XP."])].join("\n");
}

function elementosHistorial(r) {
    const top = lineasTopTemporada(r);
    return [
        bloque(`📜 Temporada ${r.temporada + 1}`, lineasTemporada(r)),
        bloque("🏆 Top de la temporada", top.length ? top : ["Nadie sumó XP."]),
    ];
}

/** Vista Historial (#300): las temporadas ya cerradas y, con el menú, el resumen de la que elijas (por defecto, la última). */
function datosHistorial(guildId, temporada, ahora) {
    historial.cerrarPasadas(ahora); // por si una temporada acaba de cerrarse y el cron aún no la ha guardado
    const pasadas = historial.temporadasPasadas(guildId);
    if (!pasadas.length) {
        return {
            color: COLOR_HISTORIAL,
            titulo: "## 🕰️ Historial de temporadas",
            elementos: [texto("Todavía no ha acabado ninguna temporada.")],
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
        titulo: "## 🕰️ Historial de temporadas",
        elementos: elementosHistorial(elegida),
        menu: new ActionRowBuilder().addComponents(menu),
    };
}

function datosVista(guildId, userId, vista, ahora, e, temporada, { conImagen = false } = {}) {
    if (vista === "niveles") {
        return {
            color: COLOR,
            titulo: `## 📜 Niveles · temporada ${e.temporada + 1}`,
            elementos: elementosNiveles(e),
        };
    }
    if (vista === "misiones") return { color: COLOR, titulo: "## 🧩 Misiones de hoy", elementos: elementosMisiones(e) };
    if (vista === "top") {
        const items = itemsTopPase(guildId, ahora);
        const hayPodio = conImagen && items.length > 0;
        return {
            color: COLOR,
            titulo: "## 🏆 Top del pase",
            elementos: elementosTop(guildId, userId, ahora, { conPodio: hayPodio, items }),
            podio: hayPodio ? bloquesPodio("TOP DEL PASE", items) : null,
        };
    }
    if (vista === "topes") {
        return { color: COLOR, titulo: "## 📊 Topes de hoy", elementos: elementosTopes(guildId, userId, ahora) };
    }
    if (vista === "historial") return datosHistorial(guildId, temporada, ahora);
    return {
        color: COLOR,
        titulo: `## 🛡️ Pase de batalla · temporada ${e.temporada + 1}`,
        elementos: elementosResumen(e, ahora, conImagen),
        camino: datosCaminoPase(e, ahora),
    };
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
        elementos: datos.elementos,
        filas,
        ...(imagen ? { imagen } : { usuarioId: userId }),
    });
}

module.exports = { pantallaPase, textoTemporadaPasada, EXPLICACION, explicacionDe };
