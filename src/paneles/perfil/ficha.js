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
const { pantalla, textoCampos } = require("./pantallaV2");
const { marcarMeta } = require("./imagenBase");
const { metaPlex } = require("./imagenPlex");
const { metaRecompensas } = require("./imagenRecompensas");

/** La fila con el botón para comparar este perfil con otra persona (#683). */
function filaComparar(ownerId, targetId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_comparar_${ownerId}_${targetId}`)
            .setLabel("⚖️ Comparar con otra persona")
            .setStyle(ButtonStyle.Secondary),
    );
}

/** El botón de 🍿 Plex en la ficha: a quien lo tiene vinculado y, en el perfil de otro, si no lo ha ocultado. */
function botonPlex(guildId, ownerId, targetId, propio) {
    if (!plexLinks.getLinkByDiscordId(guildId, targetId) || (!propio && plexTrofeos.oculto(guildId, targetId))) return null;
    return new ButtonBuilder().setCustomId(`perfil_plex_${ownerId}_${targetId}`).setLabel("🍿 Plex").setStyle(ButtonStyle.Secondary);
}

/** ✏️ Editar la presentación, que solo sale en el perfil propio (los demás ajustes están en ⚙️ Mis ajustes). */
function anadirBotonesPropios(extra, ownerId) {
    extra.addComponents(
        new ButtonBuilder().setCustomId(`presentacion_editar_${ownerId}`).setLabel("✏️ Presentación").setStyle(ButtonStyle.Secondary),
    );
}

/** Los campos que no van en la tarjeta: dinero (si se puede ver), premios semanales y presentación. */
function camposExtraPerfil(ownerId, targetId) {
    const extra = [];
    // 🙈 Quien oculta su economía (#377) no enseña su dinero a los demás.
    if (privacidad.puedeVer(ownerId, targetId)) {
        const c = dinero.cuenta(targetId);
        extra.push({
            name: "💰 Dinero",
            value: `💵 ${c.efectivo.toLocaleString("es")} · 🏦 ${c.banco.toLocaleString("es")}`,
            inline: true,
        });
    }
    // 🏆 Los premios de la clasificación semanal que ha ganado (#355).
    const premios = premiosSemanales.premiosDe(targetId);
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

function filaExtraPerfil(guild, ownerId, targetId, propio) {
    const extra = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_recompensas_${ownerId}_${targetId}`)
            .setLabel("🎭 Recompensas de nivel")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`perfil_masdetalles_${ownerId}_${targetId}`)
            .setLabel("📊 Más detalles")
            .setStyle(ButtonStyle.Secondary),
    );
    // 🍿 Plex: a quien tiene la cuenta vinculada (y, en el perfil de otro, si no la ha ocultado).
    const plex = botonPlex(guild.id, ownerId, targetId, propio);
    if (plex) extra.addComponents(plex);
    // ✏️ Editar la presentación: solo en el perfil propio (los demás ajustes están en ⚙️ Mis ajustes).
    if (propio) anadirBotonesPropios(extra, ownerId);
    return extra;
}

function filasPerfil(guild, ownerId, targetId, propio) {
    // ⚖️ Comparar este perfil con otra persona (#683), siempre como quien abrió el panel.
    const filas = [filaExtraPerfil(guild, ownerId, targetId, propio), filaComparar(ownerId, targetId)];
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return filas;
}

function porNombre(campos, nombre) {
    return campos.find((c) => c.name === nombre) || null;
}

function camposTarjeta(datos, extraCampos) {
    const dineroCampo = porNombre(extraCampos, "💰 Dinero");
    return [
        porNombre(datos.campos, "🔥 Racha"),
        porNombre(datos.campos, "🎙️ Voz"),
        dineroCampo ? { ...dineroCampo, inline: false } : null,
        porNombre(datos.campos, "🎯 Próxima recompensa"),
        porNombre(extraCampos, "💬 Presentación"),
    ].filter(Boolean);
}

function metaTarjeta(guild, ownerId, targetId, datos, aviso) {
    return {
        tipo: "tarjeta",
        usuarioId: targetId,
        dibujo: {
            nombre: datos.nombre,
            rango: datos.rango,
            nivel: datos.profile.nivel,
            xp: datos.profile.xp,
            xpNecesidad: datos.profile.xp_need,
            puesto: datos.profile.rank,
            vitrina: datos.vitrinaNombres,
            xpDias: datos.evolucion.sinDatos ? [] : datos.evolucion.valores,
            media: datos.evolucion.media,
            avatarUrl: datos.avatarUrl,
        },
        sinImagen: () => buildPerfil(guild, ownerId, targetId, aviso),
    };
}

function pantallaTarjeta(guild, ownerId, targetId, datos, extraCampos, filas, aviso) {
    const payload = pantalla({
        color: datos.color,
        aviso,
        bloques: [textoCampos(camposTarjeta(datos, extraCampos))],
        filas,
    });
    return marcarMeta(payload, metaTarjeta(guild, ownerId, targetId, datos, aviso));
}

/** 👤 Perfil: la tarjeta dibujada con la gráfica de XP (#684). Sin `tarjeta`, el texto completo de respaldo. */
async function buildPerfil(guild, ownerId, targetId, aviso = null, opciones = {}) {
    const propio = ownerId === targetId;
    const datos = await datosPerfil(guild, targetId, plexTrofeos.opcionesPerfil(guild.id, targetId, propio), propio);
    const extraCampos = camposExtraPerfil(ownerId, targetId);
    const filas = filasPerfil(guild, ownerId, targetId, propio);
    if (opciones.tarjeta) return pantallaTarjeta(guild, ownerId, targetId, datos, extraCampos, filas, aviso);
    const campos = [...datos.campos, ...extraCampos];
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        miniatura: datos.miniatura,
        aviso,
        bloques: [datos.descripcion, textoCampos(campos)],
        filas,
    });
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

/** 🍿 Plex: horas, series terminadas, idiomas, 🎰 Gordos y lo que le falta poco. Se entra desde 👤 Perfil. */
function buildPlex(guild, ownerId, targetId, { sinDibujo = false } = {}) {
    const propio = ownerId === targetId;
    const filas = [];
    const r = !propio && plexTrofeos.oculto(guild.id, targetId) ? "oculto" : plexResumen.resumen(guild.id, targetId);
    const bloques = [];
    let imagen = null;
    if (r === "oculto") {
        bloques.push(`<@${targetId}> ha ocultado sus logros de Plex. 🙈`);
    } else if (!r) {
        bloques.push(
            `${propio ? "No tienes" : `<@${targetId}> no tiene`} la cuenta de Plex vinculada. La vincula un admin en /paneladmin → Plex.`,
        );
    } else {
        bloques.push(...bloquesPlex(r, targetId));
        filas.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`perfil_logros_${ownerId}_${targetId}_0_0_cat-plex`)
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
        const sinImagen = () => buildPlex(guild, ownerId, targetId, { sinDibujo: true });
        if (!sinDibujo) imagen = metaPlex({ guild, targetId, datos, propio, sinImagen });
    }
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    return pantalla({
        color: 0xe5a00d,
        titulo: propio ? "## 🍿 Tu Plex" : "## 🍿 Plex",
        bloques,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

function buildRecompensas(guild, ownerId, targetId, { sinDibujo = false } = {}) {
    const propio = ownerId === targetId;
    const nivel = xp.nivelDe(guild.id, targetId);
    const datos = datosRecompensas(guild, { nivel, propio });
    const filas = [filaPestanasPerfil(ownerId, targetId, "perfil")];
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guild.id));
    const sinImagen = () => buildRecompensas(guild, ownerId, targetId, { sinDibujo: true });
    const imagen = sinDibujo
        ? null
        : metaRecompensas({ guild, targetId, nombre: String(targetId), nivel, rangos: datos.titulos, propio, sinImagen });
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        bloques: [datos.descripcion, textoCampos(datos.campos)],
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
