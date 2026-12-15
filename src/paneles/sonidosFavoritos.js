// ⭐ «Mis favoritos» (#641), en privado: pulsar uno lo suena, y debajo se añaden, se quitan y los de MyInstants se llevan al
// panel del servidor. De 15 en 15, con un solo botón de página y vuelta al menú de Opciones (#829).
const fs = require("fs");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const directo = require("../systems/sonidos/directo");
const favoritos = require("../systems/sonidos/favoritos");
const importar = require("../systems/sonidos/importar");
const { paginaDeLista, filaPaginas } = require("./menuPaginado");
const { trozos } = require("./filas");
const { vistaPrevia } = require("./sonidosImportar");

const POR_PAGINA = 15;
const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const botonDe = (f) =>
    f.tipo === "s"
        ? boton(`sonido_play_${f.id}`, `🔊 ${f.nombre}`.slice(0, 80))
        : boton(`sonido_mi_f|${f.archivo}`, `🔊 ${f.nombre}`.slice(0, 80));

function pantallaFavoritos(guildId, userId, { pagina = 0, aviso = "", prefijo = "sonido_fav", volver = false } = {}) {
    const lista = favoritos.listar(guildId, userId);
    const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    const p = Math.min(Math.max(0, pagina), paginas - 1);
    const content = lista.length
        ? `${aviso}⭐ **Tus favoritos**: pulsa uno y suena en tu canal.`
        : `${aviso}⭐ Todavía no tienes favoritos. Añade sonidos del panel con «➕ Añadir», o desde 🔎 MyInstants con «⭐ Guardar último».`;
    const filas = trozos(lista.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA).map(botonDe)).map((g) =>
        new ActionRowBuilder().addComponents(...g),
    );
    const acciones = [boton(`${prefijo}_anadir`, "➕ Añadir", ButtonStyle.Primary)];
    if (lista.length) acciones.push(boton(`${prefijo}_quitar`, "🗑️ Quitar"));
    if (lista.some((f) => f.tipo === "m")) acciones.push(boton(`${prefijo}_llevar`, "📥 Llevar al panel"));
    if (paginas > 1) acciones.push(boton(`${prefijo}_p_${(p + 1) % paginas}`, `${p + 1}/${paginas} ▸`));
    filas.push(new ActionRowBuilder().addComponents(...acciones));
    if (volver) filas.push(new ActionRowBuilder().addComponents(boton("sonido_menu_volver", "↩️ Volver", ButtonStyle.Primary)));
    return { content, components: filas };
}

/** Lo que se puede elegir en cada menú: añadir (sonidos que aún no tiene), quitar, o llevar al panel (los de MyInstants). */
const MENUS = {
    anadir: {
        texto: "Cuáles añado",
        sufijo: "pa",
        opciones: (guildId, userId, miembro) => {
            const ya = new Set(favoritos.listar(guildId, userId).map((f) => f.id));
            return sonidos
                .listar(guildId)
                .filter((s) => !ya.has(s.id) && ajustes.puedeUsar(s.id, miembro).ok)
                .map((s) => ({ label: s.nombre.slice(0, 100), value: String(s.id) }));
        },
    },
    quitar: {
        texto: "Cuáles quito",
        sufijo: "pq",
        opciones: (guildId, userId) => favoritos.listar(guildId, userId).map((f) => ({ label: f.nombre.slice(0, 100), value: f.valor })),
    },
    llevar: {
        texto: "Cuál llevo al panel",
        sufijo: "pl",
        uno: true,
        opciones: (guildId, userId) => directo.favoritos(userId).map((f) => ({ label: f.nombre.slice(0, 100), value: f.archivo })),
    },
};

function pantallaMenu(interaction, cual, pagina = 0, { prefijo = "sonido_fav", volver = false } = {}) {
    const { guildId, user, member } = interaction;
    const menu = MENUS[cual];
    const opciones = menu.opciones(guildId, user.id, member);
    if (!opciones.length) return pantallaFavoritos(guildId, user.id, { aviso: "No hay nada que elegir.\n", prefijo, volver });
    const pag = paginaDeLista(opciones, pagina);
    const select = new StringSelectMenuBuilder()
        .setCustomId(`${prefijo}_${cual}_sel`)
        .setPlaceholder(menu.texto)
        .setMaxValues(menu.uno ? 1 : pag.items.length)
        .addOptions(pag.items);
    const paginas = filaPaginas(`${prefijo}_${menu.sufijo}_`, pag);
    const volverFila = new ActionRowBuilder().addComponents(boton(`${prefijo}_p_0`, "↩️ Volver"));
    return { content: "⭐ Elige.", components: [new ActionRowBuilder().addComponents(select), ...(paginas ? [paginas] : []), volverFila] };
}

/** Prepara un favorito de MyInstants para el panel del servidor, con su vista previa. */
async function llevar(interaction, archivo, deps, opciones) {
    const favorito = directo.favoritos(interaction.user.id).find((f) => f.archivo === archivo);
    if (!favorito) return interaction.update(pantallaFavoritos(interaction.guildId, interaction.user.id, opciones));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const listo = await directo.preparar(archivo, deps);
    if (!listo.ok) return interaction.editReply(`❌ ${listo.motivo}`);
    return interaction.editReply(vistaPrevia(interaction, importar.acortar(favorito.nombre), fs.readFileSync(listo.ruta)));
}

function elegir(interaction, cual, deps, opciones) {
    const { guildId, user, values } = interaction;
    if (cual === "llevar") return llevar(interaction, values[0], deps, opciones);
    const n = cual === "anadir" ? favoritos.anadir(guildId, user.id, values) : values.filter((v) => favoritos.quitar(user.id, v)).length;
    const aviso = cual === "anadir" ? `➕ Añadidos: ${n}.\n` : `🗑️ Quitados: ${n}.\n`;
    return interaction.update(pantallaFavoritos(guildId, user.id, { ...opciones, aviso }));
}

/** Los `sonido_fav_*` con el prefijo que se pida: el antiguo o el del menú privado nuevo (#829). */
function manejarCon(interaction, opciones = {}, deps = {}) {
    const { prefijo = "sonido_fav", volver = false } = opciones;
    const { customId: id, guildId, user } = interaction;
    if (id === `${prefijo}_abrir`)
        return interaction.reply({ ...pantallaFavoritos(guildId, user.id, opciones), flags: MessageFlags.Ephemeral });
    const pagina = new RegExp(`^${prefijo}_p_(-?\\d+)$`).exec(id);
    if (pagina) return interaction.update(pantallaFavoritos(guildId, user.id, { ...opciones, pagina: Number(pagina[1]) }));
    const eleccion = new RegExp(`^${prefijo}_(anadir|quitar|llevar)_sel$`).exec(id);
    if (eleccion) return elegir(interaction, eleccion[1], deps, { ...opciones, volver });
    const menu = new RegExp(`^${prefijo}_(anadir|quitar|llevar)$`).exec(id);
    if (menu) return interaction.update(pantallaMenu(interaction, menu[1], 0, { prefijo, volver }));
    const otra = new RegExp(`^${prefijo}_p([aql])_(\\d+)$`).exec(id);
    if (otra) {
        return interaction.update(
            pantallaMenu(interaction, { a: "anadir", q: "quitar", l: "llevar" }[otra[1]], Number(otra[2]), { prefijo, volver }),
        );
    }
}

/** Los `sonido_fav_*` de siempre. `sonido_mi_favs` es el botón de los paneles publicados antes. */
function manejar(interaction, deps = {}) {
    if (interaction.customId === "sonido_mi_favs")
        return interaction.reply({ ...pantallaFavoritos(interaction.guildId, interaction.user.id), flags: MessageFlags.Ephemeral });
    return manejarCon(interaction, { prefijo: "sonido_fav" }, deps);
}

module.exports = { manejar, manejarCon, pantallaFavoritos };
