// Pestaña 🏅 Logros: la barra de cada logro, las categorías y filtros, y la lista paginada (los premios se cobran solos).

const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const achievements = require("../../systems/achievementsSystem");
const { porcentajesLogros } = require("../../systems/logros/porcentajes");
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { pantalla, textoCampos } = require("./pantallaV2");
const { metaLogros } = require("./imagenLogros");
const { modalBuscarLogros, modalPaginaLogros } = require("./logrosModales");

function barraLogro(progress, target) {
    const ratio = target > 0 ? Math.max(0, Math.min(1, progress / target)) : 0;
    const filled = Math.round(ratio * 10);
    return `${"█".repeat(filled)}${"░".repeat(10 - filled)} ${Math.floor(ratio * 100)}%`;
}

// Filtros de 🏅 Logros: por categoría y, dentro de 🍿 Plex, todos los de Plex, solo los trofeos (los de cada serie,
// saga...) o una dificultad. La clave va en los ids de los botones: sin "_". Los de `plex` van en el menú de dentro de
// 🍿 Plex, con su `opcion` como nombre.
const CATEGORIAS = {
    social: "💬 Social",
    xp: "✨ XP y voz",
    racha: "🔥 Racha",
    casino: "🎰 Casino",
    cripto: "📈 Cripto",
    tienda: "🛒 Tienda",
    plex: "🍿 Plex",
};
const FILTROS_LOGROS = {
    todos: { label: "🏅 Todos los logros", cumple: () => true },
    cerca: {
        label: "🎯 A punto de conseguir",
        cumple: (a) => !a.completed && a.progress > 0 && a.target > 0 && a.progress < a.target,
    },
    recientes: { label: "🕒 Últimos conseguidos", cumple: (a) => Boolean(a.completed) },
    ...Object.fromEntries(
        Object.entries(CATEGORIAS).map(([c, label]) => [
            `cat-${c}`,
            {
                label,
                categoria: c,
                cumple: (a) => a.category === c,
                ...(c === "plex" ? { plex: true, opcion: "🍿 Todos los de Plex" } : {}),
            },
        ]),
    ),
    trofeos: { label: "🏆 Solo trofeos de Plex", opcion: "🏆 Solo trofeos", plex: true, cumple: (a) => Boolean(a.trofeo) },
    ...Object.fromEntries(
        Object.keys(plexIdiomas.DIFICULTADES).map((d) => [
            `dif-${d}`,
            {
                label: `🍿 Plex: ${plexIdiomas.textoDificultad(d)}`,
                opcion: plexIdiomas.textoDificultad(d),
                plex: true,
                cumple: (a) => a.dificultad === d,
            },
        ]),
    ),
};

/** El filtro al final de los ids ("_cat-plex"); sin filtro ("todos"), los ids de siempre. */
const sufijoFiltro = (filtro) => (filtro && filtro !== "todos" ? `_${filtro}` : "");

/** Normaliza para buscar: minúsculas y sin tildes (#688). */
const normalizar = (texto) =>
    String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

/** La búsqueda como texto comparable: solo letras, números y espacios simples. */
const normalizarBusqueda = (texto) =>
    normalizar(texto)
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

/** La búsqueda que viaja en los ids ("q-veterano" o "q-doble+o+nada"), sin "_" y de 30 caracteres como mucho. */
const tokenBusqueda = (texto) =>
    normalizarBusqueda(texto)
        .replace(/ /g, "+")
        .slice(0, 30)
        .replace(/^\+|\+$/g, "");

const esBusqueda = (filtro) => typeof filtro === "string" && filtro.startsWith("q-");
const textoDeBusqueda = (filtro) => filtro.slice(2).replace(/\+/g, " ");

/** Un filtro válido: "todos" si no existe o la búsqueda está vacía. */
function filtroValido(filtro) {
    if (esBusqueda(filtro)) return textoDeBusqueda(filtro) ? filtro : "todos";
    return FILTROS_LOGROS[filtro] ? filtro : "todos";
}

/** Título de la pantalla según el filtro o la búsqueda activa. */
function tituloLogros(propio, filtro) {
    const base = propio ? "🏅 Tus logros" : "🏅 Logros";
    if (filtro === "todos") return base;
    return `${base} · ${esBusqueda(filtro) ? `🔎 «${textoDeBusqueda(filtro)}»` : FILTROS_LOGROS[filtro].label}`;
}

/** Menús del filtro: las categorías que tiene y, con 🍿 Plex elegido, otro con lo de dentro (trofeos y dificultades). */
function menusFiltroLogros(ownerId, targetId, filtro, includeHidden, todos) {
    const categorias = new Set(todos.map((a) => a.category));
    const enPlex = Boolean(FILTROS_LOGROS[filtro]?.plex);
    const buscando = esBusqueda(filtro);
    const categoria = enPlex ? "cat-plex" : buscando ? "buscar" : filtro;
    const opciones = Object.entries(FILTROS_LOGROS)
        .filter(([k, f]) => k === categoria || k === "todos" || k === "cerca" || k === "recientes" || categorias.has(f.categoria))
        .map(([value, f]) => ({
            label: f.label,
            value,
            default: value === categoria,
            ...(value === "cat-plex" ? { description: "Dentro: los trofeos y cada dificultad" } : {}),
        }));
    opciones.push(
        ...(ownerId === targetId
            ? [{ label: "⭐ Mi vitrina", value: "vitrina", description: "Hasta 3 logros conseguidos para enseñar en tu perfil" }]
            : []),
    );
    opciones.push({
        label: "🔎 Buscar por nombre…",
        value: "buscar",
        description: "Encuentra un logro sin pasar páginas",
    });
    const secretos = includeHidden ? 1 : 0;
    const filas = [
        new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId(`perfil_logrosfiltro_${ownerId}_${targetId}_${secretos}`)
                .setPlaceholder("Qué logros ver")
                .addOptions(opciones),
        ),
    ];
    // El de dentro de 🍿 Plex lleva "_plex" al final: sobra al leer el id, pero sin él los dos serían iguales y Discord
    // rechazaría el mensaje.
    if (enPlex) {
        filas.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId(`perfil_logrosfiltro_${ownerId}_${targetId}_${secretos}_plex`)
                    .setPlaceholder("Qué logros de Plex ver")
                    .addOptions(
                        Object.entries(FILTROS_LOGROS)
                            .filter(([, f]) => f.plex)
                            .map(([value, f]) => ({ label: f.opcion, value, default: value === filtro })),
                    ),
            ),
        );
    }
    return filas;
}

/** La fecha de un logro conseguido en ms (para ordenar y enseñar), o -Infinity si no tiene una válida. */
const fechaMs = (valor) => {
    const n = Number(valor);
    return valor != null && Number.isFinite(n) ? n : -Infinity;
};

/** La fecha de un logro conseguido en español (DD/MM/AAAA, hora de Madrid), o «sin fecha» si no tiene una válida. */
function fechaLogro(valor) {
    const ms = fechaMs(valor);
    if (!Number.isFinite(ms)) return "sin fecha";
    return new Date(ms).toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" });
}

/** La marca de un logro desbloqueado en la importación de Plex (excepto con el 100 %). */
const marcaImportado = (a, pctImportacion) => (a.importado && pctImportacion < 100 ? ` · 📼 de la importación (${pctImportacion} %)` : "");

/** Los logros que pasan el filtro o la búsqueda por nombre; en «cerca», los más avanzados primero (#665, #688);
 * en «recientes», del más reciente al más antiguo (#993). */
function listaFiltrada(todos, filtro) {
    if (esBusqueda(filtro)) {
        const texto = textoDeBusqueda(filtro);
        return todos.filter((a) => !(a.hidden && !a.completed) && normalizarBusqueda(a.name).includes(texto));
    }
    const lista = todos.filter(FILTROS_LOGROS[filtro].cumple);
    if (filtro === "cerca") {
        return lista.sort((a, b) => {
            const ra = a.target > 0 ? a.progress / a.target : 0;
            const rb = b.target > 0 ? b.progress / b.target : 0;
            return rb - ra || a.target - a.progress - (b.target - b.progress);
        });
    }
    if (filtro === "recientes") return lista.sort((a, b) => fechaMs(b.completedAt) - fechaMs(a.completedAt));
    return lista;
}

/** Una línea por logro de la página: estado, nombre, categoría, descripción, barra, rareza e importación.
 * En «recientes», con la fecha en que se consiguió. */
function lineasLogros(slice, { includeHidden, pctImportacion, porcentajes, filtro }) {
    return slice
        .map((a) => {
            if (a.hidden && !a.completed && !includeHidden) return "❓ **Logro secreto**";
            const status = a.completed ? "✅" : "⏳";
            const p = Math.min(a.progress, a.target);
            const rareza = ` · 🏆 ${plexTrofeos.textoRareza(porcentajes.get(a.id))}`;
            const dificultad = a.dificultad ? ` · ${plexIdiomas.textoDificultad(a.dificultad)}` : "";
            // Desbloqueado con lo antiguo (la primera importación de Plex): dio menos monedas al cobrarse.
            const importado = a.completed ? marcaImportado(a, pctImportacion) : "";
            const fecha = filtro === "recientes" ? ` · 📅 ${fechaLogro(a.completedAt)}` : "";
            return `${status} **${a.name}** (${a.category}${dificultad}${fecha})\n${a.desc}\n${barraLogro(p, a.target)}${rareza}${importado}\n`;
        })
        .join("\n");
}

/** Campo "🍿 Plex por dificultad" (solo con 🍿 Plex elegido), o null si no toca. */
function campoPlexDificultad(todos, filtro) {
    // Dentro de 🍿 Plex: de cada dificultad, cuántos tiene de los que hay. Como en Completados, los secretos solo cuentan
    // si los tiene; los trofeos de cada serie, saga... también (no se ven hasta conseguirlos).
    const plexPorDificultad = FILTROS_LOGROS[filtro]?.plex
        ? todos.filter((a) => a.category === "plex" && a.dificultad && (!a.hidden || a.completed))
        : [];
    if (!plexPorDificultad.length) return null;
    return {
        name: "🍿 Plex por dificultad",
        value: Object.keys(plexIdiomas.DIFICULTADES)
            .map((d) => {
                const deEsta = plexPorDificultad.filter((a) => a.dificultad === d);
                return `${plexIdiomas.textoDificultad(d)}: **${deEsta.filter((a) => a.completed).length}**/${deEsta.length}`;
            })
            .join(" · "),
        inline: false,
    };
}

/** Botones de la lista: página anterior y siguiente, ver u ocultar secretos e ir a una página (#665). */
function filaPaginaLogros(ownerId, targetId, { safePage, maxPage, includeHidden, filtro }) {
    // perfil_logros_{o}_{t}_{página}_{secretos}[_{filtro}]
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`perfil_logros_${ownerId}_${targetId}_${safePage - 1}_${includeHidden ? 1 : 0}${sufijoFiltro(filtro)}`)
            .setLabel("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(safePage <= 0),
        new ButtonBuilder()
            .setCustomId(`perfil_logros_${ownerId}_${targetId}_${safePage + 1}_${includeHidden ? 1 : 0}${sufijoFiltro(filtro)}`)
            .setLabel("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(safePage >= maxPage),
        new ButtonBuilder()
            .setCustomId(`perfil_logros_${ownerId}_${targetId}_0_${includeHidden ? 0 : 1}${sufijoFiltro(filtro)}`)
            .setLabel(includeHidden ? "🙈 Ocultar secretos" : "👁️ Ver secretos")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`perfil_logrospagina_${ownerId}_${targetId}_${includeHidden ? 1 : 0}${sufijoFiltro(filtro)}`)
            .setLabel("🔢 Ir a página")
            .setStyle(ButtonStyle.Secondary),
    );
}

/** El botón de ocultar o enseñar los logros de Plex a los demás (solo lo ves tú, con la cuenta de Plex vinculada). */
function botonPlexOculto(ownerId, targetId, plexOculto) {
    return new ButtonBuilder()
        .setCustomId(`perfil_plexoculto_${ownerId}_${targetId}_${plexOculto ? 0 : 1}`)
        .setLabel(plexOculto ? "🍿 Enseñar mis logros de Plex" : "🍿 Ocultar mis logros de Plex")
        .setStyle(ButtonStyle.Secondary);
}

/** Datos de las medallas de la página: nombres tal y como se ven (los secretos sin ver, tapados) y su progreso. */
function datosMedallas(slice, summary, includeHidden) {
    const items = slice.map((a) => {
        const secreto = Boolean(a.hidden && !a.completed && !includeHidden);
        return {
            nombre: secreto ? "???" : a.name,
            completado: Boolean(a.completed),
            secreto,
            progreso: secreto ? 0 : Math.max(0, Number(a.progress) || 0),
            objetivo: secreto ? 0 : Math.max(0, Number(a.target) || 0),
        };
    });
    return { items, completados: summary.completed, total: summary.total };
}

function filasLogros(guildId, ownerId, targetId, { propio, plexOculto, filtro, includeHidden, todos, safePage, maxPage }) {
    const row = filaPaginaLogros(ownerId, targetId, { safePage, maxPage, includeHidden, filtro });
    // Solo a quien tiene la cuenta de Plex vinculada: que sus logros de Plex no se anuncien ni los vean los demás.
    if (propio && plexLinks.getLinkByDiscordId(guildId, targetId)) row.addComponents(botonPlexOculto(ownerId, targetId, plexOculto));
    const filas = [
        row,
        ...menusFiltroLogros(ownerId, targetId, filtro, includeHidden, todos),
        filaPestanasPerfil(ownerId, targetId, "logros"),
    ];
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guildId));
    return filas;
}

function imagenDeLogros({ datos, extraTitulo, sinDibujo, sinImagen }) {
    if (sinDibujo || !datos.items.length) return null;
    return metaLogros({ datos, extraTitulo, sinImagen });
}

function camposResumenLogros(summary, safePage, maxPage, campoDificultad) {
    const campos = [
        { name: "Completados", value: `${summary.completed}/${summary.total} (${summary.completionPct}%)`, inline: true },
        { name: "Cobrados", value: String(summary.claimed), inline: true },
        { name: "Página", value: `${safePage + 1}/${maxPage + 1}`, inline: true },
    ];
    if (campoDificultad) campos.push(campoDificultad);
    return campos;
}

function buildLogros(guildId, ownerId, targetId, page = 0, includeHidden = false, filtro = "todos", aviso = null, extra = {}) {
    const userId = targetId;
    const propio = ownerId === targetId;
    filtro = filtroValido(filtro);
    const buscando = esBusqueda(filtro);
    // Quien oculta sus logros de Plex (lo que ve) no los enseña en su perfil a los demás; a quien no tiene Plex
    // vinculado solo le salen los de Plex que ya tenga.
    const plexOculto = plexTrofeos.oculto(guildId, userId);
    const opciones = plexTrofeos.opcionesPerfil(guildId, userId, propio);
    const todos = achievements.listUserAchievements(guildId, userId, { ...opciones, includeHidden });
    const list = listaFiltrada(todos, filtro);
    const summary = achievements.getSummary(guildId, userId, opciones);
    const porcentajes = porcentajesLogros(guildId);
    const pctImportacion = achievements.porcentajeImportacion(guildId);

    const pageSize = 6;
    const maxPage = Math.max(0, Math.ceil(list.length / pageSize) - 1);
    const safePage = Math.max(0, Math.min(maxPage, Number(page) || 0));
    const start = safePage * pageSize;
    const slice = list.slice(start, start + pageSize);

    const desc = slice.length
        ? lineasLogros(slice, { includeHidden, pctImportacion, porcentajes, filtro })
        : buscando
          ? "No hay logros que coincidan con la búsqueda."
          : filtro === "todos"
            ? "No hay logros en esta vista."
            : "No hay logros con este filtro.";

    const campos = camposResumenLogros(summary, safePage, maxPage, campoPlexDificultad(todos, filtro));

    const filas = filasLogros(guildId, ownerId, targetId, {
        propio,
        plexOculto,
        filtro,
        includeHidden,
        todos,
        safePage,
        maxPage,
    });
    const sinImagen = () => buildLogros(guildId, ownerId, targetId, safePage, includeHidden, filtro, aviso, { sinDibujo: true });
    const imagen = imagenDeLogros({
        datos: datosMedallas(slice, summary, includeHidden),
        extraTitulo: filtro !== "todos" ? tituloLogros(propio, filtro) : null,
        sinDibujo: Boolean(extra.sinDibujo),
        sinImagen,
    });
    return pantalla({
        color: 0xf1c40f,
        titulo: `## ${tituloLogros(propio, filtro)}`,
        aviso,
        bloques: [textoCampos(campos), desc],
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

module.exports = {
    barraLogro,
    CATEGORIAS,
    FILTROS_LOGROS,
    sufijoFiltro,
    tokenBusqueda,
    menusFiltroLogros,
    buildLogros,
    modalPaginaLogros,
    modalBuscarLogros,
};
