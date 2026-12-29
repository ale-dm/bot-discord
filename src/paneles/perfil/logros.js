// Pestaña 🏅 Logros: la imagen de medallas, una fila por logro sin repetir lo que la imagen pinta, los filtros y
// los botones (los premios se cobran solos).
const { ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const achievements = require("../../systems/achievementsSystem");
const { porcentajesLogros } = require("../../systems/logros/porcentajes");
const plexLinks = require("../../systems/plexLinks");
const plexTrofeos = require("../../systems/plexTrofeos");
const plexIdiomas = require("../../systems/plexIdiomas");
const { filaPestanasPerfil, filaMasPerfil } = require("../pestanasPerfil");
const { texto: textoV2 } = require("../v2Comun");
const { pantalla } = require("./pantallaV2");
const { metaLogros } = require("./imagenLogros");
const { modalBuscarLogros, modalPaginaLogros } = require("./logrosModales");
const {
    EXPLICACION,
    fechaMs,
    lineasLogros,
    elementoResumen,
    bloquePlexDificultad,
    filaPaginaLogros,
    filaAccionesLogros,
} = require("./logrosVista");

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

function textoVacio(buscando, filtro) {
    if (buscando) return "No hay logros que coincidan con la búsqueda.";
    if (filtro === "todos") return "No hay logros en esta vista.";
    return "No hay logros con este filtro.";
}

function elementosLogros({ aviso, summary, safePage, maxPage, todos, filtro, slice, conImagen, opcionesLinea, conPlex }) {
    const elementos = [];
    if (aviso) elementos.push(textoV2(aviso));
    elementos.push(elementoResumen(summary, safePage, maxPage, conImagen));
    const dificultad = bloquePlexDificultad(todos, conPlex);
    if (dificultad) elementos.push(dificultad);
    elementos.push(
        textoV2(
            slice.length
                ? lineasLogros(slice, { ...opcionesLinea, mostrarProgreso: !conImagen })
                : textoVacio(opcionesLinea.buscando, filtro),
        ),
    );
    return elementos;
}

function filasLogros(guildId, ownerId, targetId, { propio, plexOculto, filtro, includeHidden, todos, safePage, maxPage }) {
    const sufijo = sufijoFiltro(filtro);
    const filas = [
        ...menusFiltroLogros(ownerId, targetId, filtro, includeHidden, todos),
        filaPaginaLogros(ownerId, targetId, { safePage, maxPage, includeHidden, filtro, sufijo }),
    ];
    const tienePlex = Boolean(propio && plexLinks.getLinkByDiscordId(guildId, targetId));
    filas.push(filaAccionesLogros(ownerId, targetId, tienePlex ? plexOculto : null));
    filas.push(filaPestanasPerfil(ownerId, targetId, "logros"));
    if (propio) filas.push(filaMasPerfil(ownerId, targetId, null, guildId));
    return filas;
}

function buildLogros(guildId, ownerId, targetId, page = 0, includeHidden = false, filtro = "todos", aviso = null, extra = {}) {
    const userId = targetId;
    const propio = ownerId === targetId;
    filtro = filtroValido(filtro);
    const buscando = esBusqueda(filtro);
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
    const slice = list.slice(safePage * pageSize, safePage * pageSize + pageSize);
    const sinDibujo = Boolean(extra.sinDibujo);
    const conImagen = !sinDibujo && slice.length > 0;

    const opcionesLinea = { includeHidden, pctImportacion, porcentajes, filtro, buscando };
    const elementos = elementosLogros({
        aviso,
        summary,
        safePage,
        maxPage,
        todos,
        filtro,
        slice,
        conImagen,
        opcionesLinea,
        conPlex: Boolean(FILTROS_LOGROS[filtro]?.plex),
    });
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
    const imagen = conImagen
        ? metaLogros({
              datos: datosMedallas(slice, summary, includeHidden),
              extraTitulo: filtro !== "todos" ? tituloLogros(propio, filtro) : null,
              sinImagen,
          })
        : null;
    return pantalla({
        color: 0xf1c40f,
        titulo: `## ${tituloLogros(propio, filtro)}`,
        elementos,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

module.exports = {
    EXPLICACION,
    CATEGORIAS,
    FILTROS_LOGROS,
    sufijoFiltro,
    tokenBusqueda,
    menusFiltroLogros,
    buildLogros,
    modalPaginaLogros,
    modalBuscarLogros,
};
