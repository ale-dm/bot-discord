// ⭐ «Mis favoritos» (#641), en privado: pulsar uno lo suena, y debajo se añaden, se quitan y los de MyInstants se llevan al
// panel del servidor. De 20 en 20.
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

const POR_PAGINA = 20;
const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);
const botonDe = (f) =>
    f.tipo === "s"
        ? boton(`sonido_play_${f.id}`, `🔊 ${f.nombre}`.slice(0, 80))
        : boton(`sonido_mi_f|${f.archivo}`, `🔊 ${f.nombre}`.slice(0, 80));

function pantallaFavoritos(guildId, userId, { pagina = 0, aviso = "" } = {}) {
    const lista = favoritos.listar(guildId, userId);
    const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    const p = Math.min(Math.max(0, pagina), paginas - 1);
    const content = lista.length
        ? `${aviso}⭐ **Tus favoritos**: pulsa uno y suena en tu canal.`
        : `${aviso}⭐ Todavía no tienes favoritos. Añade sonidos del panel con «➕ Añadir», o desde 🔎 MyInstants con «⭐ Guardar último».`;
    const filas = trozos(lista.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA).map(botonDe)).map((g) =>
        new ActionRowBuilder().addComponents(...g),
    );
    const acciones = [boton("sonido_fav_anadir", "➕ Añadir", ButtonStyle.Primary)];
    if (lista.length) acciones.push(boton("sonido_fav_quitar", "🗑️ Quitar"));
    if (lista.some((f) => f.tipo === "m")) acciones.push(boton("sonido_fav_llevar", "📥 Llevar al panel"));
    if (paginas > 1) {
        acciones.push(
            boton(`sonido_fav_p_${p - 1}`, "◀").setDisabled(p === 0),
            boton(`sonido_fav_p_${p + 1}`, "▶").setDisabled(p >= paginas - 1),
        );
    }
    return { content, components: [...filas, new ActionRowBuilder().addComponents(...acciones)] };
}

/** Lo que se puede elegir en cada menú: añadir (sonidos que aún no tiene), quitar, o llevar al panel (los de MyInstants). */
const MENUS = {
    anadir: {
        texto: "Cuáles añado",
        prefijo: "sonido_fav_pa_",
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
        prefijo: "sonido_fav_pq_",
        opciones: (guildId, userId) => favoritos.listar(guildId, userId).map((f) => ({ label: f.nombre.slice(0, 100), value: f.valor })),
    },
    llevar: {
        texto: "Cuál llevo al panel",
        prefijo: "sonido_fav_pl_",
        uno: true,
        opciones: (guildId, userId) => directo.favoritos(userId).map((f) => ({ label: f.nombre.slice(0, 100), value: f.archivo })),
    },
};

function pantallaMenu(interaction, cual, pagina = 0) {
    const { guildId, user, member } = interaction;
    const menu = MENUS[cual];
    const opciones = menu.opciones(guildId, user.id, member);
    if (!opciones.length) return pantallaFavoritos(guildId, user.id, { aviso: "No hay nada que elegir.\n" });
    const pag = paginaDeLista(opciones, pagina);
    const select = new StringSelectMenuBuilder()
        .setCustomId(`sonido_fav_${cual}_sel`)
        .setPlaceholder(menu.texto)
        .setMaxValues(menu.uno ? 1 : pag.items.length)
        .addOptions(pag.items);
    const paginas = filaPaginas(menu.prefijo, pag);
    const volver = new ActionRowBuilder().addComponents(boton("sonido_fav_p_0", "↩️ Volver"));
    return { content: "⭐ Elige.", components: [new ActionRowBuilder().addComponents(select), ...(paginas ? [paginas] : []), volver] };
}

/** Prepara un favorito de MyInstants para el panel del servidor, con su vista previa. */
async function llevar(interaction, archivo, deps) {
    const favorito = directo.favoritos(interaction.user.id).find((f) => f.archivo === archivo);
    if (!favorito) return interaction.update(pantallaFavoritos(interaction.guildId, interaction.user.id));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const listo = await directo.preparar(archivo, deps);
    if (!listo.ok) return interaction.editReply(`❌ ${listo.motivo}`);
    return interaction.editReply(vistaPrevia(interaction, importar.acortar(favorito.nombre), fs.readFileSync(listo.ruta)));
}

function elegir(interaction, cual, deps) {
    const { guildId, user, values } = interaction;
    if (cual === "llevar") return llevar(interaction, values[0], deps);
    const n = cual === "anadir" ? favoritos.anadir(guildId, user.id, values) : values.filter((v) => favoritos.quitar(user.id, v)).length;
    const aviso = cual === "anadir" ? `➕ Añadidos: ${n}.\n` : `🗑️ Quitados: ${n}.\n`;
    return interaction.update(pantallaFavoritos(guildId, user.id, { aviso }));
}

/** Los `sonido_fav_*`. `sonido_mi_favs` es el botón de los paneles publicados antes. `deps` es para los tests. */
function manejar(interaction, deps = {}) {
    const { customId: id, guildId, user } = interaction;
    if (id === "sonido_fav_abrir" || id === "sonido_mi_favs") {
        return interaction.reply({ ...pantallaFavoritos(guildId, user.id), flags: MessageFlags.Ephemeral });
    }
    const pagina = /^sonido_fav_p_(-?\d+)$/.exec(id);
    if (pagina) return interaction.update(pantallaFavoritos(guildId, user.id, { pagina: Number(pagina[1]) }));
    const eleccion = /^sonido_fav_(anadir|quitar|llevar)_sel$/.exec(id);
    if (eleccion) return elegir(interaction, eleccion[1], deps);
    const menu = /^sonido_fav_(anadir|quitar|llevar)$/.exec(id);
    if (menu) return interaction.update(pantallaMenu(interaction, menu[1]));
    const otra = /^sonido_fav_p([aql])_(\d+)$/.exec(id);
    if (otra) return interaction.update(pantallaMenu(interaction, { a: "anadir", q: "quitar", l: "llevar" }[otra[1]], Number(otra[2])));
}

module.exports = { manejar, pantallaFavoritos };
