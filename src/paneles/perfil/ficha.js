// Pestañas 👤 Perfil, 🍿 Plex y 🎭 Recompensas: lo que se ve de cada persona (ficha, idiomas, lo que le falta poco).

const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const xp = require("../../systems/xpSystem");
const dinero = require("../../systems/dinero");
const privacidad = require("../../systems/privacidadEconomia");
const premiosSemanales = require("../../systems/clasificacion/historial");
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const plexResumen = require("../../systems/plexResumen");
const presentaciones = require("../../systems/presentaciones");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { datosPerfil, datosRecompensas } = require("./embeds");
const { datosDibujoTarjeta } = require("./estiloTarjeta");
const { pantalla, textoCampos } = require("./pantallaV2");
const { elementosPerfil, seccionAbierta, filaVolverSeccion } = require("./perfilSecciones");
const { texto: textoV2, recortarLineas } = require("../v2Comun");
const { bloque, conOrigen } = require("./secciones");
const { marcarMeta } = require("./imagenBase");
const { metaPlex } = require("./imagenPlex");
const { metaRecompensas } = require("./imagenRecompensas");

/** Los campos que no van en la tarjeta: dinero (si se puede ver), premios semanales y presentación. */
function camposExtraPerfil(ownerId, targetId) {
    const extra = [];
    const puedeVer = privacidad.puedeVer(ownerId, targetId);
    // 🙈 Quien oculta su economía (#377) no enseña su dinero a los demás.
    if (puedeVer) {
        const c = dinero.cuenta(targetId);
        extra.push({
            name: "💰 Dinero",
            value: `💵 ${c.efectivo.toLocaleString("es")} · 🏦 ${c.banco.toLocaleString("es")}`,
            inline: true,
        });
    }
    // 🏆 Los premios de la clasificación semanal que ha ganado (#355); con la economía oculta no se delata nada.
    const premios = puedeVer ? premiosSemanales.premiosDe(targetId) : { total: 0, ultimo: null };
    if (premios.total > 0) {
        extra.push({
            name: "🏆 Premios semanales",
            value: `**${premios.total}** (último: <t:${Math.floor(new Date(premios.ultimo).getTime() / 1000)}:D>)`,
            inline: true,
        });
    }
    // 💬 La presentación que cada uno escribe con /presentacion (#430).
    const presentacion = presentaciones.obtener(targetId);
    if (presentacion) extra.push({ name: "💬 Presentación", value: presentaciones.escapar(presentacion), inline: false });
    return extra;
}

function filasPerfil(guild, ownerId, targetId, propio) {
    const filas = [filaPestanasPerfil(ownerId, targetId, "perfil")];
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return filas;
}

function datosSobreMi(ownerId, targetId) {
    const puedeVer = privacidad.puedeVer(ownerId, targetId);
    return {
        cuenta: puedeVer ? dinero.cuenta(targetId) : null,
        premios: puedeVer ? premiosSemanales.premiosDe(targetId) : null,
        presentacion: presentaciones.obtener(targetId),
    };
}

function plexVisible(guild, ownerId, targetId, propio) {
    if (!plexLinks.getLinkByDiscordId(guild.id, targetId)) return false;
    return propio || !plexTrofeos.oculto(guild.id, targetId);
}

function metaTarjeta(guild, ownerId, targetId, datos, aviso, seccion) {
    return {
        tipo: "tarjeta",
        usuarioId: targetId,
        dibujo: datosDibujoTarjeta(datos, datos.estilo),
        sinImagen: () => buildPerfil(guild, ownerId, targetId, aviso, { seccion }),
    };
}

/** 👤 Perfil: la tarjeta dibujada con la gráfica de XP (#684). Sin `tarjeta`, el texto completo de respaldo. */
async function buildPerfil(guild, ownerId, targetId, aviso = null, opciones = {}) {
    const propio = ownerId === targetId;
    const seccion = seccionAbierta(opciones.seccion);
    const datos = await datosPerfil(guild, targetId, plexTrofeos.opcionesPerfil(guild.id, targetId, propio), propio);
    const extraCampos = camposExtraPerfil(ownerId, targetId);
    const sobreMi = datosSobreMi(ownerId, targetId);
    const elementos = elementosPerfil({
        viewerId: ownerId,
        targetId,
        propio,
        aviso,
        seccion,
        sinDibujo: !opciones.tarjeta,
        datos,
        extraCampos,
        nextReward: datos.nextReward,
        vozMes: datos.vozMes,
        cuenta: sobreMi.cuenta,
        premios: sobreMi.premios,
        presentacion: sobreMi.presentacion,
        plexVisible: plexVisible(guild, ownerId, targetId, propio),
    });
    const filas = filasPerfil(guild, ownerId, targetId, propio);
    const payload = pantalla({ color: datos.color, elementos, filas });
    if (!opciones.tarjeta) return payload;
    return marcarMeta(payload, metaTarjeta(guild, ownerId, targetId, datos, aviso, seccion));
}

/** "🇬🇧 Inglés **55 %** (📝 VOSE 40 % · 🎧 sin subtítulos 10 %)": una línea por idioma del audio. */
function lineasIdiomas({ total, pendientes, lista }) {
    const SUBS = { es: "subtítulos en castellano", en: "subtítulos en inglés", no: "sin subtítulos" };
    const lineas = lista.map((x) => {
        let detalle = "";
        if (x.audio === "en") {
            const partes = [];
            if (x.subs.es) partes.push(`📝 VOSE ${x.subs.es} %`);
            if (x.subs.no) partes.push(`🎧 sin subtítulos ${x.subs.no} %`);
            detalle = partes.length ? ` (${partes.join(" · ")})` : "";
        } else if (x.audio === "ja") {
            const partes = ["es", "en", "no"].filter((s) => x.subs[s]).map((s) => `${SUBS[s]} ${x.subs[s]} %`);
            detalle = partes.length ? ` (${partes.join(" · ")})` : "";
        }
        return `${x.emoji} ${x.nombre} **${x.pct} %**${detalle}`;
    });
    if (!total) lineas.push("Todavía sin datos de idioma.");
    if (pendientes) lineas.push(`⏳ ${pendientes.toLocaleString("es")} reproducciones por revisar (se revisan poco a poco)`);
    return lineas.join("\n");
}

/** El detalle de los idiomas que la imagen no pinta (VOSE, sin subtítulos y pendientes), en letra pequeña. */
function detalleIdiomas({ total, pendientes, lista }) {
    const SUBS = { es: "subtítulos en castellano", en: "subtítulos en inglés", no: "sin subtítulos" };
    const lineas = [];
    for (const x of lista || []) {
        let detalle = "";
        if (x.audio === "en") {
            const partes = [];
            if (x.subs.es) partes.push(`📝 VOSE ${x.subs.es} %`);
            if (x.subs.no) partes.push(`🎧 sin subtítulos ${x.subs.no} %`);
            detalle = partes.join(" · ");
        } else if (x.audio === "ja") {
            detalle = ["es", "en", "no"]
                .filter((s) => x.subs[s])
                .map((s) => `${SUBS[s]} ${x.subs[s]} %`)
                .join(" · ");
        }
        if (detalle) lineas.push(`${x.emoji} ${x.nombre}: ${detalle}`);
    }
    if (pendientes) lineas.push(`⏳ ${pendientes.toLocaleString("es")} reproducciones por revisar (se revisan poco a poco)`);
    return lineas.join("\n");
}

/** "Lo que te falta poco": series a medias y logros de Plex casi conseguidos. */
function lineasCasi(r) {
    const lineas = r.aMedias.map((s) => {
        const modo = s.modo ? plexIdiomas.MODOS[s.modo] : null;
        const version = modo ? ` ${modo.emoji} ${modo.texto}` : "";
        return `${s.anime ? "🎌" : "📺"} ${plexResumen.textoFalta(s.faltan, ["episodio", "episodios"])} para terminar *${s.titulo}*${version} (${s.vistos}/${s.total})`;
    });
    for (const a of r.casi) {
        const progreso = Math.floor(a.progreso);
        lineas.push(
            `${a.emoji || "🏅"} ${plexResumen.textoFalta(a.objetivo - progreso, a.unidad)} para **${a.nombre}** (${progreso}/${a.objetivo})`,
        );
    }
    return lineas.length ? lineas.join("\n") : "Nada a medias ahora mismo.";
}

const recortar = (texto) => (texto.length > 1024 ? `${texto.slice(0, 1021)}…` : texto);

function bloquesPlex(r, targetId) {
    const s = r.stats;
    const rol = r.siguienteRol ? ` · el rol <@&${r.siguienteRol.roleId}> a los ${r.siguienteRol.umbral}` : "";
    return [
        `<@${targetId}> · cuenta de Plex **${r.plexUsername || "?"}**`,
        textoCampos([
            {
                name: "⏱️ Visto",
                value: `**${s.horas.toLocaleString("es")} h** · ${s.peliculas.toLocaleString("es")} películas · ${s.episodios.toLocaleString("es")} episodios de ${s.series.toLocaleString("es")} series`,
                inline: false,
            },
            {
                name: "📺 Series terminadas",
                value: `**${r.terminadas}**${r.animeTerminadas ? ` (🎌 ${r.animeTerminadas} de anime)` : ""}`,
                inline: true,
            },
            { name: "🏅 Logros de Plex", value: `**${r.logros.completados}**/${r.logros.total}`, inline: true },
            { name: "🎰 Gordos del Plex", value: `**${r.gordos}**${rol}`, inline: true },
            {
                name: "🔥 Récords",
                value: `${s.maratonHoras} h en un día · ${s.atracon} episodios de una serie en un día · ${s.noches} noches de madrugada`,
                inline: false,
            },
            { name: "🗣️ Idiomas", value: recortar(lineasIdiomas(r.idiomas)), inline: false },
            { name: "🎯 Te falta poco", value: recortar(lineasCasi(r)), inline: false },
        ]),
    ];
}

/** Piezas de 🍿 Plex con imagen: cuenta, series y logros, récords, lo que falta poco y el detalle de idiomas. */
function elementosPlex(r, targetId) {
    const s = r.stats;
    const rol = r.siguienteRol ? ` · el rol <@&${r.siguienteRol.roleId}> a los ${r.siguienteRol.umbral}` : "";
    const series =
        `Series terminadas: **${r.terminadas}**${r.animeTerminadas ? ` (🎌 ${r.animeTerminadas} de anime)` : ""}` +
        ` · logros: **${r.logros.completados}**/${r.logros.total} · Gordos: **${r.gordos}**${rol}`;
    const records = `${s.maratonHoras} h en un día · ${s.atracon} episodios de una serie en un día · ${s.noches} noches de madrugada`;
    const elementos = [
        textoV2(`-# <@${targetId}> · cuenta de Plex **${r.plexUsername || "?"}**`),
        bloque("📺 Series y logros", series),
        bloque("🔥 Récords", records),
        bloque("🎯 Te falta poco", recortar(lineasCasi(r))),
    ];
    const detalle = recortar(detalleIdiomas(r.idiomas), 1024);
    if (detalle)
        elementos.push(
            textoV2(
                detalle
                    .split("\n")
                    .map((linea) => `-# ${linea}`)
                    .join("\n"),
            ),
        );
    return elementos;
}

/** 🍿 Plex: horas, series terminadas, idiomas, 🎰 Gordos y lo que le falta poco. Se entra desde 👤 Perfil. */
function buildPlex(guild, ownerId, targetId, { sinDibujo = false, origen = null } = {}) {
    const propio = ownerId === targetId;
    const filas = [];
    const r = !propio && plexTrofeos.oculto(guild.id, targetId) ? "oculto" : plexResumen.resumen(guild.id, targetId);
    const bloques = [];
    const elementos = [];
    let imagen = null;
    if (r === "oculto") {
        bloques.push(`<@${targetId}> ha ocultado sus logros de Plex. 🙈`);
    } else if (!r) {
        bloques.push(
            `${propio ? "No tienes" : `<@${targetId}> no tiene`} la cuenta de Plex vinculada. La vincula un admin en /paneladmin → Plex.`,
        );
    } else {
        if (sinDibujo) bloques.push(...bloquesPlex(r, targetId));
        else elementos.push(...elementosPlex(r, targetId));
        filas.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(conOrigen(`perfil_logros_${ownerId}_${targetId}_0_0_cat-plex`, origen))
                    .setLabel("🏅 Logros de Plex")
                    .setStyle(ButtonStyle.Secondary),
            ),
        );
        const slides = r.stats;
        const datos = {
            horas: slides.horas,
            peliculas: slides.peliculas,
            series: slides.series,
            idiomas: (r.idiomas?.lista || []).map((x) => ({ audio: x.audio, nombre: x.nombre, pct: x.pct })),
        };
        const sinImagen = () => buildPlex(guild, ownerId, targetId, { sinDibujo: true, origen });
        if (!sinDibujo) imagen = metaPlex({ guild, targetId, datos, propio, sinImagen });
    }
    const volver = filaVolverSeccion(ownerId, targetId, origen);
    if (volver) filas.push(volver);
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return pantalla({
        color: 0xe5a00d,
        titulo: propio ? "## 🍿 Tu Plex" : "## 🍿 Plex",
        bloques,
        elementos,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

/** Los roles y permisos de las recompensas, bajo un solo bloque, sin la escalera que pinta la imagen. */
function resumenRecompensas(campos) {
    const roles = campos.find((c) => c.name === "🏅 Roles de rango");
    const permisos = campos.find((c) => c.name === "🔑 Permisos desbloqueables");
    const sin = campos.find((c) => c.name === "Sin recompensas");
    const lineas = [];
    if (roles) lineas.push(...String(roles.value).split("\n"));
    if (permisos) lineas.push(...String(permisos.value).split("\n"));
    if (!lineas.length) return sin ? `Sin recompensas · ${sin.value}` : "No hay roles configurados aún.";
    return recortarLineas(lineas.join("\n"), 2400);
}

function buildRecompensas(guild, ownerId, targetId, { sinDibujo = false, origen = null } = {}) {
    const propio = ownerId === targetId;
    const nivel = xp.nivelDe(guild.id, targetId);
    const datos = datosRecompensas(guild, { nivel, propio });
    const filas = [];
    const volver = filaVolverSeccion(ownerId, targetId, origen);
    if (volver) filas.push(volver);
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    const elementos = sinDibujo
        ? []
        : [textoV2(`-# ${datos.descripcion}`), bloque("🔑 Roles y permisos", resumenRecompensas(datos.campos))];
    const bloques = sinDibujo ? [datos.descripcion, textoCampos(datos.campos)] : [];
    const sinImagen = () => buildRecompensas(guild, ownerId, targetId, { sinDibujo: true, origen });
    const imagen = sinDibujo
        ? null
        : metaRecompensas({ guild, targetId, nombre: String(targetId), nivel, rangos: datos.titulos, propio, sinImagen });
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        bloques,
        elementos,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

module.exports = {
    buildPerfil,
    lineasIdiomas,
    lineasCasi,
    recortar,
    buildPlex,
    buildRecompensas,
    camposExtraPerfil,
};
