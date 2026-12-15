// ⭐ Favoritos en el panel nuevo (#861): lista de 15, selector de añadir/quitar/llevar y vista previa al llevarlos al panel.
const fs = require("fs");
const { ButtonStyle, MessageFlags, StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const favoritosSistema = require("../../systems/sonidos/favoritos");
const directo = require("../../systems/sonidos/directo");
const importarSistema = require("../../systems/sonidos/importar");
const { efimero } = require("../../discord/respuestas");
const { paginaDeId, paginaDeLista, filaPaginas } = require("../../paneles/menuPaginado");
const { trozos } = require("../../paneles/filas");
const { COLOR_AZUL } = require("../constantes");
const { boton, fila, quitarMenciones, recortar, texto } = require("../v2");
const { caducado, pantallaPrivada, usables } = require("./comun");
const { vistaPrevia } = require("./importar");
const acciones = require("../acciones");
const myinstants = require("../myinstants");

const POR_PAGINA = 15;
const CUALES = ["anadir", "quitar", "llevar"];
const SELECTORES = {
    anadir: { prefijo: "snd_op_fav_pa_", placeholder: "Cuáles añado", maximo: false },
    quitar: { prefijo: "snd_op_fav_pq_", placeholder: "Cuáles quito", maximo: false },
    llevar: { prefijo: "snd_op_fav_pl_", placeholder: "Cuál llevo al panel", maximo: true },
};

const botonDe = (f) => boton(f.tipo === "s" ? `snd_op_fav_play_${f.id}` : `snd_op_fav_mi|${f.archivo}`, `🔊 ${quitarMenciones(f.nombre)}`);

/** Pantalla privada V2 de favoritos: hasta 15 botones, acciones (añadir, quitar, llevar, página) y Volver. */
function pantallaFavoritos(guildId, userId, { pagina = 0, aviso = "" } = {}) {
    const lista = favoritosSistema.listar(guildId, userId);
    const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    const p = Math.min(Math.max(0, Number(pagina) || 0), paginas - 1);
    const cabecera = lista.length
        ? `${aviso}⭐ **Tus favoritos**: pulsa uno y suena en tu canal.`
        : `${aviso}⭐ Todavía no tienes favoritos. Añade sonidos del panel con «➕ Añadir», o desde 🔎 MyInstants con «⭐ Guardar último».`;
    const hijos = [texto(cabecera)];
    for (const grupo of trozos(lista.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA).map(botonDe))) hijos.push(fila(...grupo));
    const accionesFila = [boton("snd_op_fav_anadir", "➕ Añadir", ButtonStyle.Primary)];
    if (lista.length) accionesFila.push(boton("snd_op_fav_quitar", "🗑️ Quitar"));
    if (lista.some((f) => f.tipo === "m")) accionesFila.push(boton("snd_op_fav_llevar", "📥 Llevar al panel"));
    if (paginas > 1) accionesFila.push(boton(`snd_op_fav_p_${(p + 1) % paginas}`, `${p + 1}/${paginas} ▸`));
    hijos.push(fila(...accionesFila));
    hijos.push(fila(boton("snd_op_volver", "↩️ Volver", ButtonStyle.Primary)));
    return { ...pantallaPrivada(COLOR_AZUL, ...hijos), attachments: [] };
}

function opcionesSelector(cual, interaction, deps) {
    const { guildId, user, member } = interaction;
    if (cual === "anadir") {
        const ya = new Set(favoritosSistema.listar(guildId, user.id).map((f) => f.id));
        return usables(guildId, member, deps)
            .filter((s) => !ya.has(s.id))
            .map((s) => ({ label: recortar(quitarMenciones(s.nombre), 100), value: String(s.id) }));
    }
    if (cual === "quitar") {
        return favoritosSistema.listar(guildId, user.id).map((f) => ({ label: recortar(quitarMenciones(f.nombre), 100), value: f.valor }));
    }
    return (deps.directo || directo).favoritos(user.id).map((f) => ({
        label: recortar(quitarMenciones(f.nombre), 100),
        value: f.archivo,
    }));
}

/** Selector paginado de añadir, quitar o llevar; Volver (snd_op_fav_p_0) regresa a la lista de favoritos. */
function pantallaSelector(interaction, cual, pagina = 0, deps = {}) {
    const opciones = opcionesSelector(cual, interaction, deps);
    if (!opciones.length) return pantallaFavoritos(interaction.guildId, interaction.user.id, { aviso: "No hay nada que elegir.\n" });
    const pag = paginaDeLista(opciones, pagina);
    const cfg = SELECTORES[cual];
    const selector = new StringSelectMenuBuilder()
        .setCustomId(`snd_op_fav_${cual}_sel`)
        .setPlaceholder(cfg.placeholder)
        .setMaxValues(cfg.maximo ? 1 : pag.items.length)
        .addOptions(pag.items);
    const hijos = [texto("⭐ Elige."), fila(selector)];
    const paginas = filaPaginas(cfg.prefijo, pag);
    if (paginas) hijos.push(paginas);
    hijos.push(fila(boton("snd_op_fav_p_0", "↩️ Volver")));
    return { ...pantallaPrivada(COLOR_AZUL, ...hijos), attachments: [] };
}

/** Prepara el favorito de MyInstants y edita la respuesta efímera con la vista previa V2 (solo FLAG_V2). */
async function llevar(interaction, archivo, deps = {}) {
    const dir = deps.directo || directo;
    const favorito = dir.favoritos(interaction.user.id).find((f) => f.archivo === archivo);
    if (!favorito) return interaction.update(pantallaFavoritos(interaction.guildId, interaction.user.id));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const listo = await dir.preparar(archivo, deps);
    if (!listo.ok) return interaction.editReply(`❌ ${listo.motivo}`);
    let datos;
    try {
        datos = fs.readFileSync(listo.ruta);
    } catch {
        return interaction.editReply("❌ No pude preparar ese sonido.");
    }
    const acortar = (deps.importarSistema || importarSistema).acortar;
    return interaction.editReply(vistaPrevia(interaction, acortar(favorito.nombre), datos, deps));
}

function elegir(interaction, cual, deps = {}) {
    const { guildId, user, values = [] } = interaction;
    if (cual === "llevar") return llevar(interaction, values[0], deps);
    const fav = deps.favoritos || favoritosSistema;
    const n = cual === "anadir" ? fav.anadir(guildId, user.id, values) : values.filter((v) => fav.quitar(user.id, v)).length;
    const aviso = cual === "anadir" ? `➕ Añadidos: ${n}.\n` : `🗑️ Quitados: ${n}.\n`;
    return interaction.update(pantallaFavoritos(guildId, user.id, { aviso }));
}

function pulsarServidor(interaction, sonidoId, deps) {
    const sonido = (deps.sonidos || sonidos).obtener(interaction.guildId, sonidoId);
    if (!sonido) return interaction.reply(efimero("Ese sonido ya no existe."));
    return (deps.pedirSonido || acciones.pedirSonido)(interaction, sonido, deps);
}

function pulsarFuera(interaction, archivo, deps) {
    return (deps.pulsarMyInstants || myinstants.pulsar)(interaction, archivo, deps);
}

/** Atiende los ids snd_op_fav* de la lista, los selectores, los botones de sonido y volver a favoritos. */
async function manejar(interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const id = String(interaction.customId ?? "");
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    if (id === "snd_op_fav") return interaction.update(pantallaFavoritos(guildId, userId));
    const pagina = paginaDeId("snd_op_fav_p_", id);
    if (pagina !== null) return interaction.update(pantallaFavoritos(guildId, userId, { pagina }));
    for (const cual of CUALES) {
        if (id === `snd_op_fav_${cual}`) return interaction.update(pantallaSelector(interaction, cual, 0, deps));
        if (id === `snd_op_fav_${cual}_sel`) return elegir(interaction, cual, deps);
        const p = paginaDeId(SELECTORES[cual].prefijo, id);
        if (p !== null) return interaction.update(pantallaSelector(interaction, cual, p, deps));
    }
    const play = /^snd_op_fav_play_(\d+)$/.exec(id);
    if (play) return pulsarServidor(interaction, play[1], deps);
    if (id.startsWith("snd_op_fav_mi|")) return pulsarFuera(interaction, id.slice("snd_op_fav_mi|".length), deps);
    return caducado(interaction);
}

module.exports = { POR_PAGINA, pantallaFavoritos, pantallaSelector, manejar };
