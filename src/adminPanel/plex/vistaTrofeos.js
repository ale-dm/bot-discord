// 🏆 Vistas V2 de Trofeos de Plex (#1363): contadores y acciones en filas, trofeos de admin paginados sin recortes,
// roles de Gordos por umbral, idiomas detectados y selector de trofeo a borrar.
const { ActionRowBuilder, RoleSelectMenuBuilder, StringSelectMenuBuilder, ButtonStyle } = require("discord.js");
const plexFichas = require("../../systems/plexFichas");
const plexGordos = require("../../systems/plexGordos");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const plexImportacion = require("../../systems/plexImportacion");
const plexDiagnostico = require("../../systems/plexDiagnostico");
const achievements = require("../../systems/achievementsSystem");
const { paginaDeLista, filaPaginas } = require("../../paneles/menuPaginado");
const { pantallaAdmin, boton, fila, filaBotones, filaTexto, filaPaginasTexto, paginarFilasAdmin } = require("../pantallaAdmin");

const PAGINAS_PLEX_TROFEOS = "paneladmin_plex_trofeos_p_";
const PAGINAS_BORRAR = "paneladmin_plex_trofeo_borrar_p_";
const MAX_ADMIN = 5;
const MAX_BORRAR = 25;
const PRESUPUESTO_ADMIN = 1800;

const NOMBRE_TIPO = {
    temporada: "📺 temporadas",
    serie: "📺 series",
    saga: "🎬 sagas",
    director: "🎥 directores",
    genero: "🎭 géneros",
    decada: "📼 décadas",
    idioma: "🗣️ por idioma",
    admin: "✍️ de admin",
};

/** Los roles de 🎰 Gordos del Plex por umbral: Map umbral → roleId. */
function mapaRolesGordos(guildId) {
    return new Map(plexGordos.roles(guildId).map((r) => [r.umbral, r.roleId]));
}

/** "1 → @rol · 5 → sin rol · 10 → sin rol": los roles de 🎰 Gordos del Plex. */
function textoRolesGordos(roles) {
    return plexGordos.UMBRALES.map((u) => `${u} → ${roles.has(u) ? `<@&${roles.get(u)}>` : "sin rol"}`).join(" · ");
}

function textoAnime(guildId) {
    const anime = plexFichas.configAnime(guildId);
    const nombres = plexFichas.nombresBibliotecas(guildId);
    if (anime.auto) return "automático (bibliotecas con «anime» en el nombre y lo que tenga el género Anime)";
    return [...anime.ids].map((id) => `**${nombres.get(id) || `biblioteca ${id}`}**`).join(", ");
}

const lineaTrofeoAdmin = (t) =>
    `• ${plexIdiomas.DIFICULTADES[t.dificultad].emoji} **${t.nombre}** — \`${t.condicion}\` · 🪙 ${t.recompensa.toLocaleString("es")} · lo ${t.completados === 1 ? "tiene 1" : `tienen ${t.completados}`}`;

function textoEstadoTrofeos(guildId) {
    const f = plexFichas.estado(guildId);
    const idiomas = plexIdiomas.estado(guildId);
    const importando = plexImportacion.cuantosImportando(guildId);
    return (
        `📚 Fichas: **${f.peliculas.toLocaleString("es")}** películas de la biblioteca · **${f.series.toLocaleString("es")}** series vistas · ` +
        `**${f.pendientes.toLocaleString("es")}** pendientes (se piden poco a poco cada 30 min)\n` +
        `Biblioteca repasada: ${f.bibliotecaRevisada ? `<t:${Math.floor(f.bibliotecaRevisada / 1000)}:R>` : "todavía no"} · ` +
        `"Todas las de…" y sagas: ${f.completa ? "✅ activos" : "⏳ cuando estén todas las fichas de películas"}\n` +
        `🗣️ Idiomas: **${idiomas.revisadas.toLocaleString("es")}** reproducciones revisadas · ` +
        `**${idiomas.pendientes.toLocaleString("es")}** pendientes\n` +
        `🎌 Anime: ${textoAnime(guildId)}\n` +
        `📼 Importación: lo que se desbloquea con lo antiguo da el **${achievements.porcentajeImportacion(guildId)} %** de las ` +
        `monedas · ${importando === 1 ? "**1** vinculado importando" : `**${importando}** vinculados importando`} ahora\n` +
        `🎰 Roles de Gordos del Plex: ${textoRolesGordos(mapaRolesGordos(guildId))}`
    );
}

const plexIdiomaTexto = (d) => plexIdiomas.textoDificultad(d);

function textoCreados(porTipo, porDificultad) {
    const creados = Object.entries(NOMBRE_TIPO)
        .map(([tipo, nombre]) => `${nombre} **${porTipo[tipo] || 0}**`)
        .join(" · ");
    const dificultades = Object.keys(plexIdiomas.DIFICULTADES)
        .map((d) => `${plexIdiomaTexto(d)} **${porDificultad[d]}**`)
        .join(" · ");
    return `**Creados**: ${creados}\n**Por dificultad**: ${dificultades}`;
}

function textoCondiciones() {
    return (
        `**Condiciones**\n` +
        [...Object.values(plexTrofeos.CONDICIONES).filter((c) => c.ayuda), { ayuda: plexTrofeos.AYUDA_FECHAS }]
            .map((c) => `• ${c.ayuda}`)
            .join("\n")
    );
}

const costeAdmin = (t) => lineaTrofeoAdmin(t).length;

/** Las acciones de Trofeos en bloques, cada uno con su texto justo encima. */
function elementosAccionesTrofeos(admin) {
    return [
        fila({
            titulo: `✍️ Trofeos de admin (${admin.length})`,
            resumen: admin.length ? null : "Ninguno todavía. Con ➕ Crear trofeo: nombre, condición, recompensa y dificultad.",
        }),
        filaBotones(
            boton("paneladmin_plex_trofeo_crear", "➕ Crear trofeo", ButtonStyle.Success),
            boton("paneladmin_plex_trofeo_borrar", "🗑️ Borrar trofeo", ButtonStyle.Danger, !admin.length),
        ),
    ];
}

function bloquesAcciones() {
    return [
        fila({ titulo: "📦 Datos e importación" }),
        filaBotones(
            boton("paneladmin_plex_historial_trofeos", "📼 Sincronizar ahora", ButtonStyle.Primary),
            boton("paneladmin_plex_importacion", "🪙 % de la importación", ButtonStyle.Secondary),
            boton("paneladmin_plex_anime", "🎌 Bibliotecas de anime", ButtonStyle.Secondary),
        ),
        fila({ titulo: "🔎 Consultas" }),
        filaBotones(
            boton("paneladmin_plex_gordos", "🎰 Roles de Gordos", ButtonStyle.Secondary),
            boton("paneladmin_plex_idiomas", "🔍 Idiomas", ButtonStyle.Secondary),
        ),
    ];
}

/** Pantalla V2 de 🏆 Trofeos de Plex: contadores, acciones en bloques con su texto encima y admin paginado. */
function buildPlexTrofeos(guildId, pagina = 0, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const { porTipo, porDificultad, admin } = plexTrofeos.resumen(guildId);
    const pag = paginarFilasAdmin(admin, pagina, {
        tamano: MAX_ADMIN,
        presupuesto: PRESUPUESTO_ADMIN,
        textoDe: costeAdmin,
    });
    const paginas = filaPaginasTexto(PAGINAS_PLEX_TROFEOS, pag);
    const bloques = [aviso, textoEstadoTrofeos(guildId), textoCreados(porTipo, porDificultad)].filter(Boolean);
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🏆 Trofeos de Plex",
        tituloDibujo: "TROFEOS DE PLEX",
        detalle: "Fichas, idiomas, trofeos e importación",
        gremio,
        sinDibujo,
        bloques,
        elementos: [
            ...elementosAccionesTrofeos(admin),
            ...(pag.items.length ? [filaTexto(pag.items.map(lineaTrofeoAdmin).join("\n"))] : []),
            ...(paginas ? [paginas] : []),
            ...bloquesAcciones(),
            filaTexto(textoCondiciones()),
        ],
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas: [
            filaBotones(
                boton("paneladmin_plex_trofeos", "🔄 Refrescar", ButtonStyle.Success),
                boton("paneladmin_plex_home", "◀ Plex", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Pantalla V2 de 🎰 Roles de Gordos: un selector por umbral y vuelta a Trofeos. */
function buildRolesGordos(guildId, { gremio = "", sinDibujo = false } = {}) {
    const roles = mapaRolesGordos(guildId);
    const filas = plexGordos.UMBRALES.map((u) => {
        const menu = new RoleSelectMenuBuilder()
            .setCustomId(`paneladmin_plex_gordos_rol_${u}`)
            .setPlaceholder(`Rol al llegar a ${u} 🎰`)
            .setMinValues(0)
            .setMaxValues(1);
        if (roles.has(u)) menu.setDefaultRoles(roles.get(u));
        return new ActionRowBuilder().addComponents(menu);
    });
    filas.push(filaBotones(boton("paneladmin_plex_trofeos", "◀ Trofeos", ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🎰 Roles de Gordos del Plex",
        tituloDibujo: "ROLES DE GORDOS",
        detalle: "Un rol por umbral de logros de Plex de dificultad más alta",
        gremio,
        sinDibujo,
        bloques: [
            `🎰 Roles por 🎰 Gordos del Plex (logros de Plex de la dificultad más alta): ${textoRolesGordos(roles)}.\n` +
                "Se dan en cada sincronización (cada 30 min) a quien llega, y no se quitan. Para quitar el rol de un umbral, deja su menú vacío.",
        ],
        filas,
        efimero: true,
    });
}

/** Pantalla V2 de 🔍 Idiomas detectados en Plex: audio, subtítulos y los nombres que no se reconocen. */
async function buildDiagnosticoIdiomas(guildId, { gremio = "", sinDibujo = false } = {}) {
    const g = plexDiagnostico.idiomasGuardados(guildId);
    const total = Object.values(g.audio).reduce((s, n) => s + n, 0);
    const pct = (n) => (total ? `${Math.round((n / total) * 100)} %` : "—");
    const AUDIO = { es: "🇪🇸 castellano", lat: "🌎 latino", en: "🇬🇧 inglés", ja: "🇯🇵 japonés", otro: "❓ otro" };
    const SUBS = { no: "sin subtítulos", es: "en castellano", en: "en inglés", otro: "❓ otro" };
    const lineas = (mapa, nombres) =>
        Object.entries(mapa)
            .sort((a, b) => b[1] - a[1])
            .map(([k, n]) => `${nombres[k] || k}: **${n.toLocaleString("es")}** (${pct(n)})`)
            .join("\n") || "Nada todavía.";
    let raros;
    try {
        const r = await plexDiagnostico.noReconocidos(guildId);
        const nombres = [
            ...[...r.audio].map(([k, n]) => `audio "${k}" (${n})`),
            ...[...r.subs].map(([k, n]) => `subtítulos "${k}" (${n})`),
        ];
        raros = r.revisadas
            ? nombres.join("\n") || "Todos reconocidos."
            : r.errores
              ? "No se pudo preguntar a Tautulli."
              : 'Ninguna reproducción con un idioma "otro".';
    } catch (e) {
        raros = `No se pudo preguntar a Tautulli: ${e.message}`;
    }
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🔍 Idiomas detectados en Plex",
        tituloDibujo: "IDIOMAS DETECTADOS EN PLEX",
        detalle: "Audio, subtítulos y nombres que no se reconocen",
        gremio,
        sinDibujo,
        bloques: [
            `De lo visto por los vinculados: **${g.revisadas.toLocaleString("es")}** revisadas · **${g.pendientes.toLocaleString("es")}** ` +
                `pendientes · **${g.sinDato.toLocaleString("es")}** sin dato (Tautulli no lo tiene: normal en lo muy antiguo).`,
            `**🔊 Audio**\n${lineas(g.audio, AUDIO)}`,
            `**💬 Subtítulos**\n${lineas(g.subs, SUBS)}`,
            `**❓ Nombres que no se reconocen (últimas 15)**\n${raros}`,
        ],
        pie: "Si sale algo raro: plexIdiomas.codigoIdioma. El latino no cuenta como castellano.",
        filas: [filaBotones(boton("paneladmin_plex_trofeos", "◀ Trofeos", ButtonStyle.Secondary))],
    });
}

/** Pantalla V2 del selector de trofeo a borrar, paginada de 25 en 25 (como el menú de Discord). */
function buildSelectorTrofeoBorrar(guildId, admin, pagina = 0, { gremio = "" } = {}) {
    const pag = paginaDeLista(admin, pagina, { tamano: MAX_BORRAR });
    const menu = new StringSelectMenuBuilder()
        .setCustomId("paneladmin_plex_trofeo_borrar_select")
        .setPlaceholder("Qué trofeo borrar")
        .addOptions(pag.items.map((t) => ({ label: t.nombre.slice(0, 100), description: String(t.condicion).slice(0, 100), value: t.id })));
    const filas = [filaBotones(menu)];
    const paginas = filaPaginas(PAGINAS_BORRAR, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton("paneladmin_plex_trofeos", "◀ Trofeos", ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "plex",
        titulo: "## 🗑️ Borrar trofeo",
        sinDibujo: true,
        gremio,
        bloques: ["¿Qué trofeo borro? Se quita a quien lo tenga (lo ya reclamado no se devuelve)."],
        filas,
    });
}

module.exports = {
    PAGINAS_PLEX_TROFEOS,
    PAGINAS_BORRAR,
    NOMBRE_TIPO,
    mapaRolesGordos,
    textoRolesGordos,
    textoAnime,
    lineaTrofeoAdmin,
    buildPlexTrofeos,
    buildRolesGordos,
    buildDiagnosticoIdiomas,
    buildSelectorTrofeoBorrar,
};
