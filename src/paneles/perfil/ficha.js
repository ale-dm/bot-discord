// Pestañas 👤 Perfil, 🍿 Plex y 🎭 Recompensas: lo que se ve de cada persona (ficha, idiomas, lo que le falta poco).

const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const dinero = require("../../systems/dinero");
const xp = require("../../systems/xpSystem");
const privacidad = require("../../systems/privacidadEconomia");
const premiosSemanales = require("../../systems/clasificacion/historial");
const avisoDomingo = require("../../systems/clasificacion/avisoDomingo");
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const plexResumen = require("../../systems/plexResumen");
const presentaciones = require("../../systems/presentaciones");
const { filaPestanasPerfil } = require("../pestanasPerfil");
const { datosPerfil, datosRecompensas } = require("./embeds");
const { filaColor } = require("./color");
const { pantalla, textoCampos } = require("./pantallaV2");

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

/** ✏️ Editar la presentación y los avisos que solo salen en el perfil propio. */
function anadirBotonesPropios(extra, guildId, ownerId, targetId) {
    extra.addComponents(
        new ButtonBuilder().setCustomId(`presentacion_editar_${ownerId}`).setLabel("✏️ Presentación").setStyle(ButtonStyle.Secondary),
    );
    // 📢 No anunciar mis subidas de nivel en el canal (#373): el botón muestra el estado y lo cambia.
    const avisame = avisoDomingo.activo(guildId, ownerId);
    extra.addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_domingo_${ownerId}_${targetId}_${avisame ? 0 : 1}`)
            .setLabel(avisame ? "🔔 Aviso del domingo: sí" : "🔔 Aviso del domingo: no")
            .setStyle(ButtonStyle.Secondary),
    );
    const sinAnuncios = xp.anunciosOff(guildId, ownerId);
    extra.addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_anuncios_${ownerId}_${targetId}_${sinAnuncios ? 0 : 1}`)
            .setLabel(sinAnuncios ? "📢 Anunciar mis niveles: no" : "📢 Anunciar mis niveles: sí")
            .setStyle(ButtonStyle.Secondary),
    );
}

/** 👤 Perfil: la ficha de nivel con el dinero, y los botones de las recompensas de nivel y de 🍿 Plex. */
async function buildPerfil(guild, ownerId, targetId, aviso = null) {
    const propio = ownerId === targetId;
    const datos = await datosPerfil(guild, targetId, plexTrofeos.opcionesPerfil(guild.id, targetId, propio), propio);
    const campos = [...datos.campos];
    // 🙈 Quien oculta su economía (#377) no enseña su dinero a los demás.
    if (privacidad.puedeVer(ownerId, targetId)) {
        const c = dinero.cuenta(targetId);
        campos.push({
            name: "💰 Dinero",
            value: `💵 ${c.efectivo.toLocaleString("es")} · 🏦 ${c.banco.toLocaleString("es")}`,
            inline: true,
        });
    }
    // 🏆 Los premios de la clasificación semanal que ha ganado (#355).
    const premios = premiosSemanales.premiosDe(targetId);
    if (premios.total > 0) {
        campos.push({
            name: "🏆 Premios semanales",
            value: `**${premios.total}** (último: <t:${Math.floor(new Date(premios.ultimo).getTime() / 1000)}:D>)`,
            inline: true,
        });
    }
    // 💬 La presentación que cada uno escribe con /presentacion (#430).
    const presentacion = presentaciones.obtener(targetId);
    if (presentacion) campos.push({ name: "💬 Presentación", value: presentaciones.escapar(presentacion), inline: false });

    const extra = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_recompensas_${ownerId}_${targetId}`)
            .setLabel("🎭 Recompensas de nivel")
            .setStyle(ButtonStyle.Secondary),
    );
    // 🍿 Plex: a quien tiene la cuenta vinculada (y, en el perfil de otro, si no la ha ocultado).
    const plex = botonPlex(guild.id, ownerId, targetId, propio);
    if (plex) extra.addComponents(plex);
    // ✏️ Editar la presentación y los avisos: solo en el perfil propio.
    if (propio) anadirBotonesPropios(extra, guild.id, ownerId, targetId);
    // ⚖️ Comparar este perfil con otra persona (#683), siempre como quien abrió el panel.
    const filas = [
        extra,
        ...(propio ? [filaColor(ownerId, targetId)] : []),
        filaComparar(ownerId, targetId),
        filaPestanasPerfil(ownerId, targetId, "perfil"),
    ];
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

/** 🍿 Plex: horas, series terminadas, idiomas, 🎰 Gordos y lo que le falta poco. Se entra desde 👤 Perfil. */
function buildPlex(guild, ownerId, targetId) {
    const propio = ownerId === targetId;
    const filas = [];
    const r = !propio && plexTrofeos.oculto(guild.id, targetId) ? "oculto" : plexResumen.resumen(guild.id, targetId);
    const bloques = [];
    if (r === "oculto") {
        bloques.push(`<@${targetId}> ha ocultado sus logros de Plex. 🙈`);
    } else if (!r) {
        bloques.push(
            `${propio ? "No tienes" : `<@${targetId}> no tiene`} la cuenta de Plex vinculada. La vincula un admin en /paneladmin → Plex.`,
        );
    } else {
        const s = r.stats;
        const rol = r.siguienteRol ? ` · el rol <@&${r.siguienteRol.roleId}> a los ${r.siguienteRol.umbral}` : "";
        bloques.push(`<@${targetId}> · cuenta de Plex **${r.plexUsername || "?"}**`);
        bloques.push(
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
        );
        filas.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`perfil_logros_${ownerId}_${targetId}_0_0_cat-plex`)
                    .setLabel("🏅 Logros de Plex")
                    .setStyle(ButtonStyle.Secondary),
            ),
        );
    }
    filas.push(filaPestanasPerfil(ownerId, targetId, "perfil"));
    return pantalla({
        color: 0xe5a00d,
        titulo: propio ? "## 🍿 Tu Plex" : "## 🍿 Plex",
        bloques,
        filas,
    });
}

function buildRecompensas(guild, ownerId, targetId) {
    const datos = datosRecompensas(guild);
    return pantalla({
        color: datos.color,
        titulo: datos.titulo,
        bloques: [datos.descripcion, textoCampos(datos.campos)],
        filas: [filaPestanasPerfil(ownerId, targetId, "perfil")],
    });
}

module.exports = { buildPerfil, lineasIdiomas, lineasCasi, recortar, buildPlex, buildRecompensas };
