// ⚙️ Menú privado de Opciones del panel nuevo (#860): estado, volumen, orden, categoría, tuyo y añadir.
const { StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const ajustes = require("../../systems/sonidos/ajustes");
const control = require("../../systems/sonidos/control");
const presencia = require("../../systems/presencia");
const { esAdmin, canalesVoz } = require("../../core/permisos");
const { COLOR_AZUL, ORDENES, TODAS, VISTA_POR_DEFECTO } = require("../constantes");
const registro = require("../registro");
const lista = require("../lista");
const repintado = require("../repintado");
const { boton, fila, quitarMenciones, recortar, separador, texto } = require("../v2");
const { PANEL_YA_NO, MYINSTANTS_OCUPADO, limpio, pantallaPrivada, caducado } = require("./comun");
const ranking = require("./ranking");
const formularios = require("./formularios");
const importar = require("./importar");

const BLOQUES = 10;
const canalDe = (interaction) => interaction.channelId ?? interaction.channel?.id;

function barraVolumen(porcentaje) {
    const llenos = Math.max(1, Math.min(BLOQUES, Math.round(porcentaje / 20)));
    return `${"▓".repeat(llenos)}${"░".repeat(BLOQUES - llenos)}`;
}

function textoEstado(guildId, vista, aviso, deps) {
    const canal = (deps.presencia || presencia).actual(guildId)?.canalNombre;
    const pct = Math.round((deps.sonidos || sonidos).volumenGeneral(guildId) * 100);
    const categoria = vista.categoria ? limpio(vista.categoria) : "Todas";
    const lineas = [
        "📊 **Estado**",
        `Canal: **${canal ? limpio(canal) : "no está conectado"}**`,
        `Volumen: 🔊 ${barraVolumen(pct)} ${pct} %`,
        `Orden: **${ORDENES[vista.orden].texto}** · Categoría: **${categoria}**`,
        "ℹ️ El volumen lo oye todo el servidor.",
    ];
    if (aviso) lineas.push(`⚠️ ${limpio(aviso)}`);
    return lineas.join("\n");
}

function opcionCategoria(etiqueta, valor, actual) {
    return { label: recortar(quitarMenciones(String(etiqueta ?? "")), 100), value: valor, default: valor === actual };
}

function selectorCategoria(guildId, categoria, deps) {
    const existentes = (deps.ajustes || ajustes).categorias(guildId);
    if (!existentes.length) return null;
    const actual = categoria === "" ? TODAS : categoria;
    const opciones = [
        opcionCategoria("Todas", TODAS, actual),
        ...existentes.slice(0, 23).map((c) => opcionCategoria(c, c, actual)),
        opcionCategoria(ajustes.SIN_CATEGORIA, ajustes.SIN_CATEGORIA, actual),
    ];
    const selector = new StringSelectMenuBuilder()
        .setCustomId("snd_op_cat")
        .setPlaceholder("Categoría")
        .addOptions(...opciones);
    return fila(selector);
}

/** Pantalla del menú: cinco secciones separadas, con el estado arriba y el aviso si llega. */
function pantallaMenu(guildId, { vista = VISTA_POR_DEFECTO, aviso = "" } = {}, deps = {}) {
    const v = (deps.lista || lista).normalizarVista(guildId, vista);
    const estado = textoEstado(guildId, v, aviso, deps);
    const selector = selectorCategoria(guildId, v.categoria, deps);
    const hijos = [
        texto(estado),
        separador(),
        texto("🔊 **Sonido**"),
        fila(boton("snd_op_vol_bajar", "🔉 -10 %"), boton("snd_op_vol_subir", "🔊 +10 %")),
        separador(),
        texto("📋 **Panel** (lo ven todos)\nCambiar el orden o la categoría repinta el panel de todo el canal."),
        fila(boton("snd_op_orden", ORDENES[v.orden].boton)),
    ];
    if (selector) hijos.push(selector);
    hijos.push(
        separador(),
        texto("👤 **Tuyo**"),
        fila(boton("snd_op_entrada", "🚪 Mi entrada"), boton("snd_op_fav", "⭐ Favoritos")),
        fila(boton("snd_op_oir", "👂 Escuchar"), boton("snd_op_top", "🏆 Más usados")),
        separador(),
        texto("➕ **Añadir**"),
        fila(boton("snd_op_decir", "🗣️ Decir"), boton("snd_op_youtube", "📺 YouTube"), boton("snd_op_proponer", "📁 Proponer archivo")),
    );
    return pantallaPrivada(COLOR_AZUL, ...hijos);
}

function estadoDelPanel(interaction, deps = {}) {
    const reg = deps.registro || registro;
    const canalId = canalDe(interaction);
    const regFila = canalId ? reg.delCanal(canalId) : null;
    const vista = (deps.lista || lista).normalizarVista(
        interaction.guildId,
        regFila ? { pagina: regFila.pagina, categoria: regFila.categoria, orden: regFila.orden } : VISTA_POR_DEFECTO,
    );
    if (!regFila) return { fila: null, vista, aviso: PANEL_YA_NO };
    if (regFila.modo !== "normal") return { fila: regFila, vista, aviso: MYINSTANTS_OCUPADO };
    return { fila: regFila, vista, aviso: "" };
}

function puedeControlar(interaction, deps = {}) {
    const { canalMiembro, canalBot } = canalesVoz(interaction);
    return (deps.control || control).puedeControlarVoz(esAdmin(interaction), canalMiembro, canalBot);
}

function avisoDe(interaction, deps, extra = "") {
    if (extra) return extra;
    return puedeControlar(interaction, deps) ? "" : (deps.control || control).AVISO_VOLUMEN;
}

const actualizarMenu = (interaction, vista, aviso, deps) => interaction.update(pantallaMenu(interaction.guildId, { vista, aviso }, deps));

/** Abre ⚙️ Opciones en privado como respuesta V2. */
function abrir(interaction, deps = {}) {
    const { vista } = estadoDelPanel(interaction, deps);
    const aviso = puedeControlar(interaction, deps) ? "" : (deps.control || control).AVISO_VOLUMEN;
    return interaction.reply(pantallaMenu(interaction.guildId, { vista, aviso }, deps));
}

async function manejarOrden(interaction, client, deps = {}) {
    const { vista, aviso } = estadoDelPanel(interaction, deps);
    if (aviso) return actualizarMenu(interaction, vista, avisoDe(interaction, deps, aviso), deps);
    const orden = ORDENES[vista.orden].siguiente;
    const nueva = (deps.lista || lista).normalizarVista(interaction.guildId, { pagina: 0, categoria: vista.categoria, orden });
    const canalId = canalDe(interaction);
    (deps.registro || registro).guardarVista(canalId, nueva);
    const ok = await (deps.repintado || repintado).repintarCanal(client, interaction.guildId, canalId);
    return actualizarMenu(interaction, nueva, ok === false ? PANEL_YA_NO : avisoDe(interaction, deps), deps);
}

async function manejarCategoria(interaction, client, deps = {}) {
    const { vista, aviso } = estadoDelPanel(interaction, deps);
    if (aviso) return actualizarMenu(interaction, vista, avisoDe(interaction, deps, aviso), deps);
    const elegida = interaction.values?.[0];
    const categoria = !elegida || elegida === TODAS ? "" : String(elegida);
    const nueva = (deps.lista || lista).normalizarVista(interaction.guildId, { pagina: 0, categoria, orden: vista.orden });
    const canalId = canalDe(interaction);
    (deps.registro || registro).guardarVista(canalId, nueva);
    const ok = await (deps.repintado || repintado).repintarCanal(client, interaction.guildId, canalId);
    return actualizarMenu(interaction, nueva, ok === false ? PANEL_YA_NO : avisoDe(interaction, deps), deps);
}

async function manejarVolumen(interaction, client, delta, deps = {}) {
    const { vista } = estadoDelPanel(interaction, deps);
    const ctrl = deps.control || control;
    if (!puedeControlar(interaction, deps)) return actualizarMenu(interaction, vista, ctrl.AVISO_VOLUMEN, deps);
    (deps.sonidos || sonidos).cambiarVolumenGeneral(interaction.guildId, delta);
    const canalId = canalDe(interaction);
    const regFila = canalId ? (deps.registro || registro).delCanal(canalId) : null;
    if (regFila && regFila.modo === "normal") await (deps.repintado || repintado).repintarCanal(client, interaction.guildId, canalId);
    return actualizarMenu(interaction, vista, "", deps);
}

function manejarVolver(interaction, deps = {}) {
    const { vista, aviso } = estadoDelPanel(interaction, deps);
    const payload = { ...pantallaMenu(interaction.guildId, { vista, aviso: avisoDe(interaction, deps, aviso) }, deps), attachments: [] };
    return interaction.update(payload);
}

/** Atiende botones y el selector snd_op_* del menú privado. */
async function manejar(client, interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const id = String(interaction.customId ?? "");
    if (id === "snd_op_orden") return manejarOrden(interaction, client, deps);
    if (id === "snd_op_cat") return manejarCategoria(interaction, client, deps);
    if (id === "snd_op_vol_bajar") return manejarVolumen(interaction, client, -sonidos.PASO_VOLUMEN, deps);
    if (id === "snd_op_vol_subir") return manejarVolumen(interaction, client, sonidos.PASO_VOLUMEN, deps);
    if (id === "snd_op_top") return interaction.update(ranking.pantallaRanking(interaction.guildId, interaction.user.id, deps));
    if (id === "snd_op_decir") return interaction.showModal(formularios.modalDecir(interaction.guildId, interaction.user.id, deps));
    if (id === "snd_op_youtube") return interaction.showModal(importar.modalYoutube());
    if (id === "snd_op_proponer") return interaction.showModal(formularios.modalProponer());
    if (id === "snd_op_volver") return manejarVolver(interaction, deps);
    return caducado(interaction);
}

module.exports = { barraVolumen, pantallaMenu, abrir, manejar };
